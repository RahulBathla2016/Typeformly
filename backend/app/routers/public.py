from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.ratelimit import submit_limiter
from ..repositories import forms as form_repo
from ..schemas import AnswersIn, PublicFormOut, StartOut, SubmitIn, SubmitOut
from ..services import responses as svc

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/forms/{slug}", response_model=PublicFormOut)
def get_form(slug: str, db: Session = Depends(get_db)):
    return form_repo.get_published_by_slug(db, slug)


@router.post("/forms/{slug}/responses/start", response_model=StartOut, status_code=201,
             dependencies=[Depends(submit_limiter)])
def start(slug: str, request: Request, db: Session = Depends(get_db)):
    return svc.start(db, form_repo.get_published_by_slug(db, slug), request)


@router.patch("/responses/{response_id}", response_model=StartOut)
def save_progress(response_id: str, data: AnswersIn, db: Session = Depends(get_db)):
    r = svc.repo_get_public(db, response_id)
    form = form_repo.get_published_by_slug_id(db, r.form_id)
    return svc.save_progress(db, response_id, form, data.answers)


@router.post("/forms/{slug}/responses", response_model=SubmitOut, status_code=201,
             dependencies=[Depends(submit_limiter)])
def submit(slug: str, data: SubmitIn, request: Request, db: Session = Depends(get_db)):
    form = form_repo.get_published_by_slug(db, slug)
    r = svc.submit(db, form, data.answers, data.response_id, request)
    return SubmitOut(id=r.id, status=r.status, thank_you_screen=form.thank_you_screen)
