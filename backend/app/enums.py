import enum


class QuestionType(str, enum.Enum):
    short_text = "short_text"
    long_text = "long_text"
    multiple_choice = "multiple_choice"
    dropdown = "dropdown"
    email = "email"
    number = "number"
    yes_no = "yes_no"
    rating = "rating"


CHOICE_TYPES = {QuestionType.multiple_choice, QuestionType.dropdown}


class FormStatus(str, enum.Enum):
    draft = "draft"
    published = "published"


class ResponseStatus(str, enum.Enum):
    in_progress = "in_progress"
    completed = "completed"
