from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..deps import get_current_user
from ..enums import FormStatus
from ..models import User
from ..repositories import forms as repo
from ..schemas import FormCreate, FormOut, FormSummaryOut, FormUpdate
from ..services import forms as svc

router = APIRouter(prefix="/forms", tags=["forms"])


@router.get("", response_model=list[FormSummaryOut])
def list_forms(q: str | None = None, status: FormStatus | None = None,
               sort: str = Query("updated", pattern="^(updated|created|title|responses)$"),
               order: str = Query("desc", pattern="^(asc|desc)$"),
               db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.list_forms(db, user, q, status, sort, order)


@router.post("", response_model=FormOut, status_code=201)
def create_form(data: FormCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.create_form(db, user, data)


@router.get("/{form_id}", response_model=FormOut)
def get_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return repo.get_owned(db, form_id, user.id)


@router.patch("/{form_id}", response_model=FormOut)
def update_form(form_id: str, data: FormUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.update_form(db, repo.get_owned(db, form_id, user.id), data)


@router.delete("/{form_id}", status_code=204)
def delete_form(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    svc.soft_delete(db, repo.get_owned(db, form_id, user.id))
    return Response(status_code=204)


@router.post("/{form_id}/duplicate", response_model=FormOut, status_code=201)
def duplicate(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.duplicate_form(db, repo.get_owned(db, form_id, user.id))


@router.post("/{form_id}/publish", response_model=FormOut)
def publish(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.publish(db, repo.get_owned(db, form_id, user.id))


@router.post("/{form_id}/unpublish", response_model=FormOut)
def unpublish(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.unpublish(db, repo.get_owned(db, form_id, user.id))
