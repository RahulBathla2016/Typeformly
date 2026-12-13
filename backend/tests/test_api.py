from .conftest import API


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_error_envelope_404(client):
    r = client.get(f"{API}/forms/nope")
    assert r.status_code == 404 and r.json()["error"]["code"] == "not_found"


def test_templates_and_reorder_persists(client):
    f = client.post(f"{API}/forms", json={"title": "T", "template": "contact"}).json()
    ids = [q["id"] for q in f["questions"]]
    r = client.put(f"{API}/forms/{f['id']}/questions/order", json={"ordered_ids": ids[::-1]})
    assert [q["id"] for q in r.json()] == ids[::-1]
    assert [q["position"] for q in r.json()] == [0, 1, 2]
    bad = client.put(f"{API}/forms/{f['id']}/questions/order", json={"ordered_ids": ids[:2]})
    assert bad.status_code == 422


def test_add_insert_duplicate_delete(client):
    f = client.post(f"{API}/forms", json={"title": "T", "template": "contact"}).json()
    new = client.post(f"{API}/forms/{f['id']}/questions", json={"type": "dropdown", "position": 1}).json()
    assert new["position"] == 1 and len(new["choices"]) == 3
    dup = client.post(f"{API}/questions/{new['id']}/duplicate").json()
    assert dup["position"] == 2
    assert client.delete(f"{API}/questions/{new['id']}").status_code == 204
    qs = client.get(f"{API}/forms/{f['id']}").json()["questions"]
    assert [q["position"] for q in qs] == list(range(len(qs)))


def test_publish_requires_titles(client):
    f = client.post(f"{API}/forms", json={"title": "T"}).json()  # starter question has empty title
    r = client.post(f"{API}/forms/{f['id']}/publish")
    assert r.status_code == 422 and f["questions"][0]["id"] in r.json()["error"]["fields"]


def test_unpublished_is_404_publicly(client):
    f = client.post(f"{API}/forms", json={"title": "T"}).json()
    assert client.get(f"{API}/public/forms/{f['slug']}").status_code == 404


def test_duplicate_and_soft_delete_form(client, published):
    d = client.post(f"{API}/forms/{published['id']}/duplicate").json()
    assert d["status"] == "draft" and len(d["questions"]) == 5
    assert client.delete(f"{API}/forms/{d['id']}").status_code == 204
    assert client.get(f"{API}/forms/{d['id']}").status_code == 404
    assert d["id"] not in [f["id"] for f in client.get(f"{API}/forms").json()]


def test_submit_validation_errors_keyed_by_question(client, published):
    qs, slug = published["qs"], published["slug"]
    r = client.post(f"{API}/public/forms/{slug}/responses",
                    json={"answers": {qs["email"]["id"]: "not-an-email", qs["rating"]["id"]: 9}})
    assert r.status_code == 422
    fields = r.json()["error"]["fields"]
    assert set(fields) == {qs["name"]["id"], qs["email"]["id"], qs["rating"]["id"]}
    assert "required" in fields[qs["name"]["id"]]


def test_full_flow_summary_and_csv(client, published):
    qs, slug, fid = published["qs"], published["slug"], published["id"]
    a_id = qs["choice"]["choices"][0]["id"]
    start = client.post(f"{API}/public/forms/{slug}/responses/start").json()
    assert client.patch(f"{API}/public/responses/{start['id']}",
                        json={"answers": {qs["name"]["id"]: "Ada"}}).status_code == 200
    ok = client.post(f"{API}/public/forms/{slug}/responses", json={
        "response_id": start["id"],
        "answers": {qs["rating"]["id"]: 4, qs["choice"]["id"]: a_id, qs["yn"]["id"]: True}})
    assert ok.status_code == 201 and ok.json()["status"] == "completed"
    # second, abandoned respondent
    client.post(f"{API}/public/forms/{slug}/responses/start")

    s = client.get(f"{API}/forms/{fid}/summary").json()
    assert s["total_responses"] == 1 and s["started_count"] == 2 and s["completion_rate"] == 0.5
    by = {x["question_id"]: x for x in s["questions"]}
    assert by[qs["rating"]["id"]]["average"] == 4.0
    assert by[qs["choice"]["id"]]["options"][0]["count"] == 1
    assert by[qs["name"]["id"]]["latest"][0]["value"] == "Ada"

    page = client.get(f"{API}/forms/{fid}/responses?page_size=1").json()
    assert page["total"] == 2 and len(page["items"]) == 1
    rid = ok.json()["id"]
    d = client.get(f"{API}/responses/{rid}").json()
    assert d["items"][0]["value"] == "Ada"
    # resubmitting a completed response is rejected
    again = client.post(f"{API}/public/forms/{slug}/responses", json={"response_id": rid, "answers": {}})
    assert again.status_code == 409

    csv_text = client.get(f"{API}/forms/{fid}/responses/export.csv").text
    assert "Ada" in csv_text and csv_text.splitlines()[0].startswith("Response ID,Status")
    assert client.delete(f"{API}/responses/{rid}").status_code == 204


def test_logic_skips_required_questions(client):
    f = client.post(f"{API}/forms", json={"title": "L"}).json()
    fid = f["id"]
    client.delete(f"{API}/questions/{f['questions'][0]['id']}")
    mk = lambda **kw: client.post(f"{API}/forms/{fid}/questions", json=kw).json()
    q1 = mk(type="yes_no", title="Q1", required=True)
    q2 = mk(type="short_text", title="Q2", required=True)
    q3 = mk(type="short_text", title="Q3", required=True)
    r = client.patch(f"{API}/questions/{q1['id']}", json={"logic": {"rules": [{"op": "equals", "value": False, "jump_to": q3["id"]}]}})
    assert r.status_code == 200
    slug = client.post(f"{API}/forms/{fid}/publish").json()["slug"]
    ok = client.post(f"{API}/public/forms/{slug}/responses", json={"answers": {q1["id"]: False, q3["id"]: "x"}})
    assert ok.status_code == 201  # Q2 skipped by the jump, so its required flag is not enforced
    bad = client.post(f"{API}/public/forms/{slug}/responses", json={"answers": {q1["id"]: True, q3["id"]: "x"}})
    assert bad.status_code == 422 and q2["id"] in bad.json()["error"]["fields"]
    # jumps backward / to unknown ids are rejected at write time
    assert client.patch(f"{API}/questions/{q3['id']}", json={"logic": {"rules": [{"op": "equals", "value": "x", "jump_to": q1["id"]}]}}).status_code == 422


def test_rate_limit_on_submit(client, published):
    codes = [client.post(f"{API}/public/forms/{published['slug']}/responses/start").status_code for _ in range(12)]
    assert codes.count(429) == 2
