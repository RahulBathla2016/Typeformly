from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from ..core.errors import not_found
from ..models import Form, Question


def list_for_form(db: Session, form_id: str) -> list[Question]:
    return list(db.scalars(select(Question).where(Question.form_id == form_id)
                           .options(selectinload(Question.choices)).order_by(Question.position)))


def get_owned(db: Session, question_id: str, owner_id: str) -> Question:
    q = db.scalars(select(Question).join(Form).where(
        Question.id == question_id, Form.owner_id == owner_id, Form.deleted_at.is_(None)
    ).options(selectinload(Question.choices), selectinload(Question.form))).first()
    if not q:
        raise not_found("Question")
    return q
