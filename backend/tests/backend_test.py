"""Backend API tests for Raman Green EV (iteration 2)."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL") or ""
if not BASE_URL:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip()
                break
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_PASSCODE = "ramangreen2026"
AUTH = {"Authorization": f"Bearer {ADMIN_PASSCODE}"}


@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture
def admin_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json", **AUTH})
    return s


# ---------- Health ----------
def test_root(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    assert r.json() == {"message": "Raman Green EV API is running"}


# ---------- Public /api/models ----------
def test_public_models_list(client):
    r = client.get(f"{API}/models")
    assert r.status_code == 200
    items = r.json()
    assert isinstance(items, list) and len(items) >= 1
    positions = [it["position"] for it in items]
    assert positions == sorted(positions)
    for k in ("id", "name", "category", "tint", "accent", "image_url", "position", "active"):
        assert k in items[0]
    assert all(it["active"] for it in items)


# ---------- Admin auth ----------
def test_admin_requires_auth(client):
    for path in ["/admin/inquiries", "/admin/models"]:
        r = client.get(f"{API}{path}")
        assert r.status_code == 401


def test_admin_bad_token(client):
    r = client.get(f"{API}/admin/inquiries", headers={"Authorization": "Bearer wrong"})
    assert r.status_code == 401


# ---------- Admin inquiries list + counts ----------
def test_admin_inquiries_shape(admin_client):
    r = admin_client.get(f"{API}/admin/inquiries", params={"page": 1, "page_size": 5})
    assert r.status_code == 200
    data = r.json()
    for k in ("items", "total", "page", "page_size", "total_pages", "counts"):
        assert k in data
    for k in ("all", "new", "contacted", "converted"):
        assert k in data["counts"]
    assert data["counts"]["all"] == (
        data["counts"]["new"] + data["counts"]["contacted"] + data["counts"]["converted"]
    )


def _create_inquiry(session):
    return session.post(
        f"{API}/contact",
        json={
            "name": f"TEST_{uuid.uuid4().hex[:6]}",
            "email": f"t{uuid.uuid4().hex[:6]}@example.com",
            "message": "This is a test inquiry",
        },
    )


@pytest.fixture
def sample_inquiry():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = _create_inquiry(s)
    if r.status_code == 429:
        pytest.skip("rate-limited: cannot create fixture inquiry")
    assert r.status_code == 200, r.text
    return r.json()


def test_patch_inquiry_status(admin_client, sample_inquiry):
    iid = sample_inquiry["id"]
    r = admin_client.patch(f"{API}/admin/inquiries/{iid}", json={"status": "contacted"})
    assert r.status_code == 200
    assert r.json()["status"] == "contacted"
    r2 = admin_client.get(f"{API}/admin/inquiries", params={"q": sample_inquiry["email"]})
    match = [i for i in r2.json()["items"] if i["id"] == iid]
    assert match and match[0]["status"] == "contacted"


def test_patch_invalid_status(admin_client, sample_inquiry):
    r = admin_client.patch(
        f"{API}/admin/inquiries/{sample_inquiry['id']}", json={"status": "foobar"}
    )
    assert r.status_code == 422


def test_delete_inquiry(admin_client, sample_inquiry):
    iid = sample_inquiry["id"]
    r = admin_client.delete(f"{API}/admin/inquiries/{iid}")
    assert r.status_code == 200 and r.json() == {"deleted": 1}
    r2 = admin_client.delete(f"{API}/admin/inquiries/{iid}")
    assert r2.status_code == 404


def test_bulk_delete(admin_client):
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    ids = []
    for _ in range(3):
        r = _create_inquiry(s)
        if r.status_code == 429:
            pytest.skip("rate-limited")
        assert r.status_code == 200
        ids.append(r.json()["id"])
    r = admin_client.post(f"{API}/admin/inquiries/bulk-delete", json={"ids": ids})
    assert r.status_code == 200
    assert r.json()["deleted"] == 3


def test_export_csv(admin_client):
    r = admin_client.get(f"{API}/admin/inquiries/export.csv", params={"status": "new"})
    assert r.status_code == 200
    assert "text/csv" in r.headers.get("content-type", "")
    assert "attachment" in r.headers.get("content-disposition", "")
    header = r.text.splitlines()[0]
    assert "Status" in header and "Name" in header and "Email" in header


def test_inquiry_filter_by_status(admin_client):
    r = admin_client.get(f"{API}/admin/inquiries", params={"status": "new", "page_size": 5})
    assert r.status_code == 200
    for it in r.json()["items"]:
        assert it["status"] == "new"


# ---------- Models CRUD ----------
def test_models_crud_and_reorder(admin_client):
    payload = {
        "name": f"TESTMODEL_{uuid.uuid4().hex[:6]}",
        "category": "Electric Scooter",
        "tint": "#123456",
        "accent": "#abcdef",
        "image_url": "https://example.com/img.jpg",
        "active": True,
    }
    r = admin_client.post(f"{API}/admin/models", json=payload)
    assert r.status_code == 200, r.text
    m = r.json()
    mid = m["id"]
    assert m["name"] == payload["name"]
    assert m["position"] >= 1

    r2 = admin_client.patch(f"{API}/admin/models/{mid}", json={"name": "Renamed"})
    assert r2.status_code == 200 and r2.json()["name"] == "Renamed"

    r_bad = admin_client.patch(f"{API}/admin/models/{mid}", json={"tint": "not-hex"})
    assert r_bad.status_code == 422

    all_models = admin_client.get(f"{API}/admin/models").json()
    ids = [x["id"] for x in all_models]
    ids.remove(mid)
    new_order = [mid] + ids
    r3 = admin_client.post(f"{API}/admin/models/reorder", json={"ids": new_order})
    assert r3.status_code == 200

    pub = admin_client.get(f"{API}/models").json()
    assert pub[0]["id"] == mid

    r4 = admin_client.delete(f"{API}/admin/models/{mid}")
    assert r4.status_code == 200 and r4.json() == {"deleted": 1}
    r5 = admin_client.delete(f"{API}/admin/models/{mid}")
    assert r5.status_code == 404


def test_models_create_invalid_hex(admin_client):
    r = admin_client.post(
        f"{API}/admin/models",
        json={
            "name": "Bad",
            "category": "X",
            "tint": "notacolor",
            "accent": "#fff",
            "image_url": "https://example.com/x.jpg",
        },
    )
    assert r.status_code == 422


# ---------- Rate limiting (last; may deplete quota) ----------
def test_rate_limit_contact():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    statuses = []
    for i in range(7):
        r = s.post(
            f"{API}/contact",
            json={
                "name": f"RateTest_{uuid.uuid4().hex[:6]}",
                "email": f"rt{i}_{uuid.uuid4().hex[:4]}@example.com",
                "message": "Rate limit test message",
            },
        )
        statuses.append(r.status_code)
    assert 429 in statuses, f"no rate-limit, got: {statuses}"
