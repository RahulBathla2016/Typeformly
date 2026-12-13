import pytest

from app.enums import QuestionType as T
from app.models import Choice, Question
from app.services.validation import AnswerError, validate_answer


def q(t, props=None, choices=()):
    x = Question(id="q", type=t, properties=props or {}, position=0)
    x.choices = [Choice(id=f"c{i}", label=l, position=i) for i, l in enumerate(choices)]
    return x


@pytest.mark.parametrize("t,val", [(T.email, "nope"), (T.email, 5), (T.number, "abc"), (T.number, True),
                                   (T.yes_no, "yes"), (T.rating, 0), (T.rating, 6), (T.rating, 2.5)])
def test_rejects(t, val):
    with pytest.raises(AnswerError):
        validate_answer(q(t), val)


def test_number_bounds():
    validate_answer(q(T.number, {"min": 1, "max": 5}), "3")
    for bad in (0, 6):
        with pytest.raises(AnswerError):
            validate_answer(q(T.number, {"min": 1, "max": 5}), bad)


def test_choice_rules():
    single = q(T.multiple_choice, choices=["A", "B"])
    assert validate_answer(single, "c0").value_json == {"choice_ids": ["c0"], "other": None}
    with pytest.raises(AnswerError):
        validate_answer(single, ["c0", "c1"])
    with pytest.raises(AnswerError):
        validate_answer(single, {"other": "x"})  # other not allowed
    multi = q(T.multiple_choice, {"allow_multiple": True, "allow_other": True}, ["A", "B"])
    c = validate_answer(multi, ["c0", {"other": "Z"}])
    assert c.value_text == "A, Z"
    with pytest.raises(AnswerError):
        validate_answer(q(T.dropdown, choices=["A"]), "bogus")


def test_text_limits():
    assert validate_answer(q(T.short_text), "  hi ").value_text == "hi"
    with pytest.raises(AnswerError):
        validate_answer(q(T.short_text, {"max_length": 3}), "toolong")
