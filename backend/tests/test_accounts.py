from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from app import create_app
from app.core.models import profiles, people


@pytest.fixture
def accounts(tmp_path, monkeypatch):
    for key, value in dict(
        SUPABASE_URL="https://synthetic.invalid",
        SUPABASE_ANON_KEY="anon",
        SUPABASE_SERVICE_ROLE_KEY="server",
        PORTAL_ORIGIN="https://portal.invalid",
        CORS_ORIGINS="https://portal.invalid",
    ).items():
        monkeypatch.setenv(key, value)
    app = create_app("sqlite:///" + str(tmp_path / "accounts.db"))
    admin, creator, target = [str(uuid4()) for _ in range(3)]
    with app.state.engine.begin() as conn:
        conn.execute(
            profiles.insert().values(id=admin, name="Admin", role="head_pastor")
        )
        conn.execute(
            profiles.insert().values(
                id=creator,
                name="Creator",
                role="usher_entry",
                permissions=["user.create"],
            )
        )
    monkeypatch.setattr(
        httpx,
        "get",
        lambda url, headers, **kw: httpx.Response(
            200, json={"id": headers["Authorization"].split()[1]}
        ),
    )
    calls = []

    def request(method, url, **kw):
        calls.append((url, kw))
        return httpx.Response(200, json={"id": target, "email": "test@example.org"})

    monkeypatch.setattr(httpx, "request", request)
    client = TestClient(app)
    client.headers["Authorization"] = "Bearer " + creator
    return client, admin, creator, target, calls


payload = {"name": "New user", "email": "test@example.org"}


def test_invitation(accounts):
    client, admin, creator, target, calls = accounts
    assert client.get("/users").status_code == 403
    assert (
        client.post("/users", json={**payload, "role": "full_access"}).status_code
        == 403
    )
    assert not calls
    assert client.post("/users", json=payload).status_code == 201
    assert len(calls) == 1
    url, options = calls[0]
    assert url.endswith("/invite") and options["json"] == {"email": payload["email"]}
    assert options["params"]["redirect_to"] == "https://portal.invalid/?setup=password"
    assert options["headers"]["apikey"] == "server"
    client.headers["Authorization"] = "Bearer " + target
    assert client.get("/state").status_code == 428
    assert client.put("/me/password", json={"password": "short"}).status_code == 422
    assert (
        client.put("/me/password", json={"password": "temporary-test-only"}).status_code
        == 200
    )
    assert calls[-1][1]["headers"] == {
        "apikey": "anon",
        "Authorization": "Bearer " + target,
    }
    assert client.get("/state").json()["actor"]["role"] == "public_member"
    assert client.post("/users", json=payload).status_code == 403
    client.headers["Authorization"] = "Bearer " + admin
    assert client.post("/users/" + target + "/reset").status_code == 200
    assert calls[-1][0].endswith("/recover")
    assert client.patch("/users/" + target, json={"active": False}).status_code == 200
    assert len(client.get("/audit").json()["items"]) == 4
    client.headers["Authorization"] = "Bearer " + target
    assert client.get("/state").status_code == 403


def test_permissions(accounts):
    client, admin, creator, target, calls = accounts
    assert (
        client.patch(
            "/users/" + creator, json={"permissions": ["user.read"]}
        ).status_code
        == 403
    )
    client.headers["Authorization"] = "Bearer " + admin
    assert (
        client.patch(
            "/users/" + creator, json={"permissions": ["user.read", "user.assign_role"]}
        ).status_code
        == 200
    )
    assert client.post("/users", json=payload).status_code == 201
    client.headers["Authorization"] = "Bearer " + creator
    assert client.get("/users").status_code == 200
    assert client.post("/users", json=payload).status_code == 403
    for uid, role in [
        (admin, "usher_entry"),
        (creator, "usher_entry"),
        (target, "full_access"),
        (target, "head_pastor"),
    ]:
        assert client.patch("/users/" + uid, json={"role": role}).status_code == 403
    assert (
        client.patch("/users/" + target, json={"role": "usher_entry"}).status_code
        == 200
    )


def test_provider_failure(accounts, monkeypatch):
    client, admin, creator, target, calls = accounts
    monkeypatch.setattr(httpx, "request", lambda *a, **kw: httpx.Response(429))
    assert client.post("/users", json=payload).status_code == 429
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY")
    assert client.post("/users", json=payload).status_code == 503
    with client.app.state.engine.connect() as conn:
        assert not conn.execute(select(profiles).where(profiles.c.id == target)).first()

        assert not conn.execute(select(people)).first()


def test_create_worker(accounts):
    client, admin, creator, target, calls = accounts
    client.headers["Authorization"] = "Bearer " + admin
    body = {
        **payload,
        "role": "full_access",
        "details": {"location": "Warsaw", "units": ["Choir"]},
    }
    assert client.post("/users", json={**body, "email": ""}).status_code == 422
    assert (
        client.post("/users", json={**body, "role": "head_pastor"}).status_code == 403
    )
    result = client.post("/users", json=body)
    assert result.status_code == 201
    assert client.post("/users", json=body).status_code == 409
    assert len(calls) == 1
    snapshot = client.get("/state").json()
    (worker,) = snapshot["data"]["people"]
    assert worker["id"] == result.json()["workerId"]
    assert worker["category"] == "Worker" and worker["email"] == payload["email"]
    assert worker["profileId"] == target and worker["units"] == ["Choir"]
    account = next(u for u in client.get("/users").json() if u["id"] == target)
    assert account["pending"] and account["role"] == "full_access"
    for value in (
        [],
        [dict(worker, email="other@example.org")],
        [dict(worker, profileId=creator)],
    ):
        assert (
            client.put(
                "/modules/people", json={"version": snapshot["version"], "value": value}
            ).status_code
            == 422
        )
    assert client.patch("/users/" + target, json={"name": "Updated"}).status_code == 200
    assert client.get("/state").json()["data"]["people"][0]["fullName"] == "Updated"
    assert not client.get(
        "/state", headers={"Authorization": "Bearer " + creator}
    ).json()["data"]["people"]


def test_promote_member(accounts):
    client, admin, creator, target, calls = accounts
    client.headers["Authorization"] = "Bearer " + admin
    person = dict(
        id="existing", fullName=payload["name"], category="Member", units=["Choir"]
    )

    def save(p):
        return client.put(
            "/modules/people",
            json={"version": client.get("/state").json()["version"], "value": [p]},
        )

    assert save(dict(person, category="Worker")).status_code == 422
    assert save(person).status_code == 200
    assert save(dict(person, category="Worker")).status_code == 422
    assert (
        client.post("/users", json={**payload, "personId": "existing"}).status_code
        == 201
    )
    (worker,) = client.get("/state").json()["data"]["people"]
    assert (
        worker["category"] == "Worker"
        and worker["id"] == "existing"
        and worker["profileId"] == target
    )


def test_link_legacy(accounts):
    from test_portal import seed_directory

    client, admin, creator, target, calls = accounts
    client.headers["Authorization"] = "Bearer " + admin
    seed_directory(
        client, [dict(id="w", fullName=payload["name"], category="Worker", units=[])]
    )
    with client.app.state.engine.begin() as conn:
        conn.execute(
            profiles.insert().values(
                id=target, name=payload["name"], role="usher_entry"
            )
        )
    args = {**payload, "personId": "w", "existingLogin": target}
    assert (
        client.post("/users", json={**args, "email": "other@example.org"}).status_code
        == 422
    )
    assert client.post("/users", json=args).status_code == 201
    assert all("/admin/users/" in path for path, _ in calls)
    assert client.get("/state").json()["data"]["people"][0]["profileId"] == target


def test_invalid_worker_location_before_email(accounts):
    client, admin, creator, target, calls = accounts
    result = client.post("/users", json={**payload, "details":{"location":"Unknown"}})
    assert result.status_code == 422
    assert not calls
