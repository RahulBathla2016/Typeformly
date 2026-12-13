"""Single source of truth for answer validation (final submit, partial save, seeding)."""
import math
import re
from dataclasses import dataclass, field
from typing import Any

from ..enums import CHOICE_TYPES, QuestionType as T
from ..models import Question

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
OTHER = "__other__"
LOGIC_OPS = {"equals", "not_equals", "gt", "lt"}


class AnswerError(ValueError):
    pass


@dataclass
class Columns:
    value_text: str | None = None
    value_number: float | None = None
    value_boolean: bool | None = None
    value_json: Any = None


@dataclass
class Result:
    columns: dict[str, Columns] = field(default_factory=dict)
    cleared: set[str] = field(default_factory=set)
    errors: dict[str, str] = field(default_factory=dict)


def is_empty(raw: Any) -> bool:
    if raw is None:
        return True
    if isinstance(raw, str):
        return raw.strip() == ""
    if isinstance(raw, (list, dict)):
        if isinstance(raw, dict) and set(raw) == {"other"}:
            return not str(raw["other"] or "").strip()
        return len(raw) == 0
    return False


def _choice(q: Question, raw: Any) -> Columns:
    p = q.properties or {}
    by_id = {c.id: c.label for c in q.choices}
    items = raw if isinstance(raw, list) else [raw]
    multi = q.type == T.multiple_choice and bool(p.get("allow_multiple"))
    ids: list[str] = []
    other: str | None = None
    for it in items:
        if isinstance(it, str) and it in by_id:
            if it not in ids:
                ids.append(it)
        elif isinstance(it, dict) and "other" in it:
            if not (q.type == T.multiple_choice and p.get("allow_other")):
                raise AnswerError("'Other' isn't available for this question.")
            text = str(it["other"] or "").strip()
            if text:
                if len(text) > 255:
                    raise AnswerError("Please keep 'Other' under 255 characters.")
                other = text
        else:
            raise AnswerError("Please pick one of the available options.")
    n = len(ids) + (1 if other else 0)
    if n == 0:
        raise AnswerError("Please pick an option.")
    if not multi and n > 1:
        raise AnswerError("Please pick only one option.")
    max_choices = p.get("max_choices")
    if multi and max_choices and n > int(max_choices):
        raise AnswerError(f"Please choose at most {max_choices}.")
    labels = [by_id[i] for i in ids] + ([other] if other else [])
    return Columns(value_text=", ".join(labels), value_json={"choice_ids": ids, "other": other})


def validate_answer(q: Question, raw: Any) -> Columns:
    t, p = q.type, (q.properties or {})
    if t in (T.short_text, T.long_text, T.email):
        if not isinstance(raw, str):
            raise AnswerError("Please enter some text.")
        v = raw.strip()
        limit = min(int(p.get("max_length") or (10000 if t == T.long_text else 255)), 10000)
        if len(v) > limit:
            raise AnswerError(f"Please keep this under {limit} characters.")
        if t == T.email and not EMAIL_RE.match(v):
            raise AnswerError("Hmm… that email doesn't look right.")
        return Columns(value_text=v)
    if t == T.number:
        if isinstance(raw, bool):
            raise AnswerError("Please enter a valid number.")
        try:
            num = float(raw)
        except (TypeError, ValueError):
            raise AnswerError("Please enter a valid number.") from None
        if not math.isfinite(num):
            raise AnswerError("Please enter a valid number.")
        mn, mx = p.get("min"), p.get("max")
        if mn is not None and num < float(mn):
            raise AnswerError(f"Must be {mn} or more.")
        if mx is not None and num > float(mx):
            raise AnswerError(f"Must be {mx} or less.")
        return Columns(value_number=num)
    if t == T.yes_no:
        if not isinstance(raw, bool):
            raise AnswerError("Please choose Yes or No.")
        return Columns(value_boolean=raw)
    if t == T.rating:
        steps = min(max(int(p.get("steps") or 5), 1), 10)
        if isinstance(raw, bool) or not isinstance(raw, (int, float)) or int(raw) != raw or not 1 <= raw <= steps:
            raise AnswerError(f"Please pick a rating from 1 to {steps}.")
        return Columns(value_number=float(raw))
    if t in CHOICE_TYPES:
        return _choice(q, raw)
    raise AnswerError("Unsupported question type.")


# ---------- logic jumps ----------
def _comparable(q: Question, c: Columns):
    if q.type in CHOICE_TYPES:
        ids = set((c.value_json or {}).get("choice_ids", []))
        if (c.value_json or {}).get("other"):
            ids.add(OTHER)
        return ids
    if q.type == T.yes_no:
        return c.value_boolean
    if q.type in (T.number, T.rating):
        return c.value_number
    return c.value_text


def _match(op: str, expected: Any, actual: Any) -> bool:
    if actual is None:
        return False
    if isinstance(actual, set):
        hit = expected in actual
        return hit if op == "equals" else (not hit if op == "not_equals" else False)
    try:
        if op == "equals":
            return actual == expected
        if op == "not_equals":
            return actual != expected
        if op == "gt":
            return float(actual) > float(expected)
        if op == "lt":
            return float(actual) < float(expected)
    except (TypeError, ValueError):
        return False
    return False


def next_index(questions: list[Question], idx: int, cols: Columns | None) -> int:
    """Index of the question shown after questions[idx]; honors forward-only jump rules."""
    q = questions[idx]
    logic = q.logic or {}
    if cols is not None and logic:
        actual = _comparable(q, cols)
        target = next((r.get("jump_to") for r in logic.get("rules", [])
                       if r.get("op") in LOGIC_OPS and _match(r["op"], r.get("value"), actual)), None)
        target = target or logic.get("otherwise")
        pos = {x.id: i for i, x in enumerate(questions)}
        if target in pos and pos[target] > idx:
            return pos[target]
    return idx + 1


def visited_path(questions: list[Question], cols: dict[str, Columns]) -> list[Question]:
    path, idx = [], 0
    while idx < len(questions):
        path.append(questions[idx])
        idx = next_index(questions, idx, cols.get(questions[idx].id))
    return path


def validate_answers(questions: list[Question], answers: dict[str, Any], *, partial: bool) -> Result:
    by_id = {q.id: q for q in questions}
    res = Result()
    for qid, raw in answers.items():
        q = by_id.get(qid)
        if q is None:
            res.errors[qid] = "Unknown question."
        elif is_empty(raw):
            res.cleared.add(qid)
        else:
            try:
                res.columns[qid] = validate_answer(q, raw)
            except AnswerError as e:
                res.errors[qid] = str(e)
    if not partial:
        path = visited_path(sorted(questions, key=lambda x: x.position), res.columns)
        ids = {q.id for q in path}
        res.errors = {k: v for k, v in res.errors.items() if k in ids or k not in by_id}
        for q in path:
            if q.required and q.id not in res.columns and q.id not in res.errors:
                res.errors[q.id] = "This question is required."
        res.columns = {k: v for k, v in res.columns.items() if k in ids}  # drop skipped branches
    return res
