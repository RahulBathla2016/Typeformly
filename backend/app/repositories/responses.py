from sqlalchemy import case, func, select
from sqlalchemy.orm import Session, selectinload

from ..core.errors import not_found
from ..enums import ResponseStatus
from ..models import Answer, Form, FormResponse


def page(db: Session, form_id: str, page: int, size: int, status: ResponseStatus | None):
    base = select(FormResponse).where(FormResponse.form_id == form_id)
    if status:
        base = base.where(FormResponse.status == status)
    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    rows = db.scalars(base.options(selectinload(FormResponse.answers))
                      .order_by(FormResponse.started_at.desc(), FormResponse.id)
                      .limit(size).offset((page - 1) * size)).all()
    return rows, total


def all_for_form(db: Session, form_id: str) -> list[FormResponse]:
    return list(db.scalars(select(FormResponse).where(FormResponse.form_id == form_id)
                           .options(selectinload(FormResponse.answers))
                           .order_by(FormResponse.started_at.desc())))


def get_owned(db: Session, response_id: str, owner_id: str) -> FormResponse:
    r = db.scalars(select(FormResponse).join(Form, Form.id == FormResponse.form_id)
                   .where(FormResponse.id == response_id, Form.owner_id == owner_id, Form.deleted_at.is_(None))
                   .options(selectinload(FormResponse.answers))).first()
    if not r:
        raise not_found("Response")
    return r


def neighbours(db: Session, r: FormResponse) -> tuple[str | None, str | None]:
    """(prev_id = newer, next_id = older) in the same ordering as the list."""
    newer = db.scalar(select(FormResponse.id).where(
        FormResponse.form_id == r.form_id, FormResponse.started_at > r.started_at
    ).order_by(FormResponse.started_at.asc()).limit(1))
    older = db.scalar(select(FormResponse.id).where(
        FormResponse.form_id == r.form_id, FormResponse.started_at < r.started_at
    ).order_by(FormResponse.started_at.desc()).limit(1))
    return newer, older


def completed_answers(db: Session, form_id: str):
    return db.execute(select(Answer, FormResponse.submitted_at)
                      .join(FormResponse, FormResponse.id == Answer.response_id)
                      .where(FormResponse.form_id == form_id, FormResponse.status == ResponseStatus.completed)
                      .order_by(FormResponse.submitted_at.desc())).all()


def counts(db: Session, form_id: str):
    return db.execute(select(
        func.count(),
        func.sum(case((FormResponse.status == ResponseStatus.completed, 1), else_=0)),
        func.avg(case((FormResponse.status == ResponseStatus.completed, FormResponse.duration_seconds)))
    ).where(FormResponse.form_id == form_id)).one()
