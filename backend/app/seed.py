"""Seed demo data: `python -m app.seed` (idempotent; add --reset to wipe the DB first)."""
import random
import sys
from datetime import timedelta

from sqlalchemy import select

from .core.db import Base, SessionLocal, engine
from .enums import FormStatus, QuestionType as T, ResponseStatus
from .models import Answer, Form, FormResponse, Question, Theme, utcnow
from .services.bootstrap import ensure_default_user, ensure_presets
from .services.questions import make_question
from .services.validation import validate_answers

NAMES = ["Maya Patel", "Liam Chen", "Sofia Rossi", "Noah Williams", "Aisha Khan", "Lucas Martin", "Emma Johansson",
         "Omar Hassan", "Zoe Fischer", "Ethan Brooks", "Priya Nair", "Mateo Garcia", "Hannah Lee", "Yuki Tanaka"]
COMMENTS = ["Loved the onboarding, super smooth.", "Would be great to have dark mode.", "Support replied within minutes!",
            "Pricing is a bit confusing.", "The editor feels fast and calm.", "Please add more integrations.",
            "Nothing to add, keep going!", "Mobile experience could be better.", "Great product overall."]
NOTES = ["Vegetarian please.", "Arriving a bit late.", "Bringing a plus one.", "Looking forward to it!", "No notes."]


def _form(db, owner, slug, title, status, qs, description=None):
    form = Form(owner_id=owner.id, title=title, slug=slug, status=status, description=description,
                published_at=utcnow() - timedelta(days=30) if status == FormStatus.published else None)
    db.add(form)
    db.flush()
    questions = [make_question(form.id, i, d) for i, d in enumerate(qs)]
    db.add_all(questions)
    db.flush()
    return form, questions


def _gen(q: Question, rng: random.Random):
    p = q.properties or {}
    if q.type == T.short_text:
        return rng.choice(NAMES)
    if q.type == T.email:
        return rng.choice(NAMES).lower().replace(" ", ".") + f"{rng.randint(1, 99)}@example.com"
    if q.type == T.long_text:
        return rng.choice(COMMENTS if "else" in q.title or "better" in q.title else NOTES)
    if q.type == T.number:
        return rng.randint(int(p.get("min") or 1), int(p.get("max") or 5))
    if q.type == T.yes_no:
        return rng.random() < 0.72
    if q.type == T.rating:
        steps = int(p.get("steps", 5))
        return rng.choices(range(1, steps + 1), weights=[1, 2, 4, 9, 7][:steps] + [3] * max(0, steps - 5))[0]
    ids = [c.id for c in q.choices]
    weights = [len(ids) - i for i in range(len(ids))]
    if p.get("allow_multiple"):
        picks = list(dict.fromkeys(rng.choices(ids, weights, k=rng.randint(1, 3))))
        return picks
    if p.get("allow_other") and rng.random() < 0.08:
        return {"other": rng.choice(["Podcast", "Conference", "Newsletter"])}
    return rng.choices(ids, weights)[0]


def _responses(db, form, questions, n, rng):
    now = utcnow()
    for _ in range(n):
        started = now - timedelta(days=rng.random() * 30, minutes=rng.randint(0, 600))
        partial = rng.random() < 0.15
        raw = {q.id: _gen(q, rng) for q in questions if q.required or rng.random() > 0.25}
        if partial:
            keep = questions[: rng.randint(1, max(1, len(questions) - 1))]
            raw = {q.id: v for q, v in ((q, raw.get(q.id)) for q in keep) if v is not None}
        res = validate_answers(questions, raw, partial=partial)
        assert not res.errors, res.errors
        r = FormResponse(form_id=form.id, started_at=started, user_agent="Seed/1.0", ip_hash=f"seed{rng.randint(1, 9999)}")
        if not partial:
            dur = rng.randint(35, 420)
            r.status, r.duration_seconds, r.submitted_at = ResponseStatus.completed, dur, started + timedelta(seconds=dur)
        for qid, c in res.columns.items():
            r.answers.append(Answer(question_id=qid, value_text=c.value_text, value_number=c.value_number,
                                    value_boolean=c.value_boolean, value_json=c.value_json))
        db.add(r)


def run(reset: bool = False) -> None:
    if reset:
        Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    rng = random.Random(42)
    with SessionLocal() as db:
        owner = ensure_default_user(db)
        ensure_presets(db)
        if db.scalar(select(Form.id).where(Form.slug == "customer-feedback-survey")):
            print("Already seeded (use --reset to start over).")
            return
        theme = db.scalars(select(Theme).where(Theme.name == "Classic Blue")).first()

        def q(t, title, req=False, choices=None, **props):
            return {"type": t, "title": title, "required": req, "choices": choices, "properties": props}

        f1, qs1 = _form(db, owner, "customer-feedback-survey", "Customer Feedback Survey", FormStatus.published, [
            q("short_text", "What's your name?", True),
            q("email", "What's your email address?", True),
            q("multiple_choice", "How did you hear about us?", True,
              ["Search", "Friend or colleague", "Social media", "Advertisement"], allow_other=True),
            q("rating", "How satisfied are you with Formly overall?", True, steps=5, shape="star"),
            q("multiple_choice", "Which features do you use most?", False,
              ["Form builder", "Themes", "Results dashboard", "CSV export"], allow_multiple=True),
            q("dropdown", "Which plan are you on?", True, ["Free", "Plus", "Business", "Enterprise"]),
            q("yes_no", "Would you recommend us to a friend?", True),
            q("long_text", "Is there anything else we could do better?"),
        ], "Tell us how we're doing.")
        f1.theme_id = theme.id
        # logic: unhappy customers (rating < 3) skip feature/plan questions and jump to the recommend question
        qs1[3].logic = {"rules": [{"op": "lt", "value": 3, "jump_to": qs1[6].id}]}
        _responses(db, f1, qs1, 40, rng)

        f2, qs2 = _form(db, owner, "event-registration", "Event Registration", FormStatus.published, [
            q("short_text", "What's your full name?", True),
            q("email", "Where should we send your ticket?", True),
            q("number", "How many guests are you bringing?", True, min=0, max=5),
            q("dropdown", "Which session would you like to attend?", True,
              ["Morning keynote", "Design workshop", "Engineering deep-dive", "Evening mixer"]),
            q("multiple_choice", "Any dietary requirements?", False,
              ["Vegetarian", "Vegan", "Gluten-free", "Nut allergy"], allow_multiple=True, allow_other=True),
            q("long_text", "Anything else we should know?"),
        ], "Join us for a day of talks and workshops.")
        _responses(db, f2, qs2, 25, rng)

        _form(db, owner, "untitled-form", "Untitled form", FormStatus.draft, [
            q("short_text", "What's your name?", True),
            q("long_text", "Tell us a bit about yourself"),
        ])
        db.commit()
        print("Seeded: 1 creator, 5 theme presets, 3 forms (Customer Feedback 40 responses, Event Registration 25).")


if __name__ == "__main__":
    run("--reset" in sys.argv)
