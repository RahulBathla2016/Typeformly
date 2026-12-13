import csv
import hashlib
import io
from typing import Any

from fastapi import Request
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..core.config import settings
from ..core.errors import AppError, validation_error
from ..core.ratelimit import client_ip
from ..enums import CHOICE_TYPES, QuestionType as T, ResponseStatus
from ..models import Answer, Form, FormResponse, Question, utcnow
from ..repositories import responses as repo
from ..schemas import AnswerDetail, ResponseDetail, ResponseOut
from .validation import validate_answers


# ---------- public flow ----------
def start(db: Session, form: Form, request: Request) -> FormResponse:
    r = FormResponse(form_id=form.id, user_agent=(request.headers.get("user-agent") or "")[:300],
                     ip_hash=hashlib.sha256(f"{settings.ip_salt}:{client_ip(request)}".encode()).hexdigest())
    db.add(r)
    db.commit()
    return r


def _open_response(db: Session, response_id: str, form_id: str | None = None) -> FormResponse:
    r = repo_get_public(db, response_id)
    if form_id and r.form_id != form_id:
        raise AppError("not_found", "Response not found.", 404)
    if r.status == ResponseStatus.completed:
        raise AppError("already_submitted", "This response has already been submitted.", 409)
    return r


def repo_get_public(db: Session, response_id: str) -> FormResponse:
    r = db.scalars(select(FormResponse).where(FormResponse.id == response_id)
                   .options(selectinload(FormResponse.answers))).first()
    if not r:
        raise AppError("not_found", "Response not found.", 404)
    return r


def _upsert(db: Session, r: FormResponse, res) -> None:
    existing = {a.question_id: a for a in r.answers}
    for qid in res.cleared:
        if qid in existing:
            r.answers.remove(existing.pop(qid))
    for qid, c in res.columns.items():
        a = existing.get(qid)
        if a is None:
            a = Answer(question_id=qid)
            r.answers.append(a)
        a.value_text, a.value_number, a.value_boolean, a.value_json = (
            c.value_text, c.value_number, c.value_boolean, c.value_json)
    # answers dropped by logic (branch no longer taken) are removed on final submit by the caller


def save_progress(db: Session, response_id: str, form: Form, answers: dict[str, Any]) -> FormResponse:
    r = _open_response(db, response_id, form.id)
    res = validate_answers(form.questions, answers, partial=True)
    if res.errors:
        raise validation_error(res.errors)
    _upsert(db, r, res)
    db.commit()
    return r


def submit(db: Session, form: Form, answers: dict[str, Any], response_id: str | None, request: Request) -> FormResponse:
    r = _open_response(db, response_id, form.id) if response_id else None
    merged = {a.question_id: _raw(form, a) for a in r.answers} if r else {}
    merged.update(answers)
    res = validate_answers(form.questions, merged, partial=False)
    if res.errors:
        raise validation_error(res.errors)
    r = r or start(db, form, request)  # only create the record once the payload is valid
    keep = set(res.columns)
    for a in list(r.answers):
        if a.question_id not in keep:
            r.answers.remove(a)
    _upsert(db, r, res)
    now = utcnow()
    r.status, r.submitted_at = ResponseStatus.completed, now
    r.duration_seconds = max(0, int((now - r.started_at).total_seconds()))
    db.commit()
    return r


def _raw(form: Form, a: Answer) -> Any:
    """Rebuild a raw submitted value from stored columns so saved progress re-validates on submit."""
    q = next((q for q in form.questions if q.id == a.question_id), None)
    if q is None:
        return None
    if q.type in CHOICE_TYPES:
        j = a.value_json or {}
        items: list[Any] = list(j.get("choice_ids", []))
        if j.get("other"):
            items.append({"other": j["other"]})
        return items
    if q.type == T.yes_no:
        return a.value_boolean
    if q.type == T.rating:
        return int(a.value_number) if a.value_number is not None else None
    if q.type == T.number:
        return a.value_number
    return a.value_text


# ---------- creator views ----------
def display_value(q: Question, a: Answer) -> Any:
    if q.type in CHOICE_TYPES:
        j = a.value_json or {}
        by_id = {c.id: c.label for c in q.choices}
        labels = [by_id.get(i, "(removed option)") for i in j.get("choice_ids", [])]
        if j.get("other"):
            labels.append(j["other"])
        multi = q.type == T.multiple_choice and (q.properties or {}).get("allow_multiple")
        return labels if multi else (labels[0] if labels else None)
    if q.type == T.yes_no:
        return a.value_boolean
    if q.type in (T.number, T.rating):
        n = a.value_number
        return int(n) if n is not None and float(n).is_integer() else n
    return a.value_text


def to_out(r: FormResponse, qmap: dict[str, Question]) -> ResponseOut:
    return ResponseOut(id=r.id, status=r.status, started_at=r.started_at, submitted_at=r.submitted_at,
                       duration_seconds=r.duration_seconds,
                       answers={a.question_id: display_value(qmap[a.question_id], a)
                                for a in r.answers if a.question_id in qmap})


def to_detail(db: Session, r: FormResponse, form: Form) -> ResponseDetail:
    qmap = {q.id: q for q in form.questions}
    base = to_out(r, qmap)
    prev_id, next_id = repo.neighbours(db, r)
    items = [AnswerDetail(question_id=q.id, title=q.title, type=q.type, value=base.answers.get(q.id))
             for q in form.questions]
    return ResponseDetail(**base.model_dump(), form_id=form.id, user_agent=r.user_agent, items=items,
                          prev_id=prev_id, next_id=next_id)


def _safe_cell(v: Any) -> str:
    s = "; ".join(map(str, v)) if isinstance(v, list) else ("" if v is None else ("Yes" if v is True else "No" if v is False else str(v)))
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s  # block CSV/Excel formula injection


def export_csv(db: Session, form: Form) -> str:
    qmap = {q.id: q for q in form.questions}
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Response ID", "Status", "Started at", "Submitted at", "Duration (s)", *[_safe_cell(q.title) for q in form.questions]])
    for r in repo.all_for_form(db, form.id):
        out = to_out(r, qmap)
        w.writerow([r.id, r.status.value, r.started_at.isoformat(), r.submitted_at.isoformat() if r.submitted_at else "",
                    r.duration_seconds if r.duration_seconds is not None else "",
                    *[_safe_cell(out.answers.get(q.id)) for q in form.questions]])
    return buf.getvalue()
