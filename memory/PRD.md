# An Object Tracking Application Utilizing the Emergent Software - PRD (Product Requirements Document)

## Original Problem Statement
แอปพลิเคชันตามหาของหาย (Lost & Found PWA) สำหรับวิทยาลัย ประกอบด้วย 5 หน้าหลัก:
1. Student Login - ล็อกอินด้วยอีเมลวิทยาลัย + เลขบัตรประชาชน 13 หลัก
2. Admin Login - ล็อกอินด้วยอีเมลและรหัสผ่านส่วนตัว
3. Lost & Found Dashboard - แสดง feed ของหาย + ปุ่มเพิ่มรายการ + ปุ่ม notification
4. Item Details & Finder Info - แสดงรายละเอียดของและข้อมูลติดต่อผู้เก็บได้
5. Admin Approval - หน้าอนุมัติ/ปฏิเสธรายการสำหรับ admin

## User Choices
- ระบบลงทะเบียน: นักศึกษาสมัครเอง + Admin สามารถ Import CSV
- รูปแบบการใช้งาน: แจ้ง "เจอของ" (ผู้พบเป็นคนแจ้ง)
- สไตล์: สดใส เป็นกันเอง เหมาะกับนักศึกษา (Vibrant Play - Light Theme)
- การแจ้งเตือน: เมื่อ admin อนุมัติ/ปฏิเสธ + เมื่อมีของใหม่ตรงกัน
- อีเมล: @college.ac.th
- เป็น **Progressive Web App (PWA)** สำหรับมือถือ

## Architecture
- **Backend**: FastAPI + MongoDB + Motor (async)
- **Frontend**: React 19 + React Router 7 + Tailwind + Shadcn UI
- **Authentication**: JWT in httpOnly cookies (secure=True, samesite=none)
- **Object Storage**: Emergent Storage API (image uploads)
- **PWA**: manifest.json + service-worker.js + icons (192/512)

## User Personas
1. **Student (นักศึกษา)** - สมัครสมาชิก, login, แจ้งของที่เจอ, ดู feed, ติดต่อเจ้าของ
2. **Admin (ผู้ดูแลระบบ)** - login, อนุมัติ/ปฏิเสธรายการ, import CSV นักศึกษา

## Core Requirements (Static)
- ✓ Student registration (email + 13-digit national ID + name + phone)
- ✓ National ID validation (exactly 13 digits)
- ✓ JWT-based auth with bcrypt password hashing
- ✓ Admin seeded on startup (admin@college.ac.th / admin123)
- ✓ Item lifecycle: pending → approved/rejected
- ✓ Image upload via object storage
- ✓ Notification system for approval/rejection
- ✓ CSV import for bulk student registration
- ✓ PWA installable on mobile
- ✓ Thai language UI throughout

## What's Been Implemented (2026-02-24)
- [x] Backend API (server.py) with all routes (`/api/auth/*`, `/api/items/*`, `/api/admin/*`, `/api/notifications/*`)
- [x] Student & Admin login pages with role-based redirect
- [x] Student registration form
- [x] Dashboard with item feed (card grid) + FAB on mobile + notification bell
- [x] Item details page with finder contact info
- [x] Admin approval page with approve/reject + CSV import
- [x] Notifications page
- [x] AddItemModal with image upload
- [x] PWA: manifest.json, service-worker.js, icons (192/512)
- [x] Mobile-first responsive design
- [x] PWA install prompt component
- [x] Test credentials at /app/memory/test_credentials.md
- [x] Backend pytest suite (20/20 passing)

## Prioritized Backlog

### P1 (Important)
- [ ] Auto-match: notify owner when found item matches their lost report
- [ ] Brute-force lockout (5 fails = 15 min)
- [ ] 401 interceptor in AuthContext to clear stale user
- [ ] Pagination on items list (currently fixed 100)
- [ ] Image compression before upload (mobile data savings)

### P2 (Nice to have)
- [ ] Search & filter on dashboard (by category, date, location)
- [ ] Categories as dropdown (not free text)
- [ ] User profile page (edit phone/name)
- [ ] Mark item as "returned to owner" when claimed
- [ ] Push notifications via service worker
- [ ] Dark mode
- [ ] Email notifications via Resend/SendGrid
- [ ] Multi-language (Thai/English)

## Test Credentials
- Admin: admin@college.ac.th / admin123
- Student (test): somchai@college.ac.th / 1234567890123

## Endpoints Reference
- `POST /api/auth/register` - student registration
- `POST /api/auth/login` - student login
- `POST /api/auth/admin/login` - admin login
- `GET /api/auth/me` - get current user
- `POST /api/auth/logout` - logout
- `POST /api/items/upload` - upload image (auth)
- `POST /api/items` - create item (pending)
- `GET /api/items` - list approved items
- `GET /api/items/user/my-items` - my items
- `GET /api/items/{id}` - item details
- `GET /api/admin/items/pending` - admin: pending items
- `POST /api/admin/items/{id}/approve` - admin: approve/reject
- `POST /api/admin/import-students` - admin: CSV import
- `GET /api/notifications` - my notifications
- `GET /api/notifications/unread/count` - unread count
- `POST /api/notifications/{id}/read` - mark as read
- `GET /api/files/{path}` - serve uploaded image
