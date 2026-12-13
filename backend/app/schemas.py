from datetime import datetime, timezone
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer

from .enums import FormStatus, QuestionType, ResponseStatus


def _iso(d: datetime) -> str:
    d = d.replace(tzinfo=timezone.utc) if d.tzinfo is None else d
    return d.isoformat().replace("+00:00", "Z")


UTCDT = Annotated[datetime, PlainSerializer(_iso, return_type=str)]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---------- themes ----------
class ThemeIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    colors: dict[str, str] = {}
    font: str = "Karla"
    background: dict[str, Any] = {}


class ThemeUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=80)
    colors: dict[str, str] | None = None
    font: str | None = None
    background: dict[str, Any] | None = None


class ThemeOut(ORM):
    id: str
    name: str
    colors: dict[str, str]
    font: str
    background: dict[str, Any]
    is_preset: bool


# ---------- questions ----------
class ChoiceIn(BaseModel):
    id: str | None = None
    label: str = Field(max_length=255)


class ChoiceOut(ORM):
    id: str
    label: str
    position: int


class QuestionCreate(BaseModel):
    type: QuestionType
    title: str = Field("", max_length=500)
    description: str | None = None
    required: bool = False
    properties: dict[str, Any] = {}
    choices: list[ChoiceIn] | None = None
    logic: dict[str, Any] | None = None
    position: int | None = Field(None, ge=0, description="Insert index; default appends")


class QuestionUpdate(BaseModel):
    type: QuestionType | None = None
    title: str | None = Field(None, max_length=500)
    description: str | None = None
    required: bool | None = None
    properties: dict[str, Any] | None = None
    choices: list[ChoiceIn] | None = None
    logic: dict[str, Any] | None = None


class QuestionOrder(BaseModel):
    ordered_ids: list[str]


class QuestionOut(ORM):
    id: str
    form_id: str
    position: int
    type: QuestionType
    title: str
    description: str | None
    required: bool
    properties: dict[str, Any]
    logic: dict[str, Any] | None
    choices: list[ChoiceOut]
    created_at: UTCDT
    updated_at: UTCDT


class PublicQuestionOut(ORM):
    id: str
    position: int
    type: QuestionType
    title: str
    description: str | None
    required: bool
    properties: dict[str, Any]
    logic: dict[str, Any] | None
    choices: list[ChoiceOut]


# ---------- forms ----------
class WelcomeScreen(BaseModel):
    enabled: bool = False
    title: str = Field("", max_length=300)
    description: str = Field("", max_length=1000)
    button_text: str = Field("Start", max_length=60)


class ThankYouScreen(BaseModel):
    title: str = Field("Thanks for completing this form!", max_length=300)
    message: str = Field("Your response has been recorded.", max_length=1000)
    button_text: str | None = Field(None, max_length=60)
    button_url: str | None = Field(None, max_length=500)


class FormSettings(BaseModel):
    model_config = ConfigDict(extra="allow")
    show_progress_bar: bool = True
    show_question_numbers: bool = True


class FormCreate(BaseModel):
    title: str = Field("Untitled form", min_length=1, max_length=255)
    template: Literal["contact", "feedback", "quiz"] | None = None


class FormUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    description: str | None = None
    welcome_screen: WelcomeScreen | None = None
    thank_you_screen: ThankYouScreen | None = None
    settings: FormSettings | None = None
    theme_id: str | None = None  # explicit null clears the theme


class FirstQuestion(ORM):
    title: str
    type: QuestionType


class FormSummaryOut(BaseModel):
    id: str
    title: str
    slug: str
    status: FormStatus
    description: str | None
    theme_id: str | None
    question_count: int
    response_count: int  # completed
    started_count: int
    first_question: FirstQuestion | None
    published_at: UTCDT | None
    created_at: UTCDT
    updated_at: UTCDT


class FormOut(ORM):
    id: str
    title: str
    slug: str
    status: FormStatus
    description: str | None
    welcome_screen: WelcomeScreen
    thank_you_screen: ThankYouScreen
    settings: FormSettings
    theme_id: str | None
    theme: ThemeOut | None
    questions: list[QuestionOut]
    published_at: UTCDT | None
    created_at: UTCDT
    updated_at: UTCDT


class PublicFormOut(ORM):
    id: str
    title: str
    slug: str
    description: str | None
    welcome_screen: WelcomeScreen
    thank_you_screen: ThankYouScreen
    settings: FormSettings
    theme: ThemeOut | None
    questions: list[PublicQuestionOut]


# ---------- responses ----------
class AnswersIn(BaseModel):
    """answers: {question_id: raw value}. Choice questions take a choice id, {"other": "text"}, or a list of those."""
    answers: dict[str, Any] = {}


class SubmitIn(AnswersIn):
    response_id: str | None = None  # complete an earlier started response


class StartOut(BaseModel):
    id: str
    status: ResponseStatus


class ResponseOut(BaseModel):
    id: str
    status: ResponseStatus
    started_at: UTCDT
    submitted_at: UTCDT | None
    duration_seconds: int | None
    answers: dict[str, Any]  # question_id -> display value


class AnswerDetail(BaseModel):
    question_id: str
    title: str
    type: QuestionType
    value: Any


class ResponseDetail(ResponseOut):
    form_id: str
    user_agent: str | None
    items: list[AnswerDetail]
    prev_id: str | None
    next_id: str | None


class ResponsePage(BaseModel):
    items: list[ResponseOut]
    total: int
    page: int
    page_size: int


class SubmitOut(BaseModel):
    id: str
    status: ResponseStatus
    thank_you_screen: ThankYouScreen


# ---------- summary ----------
class OptionStat(BaseModel):
    id: str
    label: str
    count: int
    percentage: float


class LatestAnswer(BaseModel):
    response_id: str
    value: Any
    submitted_at: UTCDT | None


class QuestionSummary(BaseModel):
    question_id: str
    type: QuestionType
    title: str
    answered_count: int
    options: list[OptionStat] | None = None
    distribution: list[OptionStat] | None = None
    average: float | None = None
    min: float | None = None
    max: float | None = None
    latest: list[LatestAnswer] | None = None


class FormSummary(BaseModel):
    total_responses: int
    started_count: int
    completion_rate: float
    avg_duration_seconds: float | None
    questions: list[QuestionSummary]
