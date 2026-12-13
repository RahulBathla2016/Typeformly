import re
import secrets

from sqlalchemy.orm import Session

from ..core.errors import validation_error
from ..enums import CHOICE_TYPES, FormStatus
from ..models import Form, User, new_id, utcnow
from ..repositories import forms as repo
from ..schemas import FormCreate, FormSummaryOut, FormUpdate
from .questions import make_question
from .templates import TEMPLATES


def unique_slug(db: Session, title: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")[:40] or "form"
    while True:
        slug = f"{base}-{secrets.token_hex(3)}"
        if not repo.slug_exists(db, slug):
            return slug


def create_form(db: Session, owner: User, data: FormCreate) -> Form:
    form = Form(id=new_id(), owner_id=owner.id, title=data.title, slug=unique_slug(db, data.title))
    if data.template and data.title == "Untitled form":
        form.title = {"contact": "Contact form", "feedback": "Customer feedback", "quiz": "Quiz"}[data.template]
        form.slug = unique_slug(db, form.title)
    db.add(form)
    db.flush()
    for i, qd in enumerate(TEMPLATES[data.template]):
        db.add(make_question(form.id, i, qd))
    db.commit()
    return repo.get_owned(db, form.id, owner.id)


def update_form(db: Session, form: Form, data: FormUpdate) -> Form:
    sent = data.model_fields_set
    if data.title is not None:
        form.title = data.title
    if "description" in sent:
        form.description = data.description or None
    for f in ("welcome_screen", "thank_you_screen", "settings"):
        if f in sent and getattr(data, f) is not None:
            setattr(form, f, getattr(data, f).model_dump())
    if "theme_id" in sent:
        form.theme_id = data.theme_id
    form.updated_at = utcnow()
    db.commit()
    return repo.get_owned(db, form.id, form.owner_id)


def soft_delete(db: Session, form: Form) -> None:
    form.deleted_at = utcnow()
    form.status = FormStatus.draft
    db.commit()


def publish(db: Session, form: Form) -> Form:
    errors = {}
    if not form.questions:
        raise validation_error({"questions": "Add at least one question before publishing."})
    for q in form.questions:
        if not q.title.strip():
            errors[q.id] = "Give this question a title."
        elif q.type in CHOICE_TYPES and not any(c.label.strip() for c in q.choices):
            errors[q.id] = "Add at least one choice."
    if errors:
        raise validation_error(errors, "Fix these questions before publishing.")
    form.status, form.published_at = FormStatus.published, utcnow()
    form.updated_at = utcnow()
    db.commit()
    return repo.get_owned(db, form.id, form.owner_id)


def unpublish(db: Session, form: Form) -> Form:
    form.status = FormStatus.draft
    form.updated_at = utcnow()
    db.commit()
    return repo.get_owned(db, form.id, form.owner_id)


def duplicate_form(db: Session, form: Form) -> Form:
    title = f"{form.title} (copy)"[:255]
    new = Form(id=new_id(), owner_id=form.owner_id, title=title, slug=unique_slug(db, title),
               description=form.description, welcome_screen=dict(form.welcome_screen),
               thank_you_screen=dict(form.thank_you_screen), settings=dict(form.settings), theme_id=form.theme_id)
    db.add(new)
    db.flush()
    id_map: dict[str, str] = {}
    copies = []
    for q in form.questions:
        c = make_question(new.id, q.position, {
            "type": q.type, "title": q.title, "description": q.description, "required": q.required,
            "properties": dict(q.properties or {}), "choices": [ch.label for ch in q.choices],
            "logic": q.logic})
        id_map[q.id] = c.id
        copies.append(c)
    for c in copies:  # remap logic jump targets to the copied questions
        if c.logic:
            rules = [{**r, "jump_to": id_map.get(r.get("jump_to"))} for r in c.logic.get("rules", [])]
            c.logic = {**c.logic, "rules": [r for r in rules if r["jump_to"]],
                       "otherwise": id_map.get(c.logic.get("otherwise"))}
        db.add(c)
    db.commit()
    return repo.get_owned(db, new.id, form.owner_id)


def list_forms(db: Session, owner: User, q, status, sort, order) -> list[FormSummaryOut]:
    out = []
    for form, done, started in repo.list_with_counts(db, owner.id, q, status, sort, order):
        qs = form.questions
        out.append(FormSummaryOut(
            id=form.id, title=form.title, slug=form.slug, status=form.status, description=form.description,
            theme_id=form.theme_id, question_count=len(qs), response_count=int(done), started_count=int(started),
            first_question=qs[0] if qs else None, published_at=form.published_at,
            created_at=form.created_at, updated_at=form.updated_at))
    return out
