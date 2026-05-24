from dotenv import load_dotenv
load_dotenv()

import os
import bcrypt
import jwt
import requests
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional
from fastapi import FastAPI, HTTPException, Request, Response, Depends, UploadFile, File, Header, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response as FastAPIResponse
from pydantic import BaseModel, EmailStr, field_validator
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import logging
import io
import csv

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

# MongoDB
client = None
db = None

# Object Storage
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "campus-recovery"
storage_key = None

def init_storage():
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        logger.info("Object storage initialized")
        return storage_key
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
        raise

def put_object(path: str, data: bytes, content_type: str) -> dict:
    key = init_storage()
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple[bytes, str]:
    key = init_storage()
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# Auth helpers
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGORITHM = "HS256"

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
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

# Pydantic models
class RegisterRequest(BaseModel):
    email: EmailStr
    national_id: str
    name: str
    phone: Optional[str] = None
    
    @field_validator('national_id')
    def validate_national_id(cls, v):
        # Strip spaces and dashes (Thai citizens often format as X-XXXX-XXXXX-XX-X)
        cleaned = v.replace('-', '').replace(' ', '').strip()
        if len(cleaned) != 13 or not cleaned.isdigit():
            raise ValueError('เลขประจำตัวประชาชนต้องเป็นตัวเลข 13 หลัก')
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
    found_date: str
    image_path: str

class ApprovalRequest(BaseModel):
    status: str
    reason: Optional[str] = None

# Startup
@app.on_event("startup")
async def startup():
    global client, db
    client = AsyncIOMotorClient(os.environ["MONGO_URL"])
    db = client[os.environ["DB_NAME"]]
    
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.login_attempts.create_index("identifier")
    
    # Seed admin
    await seed_admin()
    
    # Init storage
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
    
    logger.info("Application started")

async def seed_admin():
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@college.ac.th")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info(f"Admin password updated: {admin_email}")
    
    # Write test credentials
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write(f"- Role: admin\n\n")
        f.write("## Auth Endpoints\n")
        f.write("-  POST /api/auth/register\n")
        f.write("-  POST /api/auth/login\n")
        f.write("-  POST /api/auth/admin/login\n")
        f.write("-  GET /api/auth/me\n")
        f.write("-  POST /api/auth/logout\n")

@app.on_event("shutdown")
async def shutdown():
    if client:
        client.close()

# Auth routes
@app.post("/api/auth/register")
async def register(req: RegisterRequest, response: Response):
    email = req.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="อีเมลนี้ถูกใช้ลงทะเบียนแล้ว กรุณาเข้าสู่ระบบ")
    
    hashed = hash_password(req.national_id)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": req.name,
        "phone": req.phone,
        "role": "student",
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=True, samesite="none", max_age=900, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=True, samesite="none", max_age=604800, path="/"
    )
    
    return {
        "_id": user_id,
        "email": email,
        "name": req.name,
        "phone": req.phone,
        "role": "student"
    }

@app.post("/api/auth/login")
async def login(req: LoginRequest, response: Response, request: Request):
    email = req.email.lower()
    # Strip dashes/spaces from password (Thai national IDs often have dashes)
    password = req.password.replace('-', '').replace(' ', '').strip()
    
    # MOCK DEMO ACCOUNT: 67219100130@technicrayong.ac.th accepts any 13-digit password
    DEMO_EMAIL = "67219100130@technicrayong.ac.th"
    is_demo_login = (
        email == DEMO_EMAIL 
        and len(password) == 13 
        and password.isdigit()
    )
    
    user = await db.users.find_one({"email": email})
    
    # Auto-create demo account if not exists
    if is_demo_login and not user:
        hashed = hash_password(password)
        new_doc = {
            "email": email,
            "password_hash": hashed,
            "name": "นักศึกษา เทคนิคระยอง",
            "phone": "",
            "role": "student",
            "created_at": datetime.now(timezone.utc),
            "is_demo": True
        }
        result = await db.users.insert_one(new_doc)
        user = await db.users.find_one({"_id": result.inserted_id})
    
    if not user:
        raise HTTPException(status_code=401, detail="อีเมลหรือเลขประจำตัวประชาชนไม่ถูกต้อง")
    
    if user.get("role") == "admin":
        raise HTTPException(status_code=401, detail="กรุณาเข้าสู่ระบบผ่านหน้าผู้ดูแลระบบ")
    
    # Bypass password verification for demo account
    if not is_demo_login:
        if not verify_password(password, user["password_hash"]):
            raise HTTPException(status_code=401, detail="อีเมลหรือเลขประจำตัวประชาชนไม่ถูกต้อง")
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=True, samesite="none", max_age=900, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=True, samesite="none", max_age=604800, path="/"
    )
    
    return {
        "_id": user_id,
        "email": user["email"],
        "name": user["name"],
        "phone": user.get("phone"),
        "role": user["role"]
    }

@app.post("/api/auth/admin/login")
async def admin_login(req: AdminLoginRequest, response: Response):
    email = req.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or user.get("role") != "admin":
        raise HTTPException(status_code=401, detail="ข้อมูลผู้ดูแลระบบไม่ถูกต้อง")
    
    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="ข้อมูลผู้ดูแลระบบไม่ถูกต้อง")
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(
        key="access_token", value=access_token, httponly=True,
        secure=True, samesite="none", max_age=900, path="/"
    )
    response.set_cookie(
        key="refresh_token", value=refresh_token, httponly=True,
        secure=True, samesite="none", max_age=604800, path="/"
    )
    
    return {
        "_id": user_id,
        "email": user["email"],
        "name": user["name"],
        "role": user["role"]
    }

@app.get("/api/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@app.post("/api/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out"}

# Items routes
@app.post("/api/items/upload")
async def upload_image(request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    user_id = user["_id"]
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "bin"
    path = f"{APP_NAME}/items/{user_id}/{uuid.uuid4()}.{ext}"
    data = await file.read()
    
    result = put_object(path, data, file.content_type or "application/octet-stream")
    
    await db.files.insert_one({
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": file.content_type,
        "size": result["size"],
        "user_id": user_id,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc)
    })
    
    return {"path": result["path"], "url": f"/api/files/{result['path']}"}

@app.post("/api/items")
async def create_item(req: CreateItemRequest, request: Request):
    user = await get_current_user(request)
    item = {
        "title": req.title,
        "description": req.description,
        "category": req.category,
        "location": req.location,
        "found_date": req.found_date,
        "image_path": req.image_path,
        "finder_id": user["_id"],
        "finder_name": user["name"],
        "finder_email": user["email"],
        "finder_phone": user.get("phone"),
        "status": "pending",
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.items.insert_one(item)
    item["_id"] = str(result.inserted_id)
    return item

@app.get("/api/items")
async def list_items(status: Optional[str] = None):
    query = {}
    if status:
        query["status"] = status
    else:
        query["status"] = "approved"
    
    items = await db.items.find(query, {"_id": 1, "title": 1, "description": 1, "category": 1, "location": 1, "found_date": 1, "image_path": 1, "finder_name": 1, "created_at": 1}).sort("created_at", -1).to_list(100)
    for item in items:
        item["_id"] = str(item["_id"])
    return items

@app.get("/api/items/user/my-items")
async def get_my_items(request: Request):
    user = await get_current_user(request)
    items = await db.items.find({"finder_id": user["_id"]}, {"_id": 1, "title": 1, "status": 1, "created_at": 1, "image_path": 1}).sort("created_at", -1).to_list(100)
    for item in items:
        item["_id"] = str(item["_id"])
    return items

@app.get("/api/items/{item_id}")
async def get_item(item_id: str):
    try:
        item = await db.items.find_one({"_id": ObjectId(item_id)})
    except:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    item["_id"] = str(item["_id"])
    return item

# Admin routes
@app.get("/api/admin/items/pending")
async def get_pending_items(request: Request):
    await get_admin_user(request)
    items = await db.items.find({"status": "pending"}).sort("created_at", -1).to_list(100)
    for item in items:
        item["_id"] = str(item["_id"])
    return items

@app.post("/api/admin/items/{item_id}/approve")
async def approve_item(item_id: str, req: ApprovalRequest, request: Request):
    admin = await get_admin_user(request)
    
    try:
        item = await db.items.find_one({"_id": ObjectId(item_id)})
    except:
        raise HTTPException(status_code=404, detail="Item not found")
    
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    
    new_status = req.status
    if new_status not in ["approved", "rejected"]:
        raise HTTPException(status_code=400, detail="Invalid status")
    
    await db.items.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": {
            "status": new_status,
            "reviewed_by": admin["_id"],
            "reviewed_at": datetime.now(timezone.utc),
            "rejection_reason": req.reason if new_status == "rejected" else None
        }}
    )
    
    # Create notification
    notification = {
        "user_id": item["finder_id"],
        "type": "approval" if new_status == "approved" else "rejection",
        "title": f"รายการของคุณถูก{('อนุมัติ' if new_status == 'approved' else 'ปฏิเสธ')}",
        "message": f"รายการ '{item['title']}' ของคุณถูก{('อนุมัติแล้ว' if new_status == 'approved' else 'ปฏิเสธ')}",
        "item_id": str(item["_id"]),
        "is_read": False,
        "created_at": datetime.now(timezone.utc)
    }
    if new_status == "rejected" and req.reason:
        notification["message"] += f" เหตุผล: {req.reason}"
    
    await db.notifications.insert_one(notification)
    
    return {"message": f"Item {new_status}"}

@app.post("/api/admin/import-students")
async def import_students(request: Request, file: UploadFile = File(...)):
    await get_admin_user(request)
    
    content = await file.read()
    text = content.decode("utf-8")
    reader = csv.DictReader(io.StringIO(text))
    
    imported = 0
    errors = []
    
    for row in reader:
        try:
            email = row.get("email", "").strip().lower()
            name = row.get("name", "").strip()
            national_id = row.get("national_id", "").strip()
            phone = row.get("phone", "").strip()
            
            if not email or not name or not national_id:
                errors.append(f"Missing required fields for {email or 'unknown'}")
                continue
            
            if len(national_id) != 13 or not national_id.isdigit():
                errors.append(f"Invalid national ID for {email}")
                continue
            
            existing = await db.users.find_one({"email": email})
            if existing:
                errors.append(f"Email already exists: {email}")
                continue
            
            hashed = hash_password(national_id)
            await db.users.insert_one({
                "email": email,
                "password_hash": hashed,
                "name": name,
                "phone": phone if phone else None,
                "role": "student",
                "created_at": datetime.now(timezone.utc)
            })
            imported += 1
        except Exception as e:
            errors.append(f"Error importing {row.get('email', 'unknown')}: {str(e)}")
    
    return {
        "imported": imported,
        "errors": errors
    }

# Notifications
@app.get("/api/notifications")
async def get_notifications(request: Request):
    user = await get_current_user(request)
    notifications = await db.notifications.find({"user_id": user["_id"]}).sort("created_at", -1).limit(50).to_list(50)
    for notif in notifications:
        notif["_id"] = str(notif["_id"])
    return notifications

@app.post("/api/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: str, request: Request):
    user = await get_current_user(request)
    try:
        await db.notifications.update_one(
            {"_id": ObjectId(notif_id), "user_id": user["_id"]},
            {"$set": {"is_read": True}}
        )
    except:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Marked as read"}

@app.get("/api/notifications/unread/count")
async def get_unread_count(request: Request):
    user = await get_current_user(request)
    count = await db.notifications.count_documents({"user_id": user["_id"], "is_read": False})
    return {"count": count}

# File serving
@app.get("/api/files/{path:path}")
async def serve_file(path: str, authorization: Optional[str] = Header(None), auth: Optional[str] = Query(None)):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        data, content_type = get_object(path)
        return FastAPIResponse(content=data, media_type=record.get("content_type", content_type))
    except Exception as e:
        logger.error(f"Error serving file: {e}")
        raise HTTPException(status_code=500, detail="Error retrieving file")

@app.get("/api/health")
async def health():
    return {"status": "ok"}