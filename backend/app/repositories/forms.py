from sqlalchemy import Select, case, func, select
from sqlalchemy.orm import Session, joinedload, selectinload

from ..core.errors import not_found
from ..enums import FormStatus, ResponseStatus
from ..models import Form, FormResponse, Question


def _full() -> Select:
    return select(Form).options(selectinload(Form.questions).selectinload(Question.choices), joinedload(Form.theme))


def get_owned(db: Session, form_id: str, owner_id: str) -> Form:
    form = db.scalars(_full().where(Form.id == form_id, Form.owner_id == owner_id,
                                    Form.deleted_at.is_(None))).unique().first()
    if not form:
        raise not_found("Form")
    return form


def get_published_by_slug(db: Session, slug: str) -> Form:
    form = db.scalars(_full().where(Form.slug == slug, Form.status == FormStatus.published,
                                    Form.deleted_at.is_(None))).unique().first()
    if not form:
        raise not_found("Form")
    return form


def slug_exists(db: Session, slug: str) -> bool:
    return db.scalar(select(Form.id).where(Form.slug == slug)) is not None


def list_with_counts(db: Session, owner_id: str, q: str | None, status: FormStatus | None, sort: str, order: str):
    counts = (select(FormResponse.form_id.label("fid"),
                     func.sum(case((FormResponse.status == ResponseStatus.completed, 1), else_=0)).label("done"),
                     func.count().label("started"))
              .group_by(FormResponse.form_id).subquery())
    done = func.coalesce(counts.c.done, 0)
    stmt = (select(Form, done, func.coalesce(counts.c.started, 0))
            .outerjoin(counts, counts.c.fid == Form.id)
            .options(selectinload(Form.questions))
            .where(Form.owner_id == owner_id, Form.deleted_at.is_(None)))
    if q:
        stmt = stmt.where(Form.title.ilike(f"%{q}%"))
    if status:
        stmt = stmt.where(Form.status == status)
    col = {"updated": Form.updated_at, "created": Form.created_at, "title": func.lower(Form.title), "responses": done}[sort]
    stmt = stmt.order_by(col.asc() if order == "asc" else col.desc())
    return db.execute(stmt).all()


def get_published_by_slug_id(db: Session, form_id: str) -> Form:
    form = db.scalars(_full().where(Form.id == form_id, Form.status == FormStatus.published,
                                    Form.deleted_at.is_(None))).unique().first()
    if not form:
        raise not_found("Form")
    return form
