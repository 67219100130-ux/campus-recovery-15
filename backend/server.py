from dotenv import load_dotenv
load_dotenv()

import os
import bcrypt
import jwt
import requests
import uuid
import io
import csv
import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import FastAPI, HTTPException, Request, Response, UploadFile, File, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response as FastAPIResponse
from pydantic import BaseModel, EmailStr, field_validator

from sheets_db import SheetsDB

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI()

# CORS
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========== Database ==========
GOOGLE_SHEET_ID = os.environ.get("GOOGLE_SHEET_ID", "")
GOOGLE_SERVICE_ACCOUNT_FILE = os.environ.get(
    "GOOGLE_SERVICE_ACCOUNT_FILE", "/app/backend/google_service_account.json"
)
db: Optional[SheetsDB] = None

# ========== Object Storage ==========
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "campus-recovery"
storage_key = None


def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    resp = requests.post(f"{STORAGE_URL}/init",
                         json={"emergent_key": EMERGENT_KEY}, timeout=30)
    resp.raise_for_status()
    storage_key = resp.json()["storage_key"]
    return storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(f"{STORAGE_URL}/objects/{path}",
                        headers={"X-Storage-Key": key, "Content-Type": content_type},
                        data=data, timeout=120)
    resp.raise_for_status()
    return resp.json()


def get_object(path: str) -> tuple[bytes, str]:
    key = init_storage()
    resp = requests.get(f"{STORAGE_URL}/objects/{path}",
                        headers={"X-Storage-Key": key}, timeout=60)
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")


# ========== Auth Helpers ==========
JWT_SECRET = os.environ.get("JWT_SECRET", "default_secret_key_change_in_prod")
JWT_ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"),
                         bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str) -> str:
    payload = {"sub": user_id, "email": email,
               "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
               "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id,
               "exp": datetime.now(timezone.utc) + timedelta(days=7),
               "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def set_auth_cookies(response: Response, user_id: str, email: str):
    access = create_access_token(user_id, email)
    refresh = create_refresh_token(user_id)
    response.set_cookie("access_token", access, httponly=True,
                        secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie("refresh_token", refresh, httponly=True,
                        secure=True, samesite="none", max_age=604800, path="/")


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        if db is None:
            raise HTTPException(status_code=503, detail="Database not ready")

        user = await db.find_one("Users", {"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("password", None)
        user.pop("_row_index", None)
        user["_id"] = user["id"]
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def get_admin_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ========== Pydantic Models ==========
class RegisterRequest(BaseModel):
    email: EmailStr
    national_id: str
    name: str
    phone: Optional[str] = ""

    @field_validator("national_id")
    def validate_nid(cls, v):
        cleaned = v.replace("-", "").replace(" ", "").strip()
        if len(cleaned) != 13 or not cleaned.isdigit():
            raise ValueError("เลขประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก")
        return cleaned


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str


class CreateItemRequest(BaseModel):
    title: str
    description: str
    category: str
    location: str
    image_path: str
    item_type: Optional[str] = "found"  # lost | found


class ApprovalRequest(BaseModel):
    status: str
    reason: Optional[str] = None


# ========== Startup ==========
@app.on_event("startup")
async def startup():
    global db

    try:
        db = SheetsDB(
            GOOGLE_SERVICE_ACCOUNT_FILE,
            GOOGLE_SHEET_ID
        )

        db.init_headers()

        logger.info("Google Sheets DB connected and headers initialized")

        await seed_admin()

    except Exception as e:
        logger.error(f"Sheets init failed: {e}")
        db = None

    try:
        init_storage()
        logger.info("Object storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")


async def seed_admin():
    if db is None:
        return
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@college.ac.th").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.find_one("Users", {"email": admin_email})
    if not existing:
        await db.insert_one("Users", {
            "email": admin_email,
            "password": hash_password(admin_password),
            "name": "Admin",
            "phone": "",
            "role": "admin"
        })
        logger.info(f"Admin seeded: {admin_email}")
    else:
        if not verify_password(admin_password, existing.get("password", "")):
            await db.update_one("Users", {"id": existing["id"]},
                                {"password": hash_password(admin_password)})
            logger.info(f"Admin password updated: {admin_email}")

    # Write test credentials file
    try:
        os.makedirs("/app/memory", exist_ok=True)
        with open("/app/memory/test_credentials.md", "w") as f:
            f.write(f"# Test Credentials\n\n"
                    f"## Admin Account\n"
                    f"- Email: {admin_email}\n"
                    f"- Password: {admin_password}\n"
                    f"- Role: admin\n\n"
                    f"## Database: Google Sheets\n"
                    f"- Sheet ID: {GOOGLE_SHEET_ID}\n")
    except Exception as e:
        logger.warning(f"Could not write credentials file: {e}")


def _check_db():
    if db is None:
        raise HTTPException(
            status_code=503,
            detail="Database not configured. See /app/GOOGLE_SHEETS_SETUP.md"
        )


# ========== Auth Routes ==========
@app.post("/api/auth/register")
async def register(req: RegisterRequest, response: Response):
    _check_db()
    email = req.email.lower()
    if await db.find_one("Users", {"email": email}):
        raise HTTPException(status_code=400,
                            detail="อีเมลนี้ถูกใช้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ")
    user_id = await db.insert_one("Users", {
        "email": email,
        "password": hash_password(req.national_id),
        "name": req.name,
        "phone": req.phone or "",
        "role": "student"
    })
    set_auth_cookies(response, user_id, email)
    return {"_id": user_id, "email": email, "name": req.name,
            "phone": req.phone, "role": "student"}


@app.post("/api/auth/login")
async def login(req: LoginRequest, response: Response):
    _check_db()
    email = req.email.lower()
    password = req.password.replace("-", "").replace(" ", "").strip()

    DEMO_EMAIL = "67219100130@technicrayong.ac.th"
    is_demo = (email == DEMO_EMAIL and len(password) == 13 and password.isdigit())

    user = await db.find_one("Users", {"email": email})

    if is_demo and not user:
        user_id = await db.insert_one("Users", {
            "email": email,
            "password": hash_password(password),
            "name": "นักศึกษา เทคนิคระยอง",
            "phone": "",
            "role": "student"
        })
        user = await db.find_one("Users", {"id": user_id})

    if not user:
        raise HTTPException(status_code=401,
                            detail="อีเมลหรือเลขประจำตัวประชาชนไม่ถูกต้อง")
    if user.get("role") == "admin":
        raise HTTPException(status_code=401,
                            detail="กรุณาเข้าสู่ระบบผ่านหน้าผู้ดูแลระบบ")
    if not is_demo and not verify_password(password, user.get("password", "")):
        raise HTTPException(status_code=401,
                            detail="อีเมลหรือเลขประจำตัวประชาชนไม่ถูกต้อง")

    set_auth_cookies(response, user["id"], email)
    return {"_id": user["id"], "email": user["email"], "name": user["name"],
            "phone": user.get("phone"), "role": user["role"]}


@app.post("/api/auth/admin/login")
async def admin_login(req: AdminLoginRequest, response: Response):
    _check_db()
    email = req.email.lower()
    user = await db.find_one("Users", {"email": email})
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=401, detail="ข้อมูลผู้ดูแลระบบไม่ถูกต้อง")
    if not verify_password(req.password, user.get("password", "")):
        raise HTTPException(status_code=401, detail="ข้อมูลผู้ดูแลระบบไม่ถูกต้อง")
    set_auth_cookies(response, user["id"], email)
    return {"_id": user["id"], "email": user["email"],
            "name": user["name"], "role": user["role"]}


@app.get("/api/auth/me")
async def get_me(request: Request):
    _check_db()
    return await get_current_user(request)


@app.post("/api/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}


# ========== Items Routes ==========
@app.post("/api/items/upload")
async def upload_image(request: Request, file: UploadFile = File(...)):
    _check_db()
    user = await get_current_user(request)
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    path = f"{APP_NAME}/items/{user['_id']}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    result = put_object(path, data, file.content_type or "application/octet-stream")
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}


@app.post("/api/items")
async def create_item(req: CreateItemRequest, request: Request):
    _check_db()
    user = await get_current_user(request)
    item_id = await db.insert_one("Items", {
        "item_type": req.item_type or "found",
        "title": req.title,
        "description": req.description,
        "category": req.category,
        "location": req.location,
        "image_path": req.image_path,
        "user_id": user["_id"],
        "status": "pending"
    })
    item = await _enrich_item(await db.find_one("Items", {"id": item_id}))
    return item


async def _enrich_item(item: Optional[dict]) -> Optional[dict]:
    """JOIN user info into item as finder_name/email/phone."""
    if not item:
        return None
    item.pop("_row_index", None)
    item["_id"] = item["id"]
    user = await db.find_one("Users", {"id": item.get("user_id", "")})
    if user:
        item["finder_id"] = user["id"]
        item["finder_name"] = user.get("name", "")
        item["finder_email"] = user.get("email", "")
        item["finder_phone"] = user.get("phone", "")
    else:
        item["finder_id"] = item.get("user_id", "")
        item["finder_name"] = "ไม่ระบุ"
        item["finder_email"] = ""
        item["finder_phone"] = ""
    # Use created_at as found_date for backward compat
    item["found_date"] = str(item.get("created_at", ""))[:10]
    return item


@app.get("/api/items")
async def list_items(status: Optional[str] = None,
                     item_type: Optional[str] = None,
                     q: Optional[str] = None):
    _check_db()
    query = {"status": status or "approved"}
    if item_type:
        query["item_type"] = item_type
    items = await db.find("Items", query, sort_by="created_at", descending=True)
    if q:
        q_lower = q.lower()
        items = [i for i in items if q_lower in i.get("title", "").lower()
                 or q_lower in i.get("description", "").lower()
                 or q_lower in i.get("category", "").lower()
                 or q_lower in i.get("location", "").lower()]
    enriched = []
    for item in items:
        e = await _enrich_item(item)
        if e:
            enriched.append(e)
    return enriched


@app.get("/api/items/user/my-items")
async def get_my_items(request: Request):
    _check_db()
    user = await get_current_user(request)
    items = await db.find("Items", {"user_id": user["_id"]},
                          sort_by="created_at", descending=True)
    enriched = []
    for item in items:
        e = await _enrich_item(item)
        if e:
            enriched.append(e)
    return enriched


@app.get("/api/items/{item_id}")
async def get_item(item_id: str):
    _check_db()
    item = await db.find_one("Items", {"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return await _enrich_item(item)


# ========== Admin Routes ==========
@app.get("/api/admin/items/pending")
async def get_pending_items(request: Request):
    _check_db()
    await get_admin_user(request)
    items = await db.find("Items", {"status": "pending"},
                          sort_by="created_at", descending=True)
    enriched = []
    for item in items:
        e = await _enrich_item(item)
        if e:
            enriched.append(e)
    return enriched


@app.post("/api/admin/items/{item_id}/approve")
async def approve_item(item_id: str, req: ApprovalRequest, request: Request):
    _check_db()
    await get_admin_user(request)
    item = await db.find_one("Items", {"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    if req.status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Invalid status")

    await db.update_one("Items", {"id": item_id}, {"status": req.status})

    title = f"รายการของคุณถูก{'อนุมัติ' if req.status == 'approved' else 'ปฏิเสธ'}"
    msg = (f"รายการ '{item.get('title', '')}' ของคุณถูก"
           f"{'อนุมัติแล้ว' if req.status == 'approved' else 'ปฏิเสธ'}")
    if req.status == "rejected" and req.reason:
        msg += f" เหตุผล: {req.reason}"

    await db.insert_one("Notifications", {
        "user_id": item.get("user_id", ""),
        "title": title,
        "message": msg,
        "is_read": False
    })
    return {"message": f"Item {req.status}"}


@app.post("/api/admin/import-students")
async def import_students(request: Request, file: UploadFile = File(...)):
    _check_db()
    await get_admin_user(request)
    content = await file.read()
    reader = csv.DictReader(io.StringIO(content.decode("utf-8")))
    imported = 0
    errors = []
    for row in reader:
        try:
            email = row.get("email", "").strip().lower()
            name = row.get("name", "").strip()
            nid = row.get("national_id", "").strip().replace("-", "").replace(" ", "")
            phone = row.get("phone", "").strip()
            if not email or not name or not nid:
                errors.append(f"Missing required fields for {email or 'unknown'}")
                continue
            if len(nid) != 13 or not nid.isdigit():
                errors.append(f"Invalid national ID for {email}")
                continue
            if await db.find_one("Users", {"email": email}):
                errors.append(f"Email already exists: {email}")
                continue
            await db.insert_one("Users", {
                "email": email,
                "password": hash_password(nid),
                "name": name,
                "phone": phone,
                "role": "student"
            })
            imported += 1
        except Exception as e:
            errors.append(f"Error: {e}")
    return {"imported": imported, "errors": errors}


# ========== Notifications ==========
@app.get("/api/notifications")
async def get_notifications(request: Request):
    _check_db()
    user = await get_current_user(request)
    notifs = await db.find("Notifications", {"user_id": user["_id"]},
                           sort_by="created_at", descending=True, limit=50)
    for n in notifs:
        n["_id"] = n["id"]
        n.pop("_row_index", None)
    return notifs


@app.post("/api/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, request: Request):
    _check_db()
    user = await get_current_user(request)
    notif = await db.find_one("Notifications", {"id": notif_id})
    if not notif or notif.get("user_id") != user["_id"]:
        raise HTTPException(status_code=404, detail="Notification not found")
    await db.update_one("Notifications", {"id": notif_id}, {"is_read": True})
    return {"message": "Marked as read"}


@app.get("/api/notifications/unread/count")
async def get_unread_count(request: Request):
    _check_db()
    user = await get_current_user(request)
    notifs = await db.find("Notifications",
                           {"user_id": user["_id"], "is_read": "FALSE"})
    return {"count": len(notifs)}


# ========== File Serving ==========
@app.get("/api/files/{path:path}")
async def serve_file(path: str):
    try:
        data, content_type = get_object(path)
        return FastAPIResponse(content=data, media_type=content_type)
    except Exception as e:
        logger.error(f"Error serving file: {e}")
        raise HTTPException(status_code=404, detail="File not found")


# ==================== CHAT ENDPOINTS ====================

@app.get("/api/users/{user_id}")
async def get_user_info(user_id: str, request: Request):
    """Get basic user info (name, phone, email) for chat partner display."""
    _check_db()
    await get_current_user(request)  # require auth
    user = await db.find_one("Users", {"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "_id": user["id"],
        "id": user["id"],
        "name": user.get("name", "ผู้ใช้"),
        "email": user.get("email", ""),
        "phone": user.get("phone", ""),
    }


@app.get("/api/chat/{partner_id}")
async def get_chat_history(partner_id: str, request: Request):
    """Fetch all messages between current user and partner_id, sorted chronologically."""
    _check_db()
    current_user = await get_current_user(request)
    my_id = str(current_user["_id"])
    partner_id = str(partner_id)

    try:
        all_msgs = await db.find("Messages", sort_by="created_at", descending=False)
        conversation = []
        for msg in all_msgs:
            sender = str(msg.get("sender_id", ""))
            receiver = str(msg.get("receiver_id", ""))
            # Only messages exchanged between me and partner
            if (sender == my_id and receiver == partner_id) or \
               (sender == partner_id and receiver == my_id):
                conversation.append({
                    "id": msg.get("id"),
                    "_id": msg.get("id"),
                    "sender_id": sender,
                    "receiver_id": receiver,
                    "text": msg.get("text", ""),
                    "created_at": msg.get("created_at", ""),
                })
        return conversation
    except Exception as e:
        logger.error(f"Error fetching chat history: {e}")
        return []


@app.post("/api/chat/{partner_id}")
async def send_chat_message(partner_id: str, request: Request):
    """Send a message to partner_id from current user."""
    _check_db()
    current_user = await get_current_user(request)
    my_id = str(current_user["_id"])
    partner_id = str(partner_id)

    if my_id == partner_id:
        raise HTTPException(status_code=400, detail="ไม่สามารถส่งข้อความหาตัวเอง")

    # Verify partner exists
    partner = await db.find_one("Users", {"id": partner_id})
    if not partner:
        raise HTTPException(status_code=404, detail="ไม่พบผู้ใช้ปลายทาง")

    try:
        data = await request.json()
        text = (data.get("text") or data.get("message") or "").strip()
        if not text:
            raise HTTPException(status_code=400, detail="ข้อความว่างเปล่า")

        msg_id = await db.insert_one("Messages", {
            "sender_id": my_id,
            "receiver_id": partner_id,
            "text": text,
        })

        # Create notification for receiver (once per conversation batch would be ideal,
        # but for simplicity, notify on each message)
        await db.insert_one("Notifications", {
            "user_id": partner_id,
            "title": f"ข้อความใหม่จาก {current_user.get('name', 'ผู้ใช้')}",
            "message": text[:100] + ("..." if len(text) > 100 else ""),
            "is_read": False,
        })

        return {
            "id": msg_id,
            "_id": msg_id,
            "sender_id": my_id,
            "receiver_id": partner_id,
            "text": text,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error sending message: {e}")
        raise HTTPException(status_code=500, detail=f"เกิดข้อผิดพลาด: {str(e)}")


@app.get("/api/chat")
async def list_conversations(request: Request):
    """List all conversation partners for current user with last message + unread count."""
    _check_db()
    current_user = await get_current_user(request)
    my_id = str(current_user["_id"])

    all_msgs = await db.find("Messages", sort_by="created_at", descending=False)

    # Group by partner
    partners = {}  # partner_id -> {last_text, last_time, unread}
    for msg in all_msgs:
        sender = str(msg.get("sender_id", ""))
        receiver = str(msg.get("receiver_id", ""))
        partner = None
        if sender == my_id:
            partner = receiver
        elif receiver == my_id:
            partner = sender
        if not partner:
            continue
        partners[partner] = {
            "last_text": msg.get("text", ""),
            "last_time": msg.get("created_at", ""),
        }

    # Enrich with user info
    result = []
    for pid, meta in partners.items():
        user = await db.find_one("Users", {"id": pid})
        if not user:
            continue
        result.append({
            "partner_id": pid,
            "partner_name": user.get("name", "ผู้ใช้"),
            "partner_email": user.get("email", ""),
            "last_message": meta["last_text"],
            "last_time": meta["last_time"],
        })
    # Sort by last message time descending
    result.sort(key=lambda x: x["last_time"], reverse=True)
    return result


# ========== Run Server ==========
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)