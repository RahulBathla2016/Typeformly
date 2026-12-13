import os
import tempfile

_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.db import Base, engine  # noqa: E402
from app.core.ratelimit import submit_limiter  # noqa: E402
from app.main import app  # noqa: E402

API = "/api/v1"


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    submit_limiter.reset()
    with TestClient(app) as c:  # lifespan creates tables + default user + presets
        yield c


@pytest.fixture()
def published(client):
    """Published form: name (required short_text), email, rating(3), choice(single), yes/no."""
    form = client.post(f"{API}/forms", json={"title": "Test"}).json()
    fid = form["id"]
    client.delete(f"{API}/questions/{form['questions'][0]['id']}")
    mk = lambda **kw: client.post(f"{API}/forms/{fid}/questions", json=kw).json()
    qs = {
        "name": mk(type="short_text", title="Name", required=True),
        "email": mk(type="email", title="Email"),
        "rating": mk(type="rating", title="Rate", required=True, properties={"steps": 5}),
        "choice": mk(type="multiple_choice", title="Pick", choices=[{"label": "A"}, {"label": "B"}]),
        "yn": mk(type="yes_no", title="Sure?"),
    }
    r = client.post(f"{API}/forms/{fid}/publish")
    assert r.status_code == 200, r.text
    return {"form": r.json(), "qs": qs, "slug": r.json()["slug"], "id": fid}
