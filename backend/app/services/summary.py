from collections import defaultdict

from sqlalchemy.orm import Session

from ..enums import CHOICE_TYPES, QuestionType as T
from ..models import Form
from ..repositories import responses as repo
from ..schemas import FormSummary, LatestAnswer, OptionStat, QuestionSummary
from .responses import display_value
from .validation import OTHER


def _stats(items: list[tuple[str, str, int]], total: int) -> list[OptionStat]:
    return [OptionStat(id=i, label=l, count=c, percentage=round(100 * c / total, 1) if total else 0.0) for i, l, c in items]


def build_summary(db: Session, form: Form) -> FormSummary:
    started, done, avg = repo.counts(db, form.id)
    done = int(done or 0)
    by_q = defaultdict(list)
    for a, submitted in repo.completed_answers(db, form.id):
        by_q[a.question_id].append((a, submitted))

    out = []
    for q in form.questions:
        rows = by_q.get(q.id, [])
        n = len(rows)
        s = QuestionSummary(question_id=q.id, type=q.type, title=q.title, answered_count=n)
        if q.type in CHOICE_TYPES:
            tally = {c.id: 0 for c in q.choices}
            other = 0
            for a, _ in rows:
                j = a.value_json or {}
                for cid in j.get("choice_ids", []):
                    tally[cid] = tally.get(cid, 0) + 1
                other += 1 if j.get("other") else 0
            items = [(c.id, c.label, tally[c.id]) for c in q.choices]
            if other:
                items.append((OTHER, "Other", other))
            s.options = _stats(items, n)
        elif q.type == T.yes_no:
            yes = sum(1 for a, _ in rows if a.value_boolean)
            s.options = _stats([("yes", "Yes", yes), ("no", "No", n - yes)], n)
        elif q.type == T.rating:
            steps = int((q.properties or {}).get("steps") or 5)
            vals = [int(a.value_number) for a, _ in rows if a.value_number is not None]
            s.average = round(sum(vals) / len(vals), 2) if vals else None
            s.distribution = _stats([(str(i), str(i), vals.count(i)) for i in range(1, steps + 1)], len(vals))
        else:
            if q.type == T.number:
                vals = [a.value_number for a, _ in rows if a.value_number is not None]
                if vals:
                    s.average, s.min, s.max = round(sum(vals) / len(vals), 2), min(vals), max(vals)
            s.latest = [LatestAnswer(response_id=a.response_id, value=display_value(q, a), submitted_at=sub)
                        for a, sub in rows[:5]]
        out.append(s)
    return FormSummary(total_responses=done, started_count=int(started or 0),
                       completion_rate=round(done / started, 4) if started else 0.0,
                       avg_duration_seconds=round(float(avg), 1) if avg is not None else None, questions=out)
