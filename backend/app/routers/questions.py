from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..deps import get_current_user
from ..models import User
from ..repositories import forms as form_repo, questions as repo
from ..schemas import QuestionCreate, QuestionOrder, QuestionOut, QuestionUpdate
from ..services import questions as svc

router = APIRouter(tags=["questions"])


@router.post("/forms/{form_id}/questions", response_model=QuestionOut, status_code=201)
def create(form_id: str, data: QuestionCreate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.create_question(db, form_repo.get_owned(db, form_id, user.id), data)


@router.put("/forms/{form_id}/questions/order", response_model=list[QuestionOut])
def reorder(form_id: str, data: QuestionOrder, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.reorder(db, form_repo.get_owned(db, form_id, user.id), data.ordered_ids)


@router.patch("/questions/{question_id}", response_model=QuestionOut)
def update(question_id: str, data: QuestionUpdate, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.update_question(db, repo.get_owned(db, question_id, user.id), data)


@router.delete("/questions/{question_id}", status_code=204)
def delete(question_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    svc.delete_question(db, repo.get_owned(db, question_id, user.id))
    return Response(status_code=204)


@router.post("/questions/{question_id}/duplicate", response_model=QuestionOut, status_code=201)
def duplicate(question_id: str, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return svc.duplicate_question(db, repo.get_owned(db, question_id, user.id))
