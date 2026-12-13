from fastapi import APIRouter, Depends
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.errors import AppError, not_found
from ..deps import get_current_user
from ..models import Theme, User
from ..schemas import ThemeIn, ThemeOut, ThemeUpdate

router = APIRouter(prefix="/themes", tags=["themes"])


@router.get("", response_model=list[ThemeOut])
def list_themes(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return db.scalars(select(Theme).where(or_(Theme.is_preset.is_(True), Theme.owner_id == user.id))
                      .order_by(Theme.is_preset.desc(), Theme.created_at)).all()


@router.post("", response_model=ThemeOut, status_code=201)
def create_theme(data: ThemeIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = Theme(owner_id=user.id, **data.model_dump())
    db.add(t)
    db.commit()
    return t


@router.patch("/{theme_id}", response_model=ThemeOut)
def update_theme(theme_id: str, data: ThemeUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    t = db.get(Theme, theme_id)
    if not t or (t.owner_id != user.id):
        raise not_found("Theme") if not t else AppError("forbidden", "Preset themes can't be edited.", 403)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(t, k, v)
    db.commit()
    return t
