# 🎓 Campus Recovery — ระบบตามหาของหายสำหรับวิทยาลัย

Progressive Web App (PWA) สำหรับให้นักศึกษาแจ้งของหาย/เจอของภายในวิทยาลัย พร้อมระบบอนุมัติโดยผู้ดูแลระบบ

## ✨ ฟีเจอร์หลัก

- 🔐 **Student Login** ด้วยอีเมลวิทยาลัย + เลขบัตรประชาชน 13 หลัก
- 👨‍💼 **Admin Panel** อนุมัติ/ปฏิเสธรายการก่อนแสดงผล
- 📱 **PWA** ติดตั้งบนมือถือได้เหมือน native app
- 📊 **Google Sheets** เป็นฐานข้อมูล (ดู/แก้ไข/export ผ่าน Google Sheet ได้ตรงๆ)
- 🔍 **ค้นหา** รายการตามชื่อ/หมวดหมู่/สถานที่
- 🔔 **Notification** เมื่ออนุมัติ/ปฏิเสธรายการ
- 🖼️ **Image Upload** ใช้ Object Storage
- 🇹🇭 **UI ภาษาไทย** ปรับให้เหมาะกับผู้ใช้ไทย

## 🏗️ Tech Stack

- **Frontend:** React 19 + React Router 7 + Tailwind CSS + Shadcn UI
- **Backend:** FastAPI (Python 3.11) + JWT Auth
- **Database:** Google Sheets (via gspread)
- **File Storage:** Emergent Object Storage
- **PWA:** Service Worker + Web Manifest

## 📂 โครงสร้างโปรเจกต์

```
campus-recovery-15/
├── backend/
│   ├── server.py              # FastAPI main app
│   ├── sheets_db.py           # Google Sheets ORM
│   ├── requirements.txt       # Python dependencies
│   └── .env.example           # Environment variables template
├── frontend/
│   ├── src/
│   │   ├── pages/             # หน้า UI ต่างๆ
│   │   ├── components/        # React components
│   │   └── contexts/          # AuthContext
│   ├── public/                # PWA manifest, service worker
│   └── .env.example
├── GOOGLE_SHEETS_SETUP.md     # คู่มือตั้งค่า Google Sheets
└── README.md
```

## 🚀 การติดตั้ง (Local Development)

### 1. Clone repository
```bash
git clone https://github.com/YOUR_USERNAME/campus-recovery-15.git
cd campus-recovery-15
```

### 2. ตั้งค่า Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# แก้ไข .env ให้ครบถ้วน
```

### 3. ตั้งค่า Google Sheets
ดูวิธีการละเอียดใน [`GOOGLE_SHEETS_SETUP.md`](./GOOGLE_SHEETS_SETUP.md)
- สร้าง Google Sheet ใหม่
- สร้าง Service Account
- ดาวน์โหลด JSON credentials
- แชร์ Sheet ให้ Service Account

### 4. ตั้งค่า Frontend
```bash
cd frontend
yarn install
cp .env.example .env
# แก้ไข REACT_APP_BACKEND_URL
```

### 5. รันโปรเจกต์
```bash
# Terminal 1 - Backend
cd backend && uvicorn server:app --reload --port 8001

# Terminal 2 - Frontend
cd frontend && yarn start
```

## 🔑 บัญชีเริ่มต้น

หลังจากรันครั้งแรก ระบบจะสร้างบัญชี Admin อัตโนมัติ:
- **Email:** `admin@college.ac.th`
- **Password:** ตามที่ตั้งใน `ADMIN_PASSWORD` ใน `.env`

## 📱 การติดตั้ง PWA บนมือถือ

### Android (Chrome)
1. เปิดเว็บไซต์
2. กดเมนู 3 จุด → **"Add to Home screen"**
3. ยืนยันการติดตั้ง

### iOS (Safari)
1. เปิดเว็บไซต์
2. กดปุ่ม Share → **"Add to Home Screen"**
3. ยืนยันการติดตั้ง

## 🗂️ โครงสร้างฐานข้อมูล (Google Sheets)

### Users
| id | email | password | name | phone | role | created_at |
|----|-------|----------|------|-------|------|------------|

### Items
| id | item_type | title | description | category | location | status | user_id | image_path | created_at |
|----|-----------|-------|-------------|----------|----------|--------|---------|------------|------------|

### Notifications
| id | user_id | title | message | is_read | created_at |
|----|---------|-------|---------|---------|------------|

## 🛠️ API Endpoints

### Auth
- `POST /api/auth/register` - ลงทะเบียนนักศึกษา
- `POST /api/auth/login` - เข้าสู่ระบบนักศึกษา
- `POST /api/auth/admin/login` - เข้าสู่ระบบแอดมิน
- `GET /api/auth/me` - ข้อมูลผู้ใช้ปัจจุบัน
- `POST /api/auth/logout` - ออกจากระบบ

### Items
- `GET /api/items` - รายการที่อนุมัติแล้ว
- `POST /api/items` - เพิ่มรายการใหม่ (รอ approve)
- `GET /api/items/{id}` - รายละเอียดรายการ
- `POST /api/items/upload` - อัปโหลดรูปภาพ

### Admin
- `GET /api/admin/items/pending` - รายการรออนุมัติ
- `POST /api/admin/items/{id}/approve` - อนุมัติ/ปฏิเสธ
- `POST /api/admin/import-students` - นำเข้าข้อมูลนักศึกษาจาก CSV

### Notifications
- `GET /api/notifications` - รายการแจ้งเตือน
- `GET /api/notifications/unread/count` - จำนวนที่ยังไม่อ่าน
- `POST /api/notifications/{id}/read` - ทำเครื่องหมายว่าอ่านแล้ว

## 📜 License

MIT License - ใช้ได้อิสระสำหรับโปรเจกต์การศึกษา

## 🙏 Credits

พัฒนาด้วย [Emergent](https://emergent.sh) — AI-powered fullstack development platform
