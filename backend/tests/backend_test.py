"""Backend API tests for Lost & Found app"""
import os
import io
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://campus-recovery-15.preview.emergentagent.com").rstrip("/")

ADMIN_EMAIL = "admin@college.ac.th"
ADMIN_PASSWORD = "admin123"

# Unique student per run
SUFFIX = uuid.uuid4().hex[:8]
STUDENT_EMAIL = f"test_{SUFFIX}@college.ac.th"
STUDENT_NID = "1234567890123"
STUDENT_NAME = "TEST Student"
STUDENT_PHONE = "0812345678"


@pytest.fixture(scope="module")
def student_session():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/register", json={
        "email": STUDENT_EMAIL, "national_id": STUDENT_NID,
        "name": STUDENT_NAME, "phone": STUDENT_PHONE
    })
    assert r.status_code == 200, r.text
    return s


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    r = s.post(f"{BASE_URL}/api/auth/admin/login", json={
        "email": ADMIN_EMAIL, "password": ADMIN_PASSWORD
    })
    assert r.status_code == 200, r.text
    return s


# Health
def test_health():
    r = requests.get(f"{BASE_URL}/api/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


# Auth - registration & duplicate
class TestAuth:
    def test_register_invalid_nid(self):
        r = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": f"bad_{SUFFIX}@college.ac.th", "national_id": "123",
            "name": "Bad", "phone": "0800000000"
        })
        assert r.status_code == 422

    def test_register_duplicate(self, student_session):
        r = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": STUDENT_EMAIL, "national_id": STUDENT_NID,
            "name": STUDENT_NAME, "phone": STUDENT_PHONE
        })
        assert r.status_code == 400

    def test_student_login(self):
        s = requests.Session()
        r = s.post(f"{BASE_URL}/api/auth/login", json={
            "email": STUDENT_EMAIL, "password": STUDENT_NID
        })
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == STUDENT_EMAIL
        assert data["role"] == "student"
        # httpOnly cookie
        assert "access_token" in s.cookies.get_dict()

    def test_student_login_wrong_password(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": STUDENT_EMAIL, "password": "0000000000000"
        })
        assert r.status_code == 401

    def test_admin_login_via_student_route_rejected(self):
        r = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": ADMIN_EMAIL, "password": ADMIN_PASSWORD
        })
        assert r.status_code == 401

    def test_admin_login(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200
        assert r.json()["role"] == "admin"

    def test_me_unauthenticated(self):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_logout(self, student_session):
        # Don't use the shared session here; create new
        s = requests.Session()
        s.post(f"{BASE_URL}/api/auth/login", json={
            "email": STUDENT_EMAIL, "password": STUDENT_NID
        })
        r = s.post(f"{BASE_URL}/api/auth/logout")
        assert r.status_code == 200
        # access_token cleared
        r2 = s.get(f"{BASE_URL}/api/auth/me")
        assert r2.status_code == 401


# Items flow
class TestItems:
    item_id = None

    def test_upload_image(self, student_session):
        img = b"\x89PNG\r\n\x1a\n" + b"\x00" * 50  # minimal PNG-ish bytes
        files = {"file": ("test.png", io.BytesIO(img), "image/png")}
        r = student_session.post(f"{BASE_URL}/api/items/upload", files=files)
        assert r.status_code == 200, r.text
        data = r.json()
        assert "path" in data
        TestItems.image_path = data["path"]

    def test_create_item(self, student_session):
        r = student_session.post(f"{BASE_URL}/api/items", json={
            "title": "TEST Wallet", "description": "Found near library",
            "category": "wallet", "location": "Library",
            "found_date": "2026-01-15", "image_path": getattr(TestItems, "image_path", "x")
        })
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "pending"
        assert data["finder_email"] == STUDENT_EMAIL
        TestItems.item_id = data["_id"]

    def test_list_approved_excludes_pending(self):
        r = requests.get(f"{BASE_URL}/api/items")
        assert r.status_code == 200
        ids = [i["_id"] for i in r.json()]
        assert TestItems.item_id not in ids

    def test_get_item_by_id(self):
        r = requests.get(f"{BASE_URL}/api/items/{TestItems.item_id}")
        assert r.status_code == 200
        assert r.json()["_id"] == TestItems.item_id

    def test_my_items(self, student_session):
        r = student_session.get(f"{BASE_URL}/api/items/user/my-items")
        assert r.status_code == 200
        assert any(i["_id"] == TestItems.item_id for i in r.json())


# Admin approval + notifications
class TestAdminApproval:
    def test_pending_list_requires_admin(self, student_session):
        r = student_session.get(f"{BASE_URL}/api/admin/items/pending")
        assert r.status_code == 403

    def test_pending_list(self, admin_session):
        r = admin_session.get(f"{BASE_URL}/api/admin/items/pending")
        assert r.status_code == 200
        ids = [i["_id"] for i in r.json()]
        assert TestItems.item_id in ids

    def test_approve_item(self, admin_session):
        r = admin_session.post(
            f"{BASE_URL}/api/admin/items/{TestItems.item_id}/approve",
            json={"status": "approved"}
        )
        assert r.status_code == 200

        # Verify it now appears in approved list
        r2 = requests.get(f"{BASE_URL}/api/items")
        ids = [i["_id"] for i in r2.json()]
        assert TestItems.item_id in ids

    def test_notification_created(self, student_session):
        r = student_session.get(f"{BASE_URL}/api/notifications")
        assert r.status_code == 200
        notifs = r.json()
        assert any(n.get("item_id") == TestItems.item_id and n["type"] == "approval" for n in notifs)

    def test_unread_count(self, student_session):
        r = student_session.get(f"{BASE_URL}/api/notifications/unread/count")
        assert r.status_code == 200
        assert r.json()["count"] >= 1


# CSV import
class TestCSVImport:
    def test_import_students(self, admin_session):
        nid1 = "1111111111111"
        nid2 = "2222222222222"
        em1 = f"csv1_{SUFFIX}@college.ac.th"
        em2 = f"csv2_{SUFFIX}@college.ac.th"
        csv_content = f"email,name,national_id,phone\n{em1},CSV One,{nid1},0811111111\n{em2},CSV Two,{nid2},0822222222\n"
        files = {"file": ("students.csv", io.BytesIO(csv_content.encode()), "text/csv")}
        r = admin_session.post(f"{BASE_URL}/api/admin/import-students", files=files)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["imported"] == 2

        # Verify imported student can login
        login = requests.post(f"{BASE_URL}/api/auth/login", json={
            "email": em1, "password": nid1
        })
        assert login.status_code == 200
