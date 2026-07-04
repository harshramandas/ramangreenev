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


# ---------- Upload config (S3 not configured in this env) ----------
def test_upload_config_disabled(admin_client):
    r = admin_client.get(f"{API}/admin/upload/config")
    assert r.status_code == 200
    data = r.json()
    assert data["s3_enabled"] is False
    assert data["max_bytes"] == 5 * 1024 * 1024
    assert sorted(data["allowed_types"]) == ["image/jpeg", "image/png", "image/webp"]


def test_upload_config_requires_auth(client):
    r = client.get(f"{API}/admin/upload/config")
    assert r.status_code == 401


def test_upload_returns_503_when_not_configured(admin_client):
    # multipart upload; Content-Type must NOT be application/json
    s = requests.Session()
    s.headers.update({"Authorization": f"Bearer {ADMIN_PASSCODE}"})
    files = {"file": ("x.png", b"\x89PNG\r\n\x1a\n", "image/png")}
    r = s.post(f"{API}/admin/models/upload", files=files)
    assert r.status_code == 503
    detail = r.json().get("detail", "")
    assert "AWS_ACCESS_KEY_ID" in detail or "not configured" in detail.lower()


def test_upload_requires_auth():
    s = requests.Session()
    files = {"file": ("x.png", b"\x89PNG", "image/png")}
    r = s.post(f"{API}/admin/models/upload", files=files)
    assert r.status_code == 401


# ---------- specs_html sanitization ----------
def _make_model(admin_client, specs_html):
    return admin_client.post(
        f"{API}/admin/models",
        json={
            "name": f"TESTMODEL_{uuid.uuid4().hex[:6]}",
            "category": "Electric Scooter",
            "tint": "#123456",
            "accent": "#abcdef",
            "image_url": "https://example.com/img.jpg",
            "active": True,
            "specs_html": specs_html,
        },
    )


def test_specs_html_strips_script(admin_client):
    html = "<h2>Specs</h2><script>alert(1)</script><ul><li><strong>Range</strong> 100km</li></ul>"
    r = _make_model(admin_client, html)
    assert r.status_code == 200
    m = r.json()
    try:
        assert "<script" not in m["specs_html"].lower()
        assert "</script>" not in m["specs_html"].lower()
        assert "<h2>Specs</h2>" in m["specs_html"]
        assert "<strong>Range</strong>" in m["specs_html"]
        assert "<ul>" in m["specs_html"] and "<li>" in m["specs_html"]
    finally:
        admin_client.delete(f"{API}/admin/models/{m['id']}")


def test_specs_html_strips_iframe_img_style(admin_client):
    html = (
        '<blockquote>ok</blockquote>'
        '<iframe src="https://evil"></iframe>'
        '<img src=x onerror="alert(1)">'
        '<style>body{display:none}</style>'
        '<a href="https://example.com" target="_blank" rel="noopener">L</a>'
    )
    r = _make_model(admin_client, html)
    assert r.status_code == 200
    m = r.json()
    try:
        s = m["specs_html"]
        assert "<iframe" not in s
        assert "<img" not in s
        assert "<style" not in s
        assert "onerror" not in s
        assert "<blockquote>ok</blockquote>" in s
        assert 'href="https://example.com"' in s
    finally:
        admin_client.delete(f"{API}/admin/models/{m['id']}")


def test_patch_specs_html_sanitizes_and_partial_update(admin_client):
    r = _make_model(admin_client, "<p>init</p>")
    assert r.status_code == 200
    m = r.json()
    mid = m["id"]
    try:
        original_name = m["name"]
        r2 = admin_client.patch(
            f"{API}/admin/models/{mid}",
            json={"specs_html": "<h3>New</h3><script>x</script><em>ok</em>"},
        )
        assert r2.status_code == 200
        upd = r2.json()
        assert "<script>" not in upd["specs_html"]
        assert "<h3>New</h3>" in upd["specs_html"]
        assert "<em>ok</em>" in upd["specs_html"]
        # partial: name must remain unchanged
        assert upd["name"] == original_name
    finally:
        admin_client.delete(f"{API}/admin/models/{mid}")


# ---------- Public GET /api/models/{id} ----------
def test_public_get_model_active_and_404(admin_client):
    r = _make_model(admin_client, "<p>hello</p>")
    assert r.status_code == 200
    m = r.json()
    mid = m["id"]
    try:
        # active -> 200
        pub = requests.get(f"{API}/models/{mid}")
        assert pub.status_code == 200
        assert pub.json()["id"] == mid
        assert pub.json()["specs_html"] == "<p>hello</p>"

        # inactive -> 404
        admin_client.patch(f"{API}/admin/models/{mid}", json={"active": False})
        pub2 = requests.get(f"{API}/models/{mid}")
        assert pub2.status_code == 404

        # missing -> 404
        pub3 = requests.get(f"{API}/models/nonexistent-{uuid.uuid4().hex}")
        assert pub3.status_code == 404
    finally:
        admin_client.delete(f"{API}/admin/models/{mid}")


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
