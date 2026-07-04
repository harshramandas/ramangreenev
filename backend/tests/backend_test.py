"""Backend API tests for Raman Green EV."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://raman-green-ev.preview.emergentagent.com").rstrip("/")
# Fallback: read from frontend/.env
if not BASE_URL:
    with open("/app/frontend/.env") as f:
        for line in f:
            if line.startswith("REACT_APP_BACKEND_URL="):
                BASE_URL = line.split("=", 1)[1].strip().rstrip("/")

API = f"{BASE_URL}/api"


@pytest.fixture
def client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---------- Health ----------
def test_root(client):
    r = client.get(f"{API}/")
    assert r.status_code == 200
    assert r.json() == {"message": "Raman Green EV API is running"}


# ---------- Contact POST valid ----------
def test_contact_create_minimal(client):
    payload = {"name": "TEST_John", "email": "test_john@example.com", "message": "Hello there"}
    r = client.post(f"{API}/contact", json=payload)
    assert r.status_code == 200, r.text
    d = r.json()
    for k in ("id", "name", "email", "message", "created_at"):
        assert k in d
    assert d["name"] == payload["name"]
    assert d["email"] == payload["email"]
    assert d["message"] == payload["message"]


def test_contact_create_with_phone_and_model(client):
    payload = {
        "name": "TEST_Raman",
        "email": "test_raman@example.com",
        "phone": "+91 9875319098",
        "interested_model": "RGE-01",
        "message": "Interested in test ride",
    }
    r = client.post(f"{API}/contact", json=payload)
    assert r.status_code == 200, r.text
    d = r.json()
    assert d["phone"] == "+91 9875319098"
    assert d["interested_model"] == "RGE-01"
    created_id = d["id"]

    # Verify persisted via GET list
    r2 = client.get(f"{API}/contact")
    assert r2.status_code == 200
    ids = [x["id"] for x in r2.json()]
    assert created_id in ids


# ---------- Validation 422 ----------
def test_invalid_email(client):
    r = client.post(f"{API}/contact", json={"name": "TEST_x", "email": "not-an-email", "message": "hello world"})
    assert r.status_code == 422


def test_short_name(client):
    r = client.post(f"{API}/contact", json={"name": "A", "email": "a@b.com", "message": "hello world"})
    assert r.status_code == 422


def test_short_message(client):
    r = client.post(f"{API}/contact", json={"name": "TEST_ok", "email": "a@b.com", "message": "hi"})
    assert r.status_code == 422


def test_invalid_phone(client):
    r = client.post(f"{API}/contact", json={"name": "TEST_ok", "email": "a@b.com", "message": "hello there", "phone": "abcdefg"})
    assert r.status_code == 422


# ---------- GET list sorted desc ----------
def test_list_sorted_desc(client):
    # Create two
    client.post(f"{API}/contact", json={"name": "TEST_first", "email": "f@e.com", "message": "first msg"})
    client.post(f"{API}/contact", json={"name": "TEST_second", "email": "s@e.com", "message": "second msg"})
    r = client.get(f"{API}/contact")
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 2
    times = [it["created_at"] for it in items]
    assert times == sorted(times, reverse=True)
