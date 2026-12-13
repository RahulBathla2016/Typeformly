from fastapi import APIRouter, Depends, Query, Response as HttpResponse
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..deps import get_current_user
from ..enums import ResponseStatus
from ..models import User
from ..repositories import forms as form_repo, responses as repo
from ..schemas import FormSummary, ResponseDetail, ResponsePage
from ..services import responses as svc
from ..services.summary import build_summary

router = APIRouter(tags=["results"])


@router.get("/forms/{form_id}/responses", response_model=ResponsePage)
def list_responses(form_id: str, page: int = Query(1, ge=1), page_size: int = Query(25, ge=1, le=100),
                   status: ResponseStatus | None = None,
                   db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_repo.get_owned(db, form_id, user.id)
    rows, total = repo.page(db, form.id, page, page_size, status)
    qmap = {q.id: q for q in form.questions}
    return ResponsePage(items=[svc.to_out(r, qmap) for r in rows], total=total, page=page, page_size=page_size)


@router.get("/forms/{form_id}/summary", response_model=FormSummary)
def summary(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return build_summary(db, form_repo.get_owned(db, form_id, user.id))


@router.get("/forms/{form_id}/responses/export.csv")
def export_csv(form_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    form = form_repo.get_owned(db, form_id, user.id)
    return HttpResponse(svc.export_csv(db, form), media_type="text/csv; charset=utf-8",
                        headers={"Content-Disposition": f'attachment; filename="{form.slug}-responses.csv"'})


@router.get("/responses/{response_id}", response_model=ResponseDetail)
def get_response(response_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    r = repo.get_owned(db, response_id, user.id)
    return svc.to_detail(db, r, form_repo.get_owned(db, r.form_id, user.id))


@router.delete("/responses/{response_id}", status_code=204)
def delete_response(response_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    db.delete(repo.get_owned(db, response_id, user.id))
    db.commit()
    return HttpResponse(status_code=204)
