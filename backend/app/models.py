"""SQLAlchemy 2.0 models. See README for the ER diagram and normalization notes."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import (JSON, Boolean, DateTime, Enum, Float, ForeignKey, Index, Integer, String, Text,
                        UniqueConstraint)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .core.db import Base
from .enums import FormStatus, QuestionType, ResponseStatus


def new_id() -> str:
    return uuid.uuid4().hex


def utcnow() -> datetime:
    """Naive UTC (SQLite has no tz support); schemas re-attach 'Z' on output."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _enum(e):
    return Enum(e, native_enum=False, length=32, validate_strings=True)


def default_welcome() -> dict:
    return {"enabled": False, "title": "", "description": "", "button_text": "Start"}


def default_thank_you() -> dict:
    return {"title": "Thanks for completing this form!", "message": "Your response has been recorded.",
            "button_text": None, "button_url": None}


def default_settings() -> dict:
    return {"show_progress_bar": True, "show_question_numbers": True}


class User(Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)


class Theme(Base):
    __tablename__ = "themes"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    owner_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(80))
    colors: Mapped[dict] = mapped_column(JSON, default=dict)  # background, question, answer, button_bg, button_text
    font: Mapped[str] = mapped_column(String(80), default="Karla")
    background: Mapped[dict] = mapped_column(JSON, default=dict)  # {type: color|gradient|image, value}
    is_preset: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)


class Form(Base):
    __tablename__ = "forms"
    __table_args__ = (Index("ix_forms_owner_status", "owner_id", "status"),)
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(255), default="Untitled form")
    slug: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    status: Mapped[FormStatus] = mapped_column(_enum(FormStatus), default=FormStatus.draft)
    description: Mapped[str | None] = mapped_column(Text)
    welcome_screen: Mapped[dict] = mapped_column(JSON, default=default_welcome)
    thank_you_screen: Mapped[dict] = mapped_column(JSON, default=default_thank_you)
    theme_id: Mapped[str | None] = mapped_column(ForeignKey("themes.id", ondelete="SET NULL"))
    settings: Mapped[dict] = mapped_column(JSON, default=default_settings)
    published_at: Mapped[datetime | None] = mapped_column(DateTime)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime)  # soft delete

    theme: Mapped[Theme | None] = relationship()
    questions: Mapped[list["Question"]] = relationship(
        back_populates="form", order_by="Question.position", cascade="all, delete-orphan", passive_deletes=True)


class Question(Base):
    __tablename__ = "questions"
    __table_args__ = (UniqueConstraint("form_id", "position", name="uq_question_form_position"),)
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    type: Mapped[QuestionType] = mapped_column(_enum(QuestionType))
    title: Mapped[str] = mapped_column(String(500), default="")
    description: Mapped[str | None] = mapped_column(Text)
    required: Mapped[bool] = mapped_column(Boolean, default=False)
    properties: Mapped[dict] = mapped_column(JSON, default=dict)
    logic: Mapped[dict | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    form: Mapped[Form] = relationship(back_populates="questions")
    choices: Mapped[list["Choice"]] = relationship(
        back_populates="question", order_by="Choice.position", cascade="all, delete-orphan", passive_deletes=True)


class Choice(Base):
    __tablename__ = "choices"
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    question_id: Mapped[str] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    label: Mapped[str] = mapped_column(String(255), default="")
    position: Mapped[int] = mapped_column(Integer, default=0)
    question: Mapped[Question] = relationship(back_populates="choices")


class FormResponse(Base):
    __tablename__ = "responses"
    __table_args__ = (Index("ix_responses_form_status", "form_id", "status"),
                      Index("ix_responses_form_started", "form_id", "started_at"))
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    form_id: Mapped[str] = mapped_column(ForeignKey("forms.id", ondelete="CASCADE"))
    status: Mapped[ResponseStatus] = mapped_column(_enum(ResponseStatus), default=ResponseStatus.in_progress)
    started_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime)
    duration_seconds: Mapped[int | None] = mapped_column(Integer)
    user_agent: Mapped[str | None] = mapped_column(String(300))
    ip_hash: Mapped[str | None] = mapped_column(String(64))  # salted SHA-256, never the raw IP

    answers: Mapped[list["Answer"]] = relationship(back_populates="response", cascade="all, delete-orphan",
                                                    passive_deletes=True)


class Answer(Base):
    """Typed value columns keep aggregation in plain SQL (AVG(value_number), COUNT by boolean...).
    Choice answers store ids in value_json: {"choice_ids": [...], "other": str|None}."""
    __tablename__ = "answers"
    __table_args__ = (UniqueConstraint("response_id", "question_id", name="uq_answer_response_question"),
                      Index("ix_answers_question", "question_id"))
    id: Mapped[str] = mapped_column(String(32), primary_key=True, default=new_id)
    response_id: Mapped[str] = mapped_column(ForeignKey("responses.id", ondelete="CASCADE"))
    question_id: Mapped[str] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    value_text: Mapped[str | None] = mapped_column(Text)
    value_number: Mapped[float | None] = mapped_column(Float)
    value_boolean: Mapped[bool | None] = mapped_column(Boolean)
    value_json: Mapped[dict | list | None] = mapped_column(JSON)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    response: Mapped[FormResponse] = relationship(back_populates="answers")
