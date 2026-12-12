from concurrent.futures import ThreadPoolExecutor
from test_portal import client, attendance, write
from sqlalchemy import event


def test_invalid_envelope(client):
    c, _ = client
    r = c.put(
        "/modules/attendance",
        json={"version": False, "value": [], "secret": "sensitive"},
    )
    assert r.status_code == 422 and "sensitive" not in r.text


def test_single_winner(client):
    c, _ = client
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(
                lambda i: write(c, "attendance", [attendance()], 0).status_code,
                range(2),
            )
        )
    assert sorted(codes) == [200, 409]
    assert len(c.get("/state").json()["data"]["activityLog"]) == 1


def test_public_projection(client):
    c, actor = client
    actor["role"] = "public_member"
    statements = []
    event.listen(
        c.app.state.engine,
        "before_cursor_execute",
        lambda conn, cur, sql, *_: statements.append(sql),
    )
    assert c.get("/state").status_code == 200
    assert "dlbc_people" not in " ".join(statements)


def test_audit_page(client):
    c, actor = client
    write(c, "attendance", [attendance()])
    assert len(c.get("/audit?limit=1").json()["items"]) == 1
    actor["role"] = "full_access"
    assert c.get("/audit").status_code == 403


def test_probes(client, monkeypatch):
    from sqlalchemy.exc import OperationalError

    c, _ = client
    assert c.get("/ready").status_code == 200

    def unavailable():
        raise OperationalError("private", {}, Exception("private"))

    monkeypatch.setattr(c.app.state.engine, "connect", unavailable)
    assert c.get("/live").status_code == 200
    result = c.get("/ready")
    assert result.status_code == 503 and "private" not in result.text
