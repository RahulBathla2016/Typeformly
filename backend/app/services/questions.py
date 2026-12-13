from typing import Any

from sqlalchemy.orm import Session

from ..core.errors import AppError, validation_error
from ..enums import CHOICE_TYPES, QuestionType as T
from ..models import Choice, Form, Question, new_id, utcnow
from ..repositories import questions as repo
from ..schemas import ChoiceIn, QuestionCreate, QuestionUpdate
from .validation import LOGIC_OPS

DEFAULT_PROPS: dict[T, dict] = {
    T.short_text: {"placeholder": "Type your answer here…"},
    T.long_text: {"placeholder": "Type your answer here…"},
    T.email: {"placeholder": "name@example.com"},
    T.number: {"placeholder": "Type your answer here…", "min": None, "max": None},
    T.multiple_choice: {"allow_multiple": False, "allow_other": False, "randomize": False},
    T.dropdown: {"placeholder": "Type or select an option", "randomize": False},
    T.yes_no: {},
    T.rating: {"steps": 5, "shape": "star"},
}


def check_properties(props: dict[str, Any]) -> None:
    steps = props.get("steps")
    if steps is not None and (not isinstance(steps, int) or isinstance(steps, bool) or not 2 <= steps <= 10):
        raise validation_error({"properties.steps": "Rating steps must be between 2 and 10."})
    if props.get("shape") not in (None, "star", "number"):
        raise validation_error({"properties.shape": "Shape must be 'star' or 'number'."})
    mn, mx = props.get("min"), props.get("max")
    if mn is not None and mx is not None and mn > mx:
        raise validation_error({"properties.min": "Min can't be greater than max."})


def validate_logic(question: Question, logic: dict | None, siblings: list[Question]) -> None:
    if not logic:
        return
    later = {q.id for q in siblings if q.position > question.position}
    bad = [r for r in logic.get("rules", []) if r.get("op") not in LOGIC_OPS or r.get("jump_to") not in later]
    if not isinstance(logic.get("rules", []), list) or bad or (logic.get("otherwise") not in (None, *later)):
        raise validation_error({"logic": "Logic rules must use a valid operator and jump to a later question."})


def touch(form: Form) -> None:
    form.updated_at = utcnow()


def make_question(form_id: str, position: int, d: dict) -> Question:
    t = T(d["type"])
    props = {**DEFAULT_PROPS[t], **(d.get("properties") or {})}
    check_properties(props)
    q = Question(id=new_id(), form_id=form_id, position=position, type=t, title=d.get("title", ""),
                 description=d.get("description"), required=d.get("required", False),
                 properties=props, logic=d.get("logic"))
    labels = d.get("choices")
    if labels is None and t in CHOICE_TYPES:
        labels = ["Choice 1", "Choice 2", "Choice 3"]
    for i, c in enumerate(labels or []):
        q.choices.append(Choice(label=c if isinstance(c, str) else c["label"], position=i))
    return q


def apply_order(db: Session, questions: list[Question], ordered_ids: list[str]) -> None:
    """Reorder under the UNIQUE(form_id, position) constraint using a two-phase update."""
    by_id = {q.id: q for q in questions}
    if len(ordered_ids) != len(by_id) or set(ordered_ids) != set(by_id):
        raise AppError("invalid_order", "ordered_ids must contain every question of the form exactly once.", 422)
    for i, q in enumerate(questions):
        q.position = -(i + 1)
    db.flush()
    for i, qid in enumerate(ordered_ids):
        by_id[qid].position = i
    db.flush()


def create_question(db: Session, form: Form, data: QuestionCreate) -> Question:
    existing = repo.list_for_form(db, form.id)
    idx = len(existing) if data.position is None else min(data.position, len(existing))
    d = data.model_dump(exclude={"position"})
    d["choices"] = None if data.choices is None else [c.label for c in data.choices]
    q = make_question(form.id, len(existing), d)
    db.add(q)
    db.flush()
    ids = [x.id for x in existing]
    ids.insert(idx, q.id)
    apply_order(db, [*existing, q], ids)
    validate_logic(q, data.logic, [*existing, q])
    touch(form)
    db.commit()
    return repo.get_owned(db, q.id, form.owner_id)


def _sync_choices(q: Question, choices: list[ChoiceIn]) -> None:
    existing = {c.id: c for c in q.choices}
    out = []
    for i, ci in enumerate(choices):
        c = existing.pop(ci.id, None) if ci.id else None
        c = c or Choice()
        c.label, c.position = ci.label, i
        out.append(c)
    q.choices = out  # delete-orphan removes dropped choices


def update_question(db: Session, q: Question, data: QuestionUpdate) -> Question:
    sent = data.model_fields_set
    if "type" in sent and data.type is not None and data.type != q.type:
        q.type = data.type
        q.properties = {**DEFAULT_PROPS[data.type], **{k: v for k, v in (q.properties or {}).items()
                                                        if k in DEFAULT_PROPS[data.type] or k == "placeholder"}}
        if data.type in CHOICE_TYPES and not q.choices and data.choices is None:
            _sync_choices(q, [ChoiceIn(label=f"Choice {i}") for i in (1, 2, 3)])
    for f in ("title", "required"):
        if f in sent and getattr(data, f) is not None:
            setattr(q, f, getattr(data, f))
    if "description" in sent:
        q.description = data.description or None
    if "properties" in sent and data.properties is not None:
        merged = {**(q.properties or {}), **data.properties}
        check_properties(merged)
        q.properties = merged
    if "choices" in sent and data.choices is not None:
        _sync_choices(q, data.choices)
    if "logic" in sent:
        validate_logic(q, data.logic, repo.list_for_form(db, q.form_id))
        q.logic = data.logic or None
    touch(q.form)
    db.commit()
    return repo.get_owned(db, q.id, q.form.owner_id)


def delete_question(db: Session, q: Question) -> None:
    form, qid = q.form, q.id
    db.delete(q)
    db.flush()
    rest = repo.list_for_form(db, form.id)
    apply_order(db, rest, [x.id for x in rest])  # compact positions
    for other in rest:  # scrub jumps pointing at the deleted question
        if other.logic:
            rules = [r for r in other.logic.get("rules", []) if r.get("jump_to") != qid]
            otherwise = None if other.logic.get("otherwise") == qid else other.logic.get("otherwise")
            other.logic = {**other.logic, "rules": rules, "otherwise": otherwise} if (rules or otherwise) else None
    touch(form)
    db.commit()


def reorder(db: Session, form: Form, ordered_ids: list[str]) -> list[Question]:
    qs = repo.list_for_form(db, form.id)
    apply_order(db, qs, ordered_ids)
    touch(form)
    db.commit()
    return repo.list_for_form(db, form.id)


def duplicate_question(db: Session, q: Question) -> Question:
    existing = repo.list_for_form(db, q.form_id)
    d = {"type": q.type, "title": q.title, "description": q.description, "required": q.required,
         "properties": dict(q.properties or {}), "choices": [c.label for c in q.choices]}
    copy = make_question(q.form_id, len(existing), d)
    db.add(copy)
    db.flush()
    ids = [x.id for x in existing]
    ids.insert(ids.index(q.id) + 1, copy.id)
    apply_order(db, [*existing, copy], ids)
    touch(q.form)
    db.commit()
    return repo.get_owned(db, copy.id, q.form.owner_id)
