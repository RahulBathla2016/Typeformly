def _q(type_, title, required=False, choices=None, **props):
    return {"type": type_, "title": title, "required": required, "choices": choices, "properties": props}


TEMPLATES: dict[str | None, list[dict]] = {
    None: [_q("short_text", "")],
    "contact": [
        _q("short_text", "What's your name?", True),
        _q("email", "What's your email address?", True),
        _q("long_text", "How can we help?", True),
    ],
    "feedback": [
        _q("rating", "How would you rate your experience?", True, steps=5, shape="star"),
        _q("multiple_choice", "What did you like most?", False,
           ["Ease of use", "Design", "Speed", "Support"], allow_multiple=True, allow_other=True),
        _q("long_text", "Anything we could do better?"),
    ],
    "quiz": [
        _q("multiple_choice", "Which planet is known as the Red Planet?", True, ["Venus", "Mars", "Jupiter"]),
        _q("yes_no", "Is the Great Wall of China visible from space with the naked eye?", True),
        _q("number", "How many continents are there?", True, min=1, max=20),
    ],
}
