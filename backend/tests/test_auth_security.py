import httpx
import pytest
from app import create_app
from fastapi.testclient import TestClient
from test_portal import client, write, attendance


@pytest.fixture
def real(tmp_path, monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://example.invalid")
    monkeypatch.setenv("SUPABASE_ANON_KEY", "fixture")
    return TestClient(create_app("sqlite:///" + str(tmp_path / "auth.db")))


@pytest.mark.parametrize(
    "status,expected", [(401, 401), (403, 401), (500, 503), (429, 503), (200, 503)]
)
def test_provider(real, monkeypatch, status, expected):
    monkeypatch.setattr(
        httpx,
        "get",
        lambda *a, **kw: httpx.Response(status, json={"message": "expired"}),
    )
    r = real.get("/state", headers={"Authorization": "Bearer synthetic"})
    assert r.status_code == expected and "synthetic" not in r.text


def test_invalid_token(real, monkeypatch):
    monkeypatch.setattr(httpx, "get", lambda *a, **kw: pytest.fail("unexpected call"))
    assert (
        real.get("/state", headers={"Authorization": "Bearer two tokens"}).status_code
        == 401
    )


def test_no_usher_reorder(client):
    c, a = client
    assert (
        write(
            c,
            "attendance",
            [attendance(), {**attendance(), "id": "b", "date": "2026-01-01"}],
        ).status_code
        == 200
    )
    a["role"] = "usher_entry"
    rows = c.get("/state").json()["data"]["attendance"]
    assert write(c, "attendance", rows[::-1]).status_code == 403


def test_no_audit_write(client):
    c, _ = client
    assert write(c, "activityLog", []).status_code == 404


def test_rate_limit(tmp_path, monkeypatch):
    monkeypatch.setenv("REQUESTS_PER_MINUTE", "1")
    c = TestClient(create_app("sqlite:///" + str(tmp_path / "limit.db")))
    assert c.get("/state").status_code == 200
    assert c.get("/state").status_code == 429
    assert c.get("/health").status_code == 200
