# 📊 คู่มือตั้งค่า Google Sheets เป็นฐานข้อมูล

## 🗂️ โครงสร้างฐานข้อมูล (4 ชีต)

ระบบ An Object Tracking Application Utilizing the Emergent Software ใช้ Google Sheets เป็นฐานข้อมูล โดยมี **4 ชีต** ดังนี้:

### 📋 1. ชีต `Users` - ข้อมูลผู้ใช้
| คอลัมน์ | ความหมาย | ตัวอย่าง |
|---------|----------|---------|
| `id` | UUID ของผู้ใช้ | `a1b2c3d4-...` |
| `email` | อีเมลวิทยาลัย | `67219100130@technicrayong.ac.th` |
| `password_hash` | รหัสผ่านเข้ารหัส bcrypt | `$2b$12$...` |
| `name` | ชื่อ-นามสกุล | `สมชาย ใจดี` |
| `phone` | เบอร์โทร | `0812345678` |
| `role` | สิทธิ์ (student/admin) | `student` |
| `created_at` | วันที่สร้างบัญชี | `2026-02-24T10:30:00Z` |

### 📦 2. ชีต `Items` - รายการของหาย/เจอ
| คอลัมน์ | ความหมาย | ตัวอย่าง |
|---------|----------|---------|
| `id` | UUID ของรายการ | `f1e2d3c4-...` |
| `item_type` | ประเภท (lost/found) | `found` |
| `title` | ชื่อของ | `กระเป๋าสตางค์สีน้ำตาล` |
| `description` | รายละเอียด | `มีบัตรนักศึกษาด้านใน` |
| `category` | หมวดหมู่ | `กระเป๋า` |
| `location` | สถานที่ | `ห้องสมุด ชั้น 2` |
| `found_date` | วันที่เจอ | `2026-02-23` |
| `image_path` | path รูปภาพ | `/api/files/campus-recovery/...` |
| `finder_id` | id ผู้แจ้ง | `a1b2c3d4-...` |
| `finder_name` | ชื่อผู้แจ้ง | `สมชาย ใจดี` |
| `finder_email` | อีเมลผู้แจ้ง | `somchai@...` |
| `finder_phone` | เบอร์ผู้แจ้ง | `0812345678` |
| `status` | สถานะ (pending/approved/rejected) | `pending` |
| `rejection_reason` | เหตุผลปฏิเสธ (ถ้ามี) | |
| `reviewed_by` | admin id ที่ตรวจ | `admin-id` |
| `reviewed_at` | วันที่ตรวจ | `2026-02-24T11:00:00Z` |
| `created_at` | วันที่สร้าง | `2026-02-23T15:30:00Z` |

### 🔔 3. ชีต `Notifications` - การแจ้งเตือน
| คอลัมน์ | ความหมาย |
|---------|----------|
| `id` | UUID |
| `user_id` | id ผู้รับการแจ้งเตือน |
| `type` | ประเภท (approval/rejection/match) |
| `title` | หัวข้อ |
| `message` | ข้อความ |
| `item_id` | id รายการที่เกี่ยวข้อง |
| `is_read` | อ่านแล้วหรือยัง (true/false) |
| `created_at` | วันที่สร้าง |

### 🖼️ 4. ชีต `Files` - ข้อมูลไฟล์รูปภาพ
| คอลัมน์ | ความหมาย |
|---------|----------|
| `id` | UUID |
| `storage_path` | path ใน object storage |
| `original_filename` | ชื่อไฟล์เดิม |
| `content_type` | ประเภทไฟล์ (image/png) |
| `size` | ขนาดไฟล์ (bytes) |
| `user_id` | id ผู้อัปโหลด |
| `is_deleted` | ถูกลบหรือยัง (true/false) |
| `created_at` | วันที่อัปโหลด |

---

## 🚀 ขั้นตอนการตั้งค่า (ทำตามลำดับ)

### ✅ Step 1: สร้าง Google Sheet ใหม่

1. ไปที่ **[https://sheets.google.com](https://sheets.google.com)**
2. คลิก **"+ Blank"** เพื่อสร้าง spreadsheet ใหม่
3. เปลี่ยนชื่อเป็น **`An Object Tracking Application Utilizing the Emergent Software Database`**
4. **คัดลอก Spreadsheet ID** จาก URL:
   ```
   https://docs.google.com/spreadsheets/d/【SPREADSHEET_ID】/edit
                                            ↑↑↑ ตรงนี้ ↑↑↑
   ```
5. สร้าง 4 ชีต โดยคลิก **"+"** ที่มุมล่างซ้าย และเปลี่ยนชื่อเป็น:
   - `Users`
   - `Items`
   - `Notifications`
   - `Files`

   > ⚠️ **สำคัญ:** ต้องสะกดให้ตรงเป๊ะ (case-sensitive)

6. **ลบชีตเริ่มต้น `Sheet1`** ถ้ามี

> 💡 **ไม่ต้องใส่ header columns** - ระบบจะสร้าง headers ให้อัตโนมัติเมื่อรันครั้งแรก

---

### ✅ Step 2: สร้าง Google Cloud Project

1. ไปที่ **[Google Cloud Console](https://console.cloud.google.com)**
2. คลิก dropdown ที่ด้านบน → **"New Project"**
3. ตั้งชื่อ: **`An Object Tracking Application Utilizing the Emergent Software`**
4. คลิก **"Create"**
5. รอสักครู่ → เลือก project ที่เพิ่งสร้าง

---

### ✅ Step 3: เปิด Google Sheets API

1. ใน Google Cloud Console → เมนูซ้าย เลือก **"APIs & Services" → "Library"**
2. ค้นหา **"Google Sheets API"**
3. คลิก → กดปุ่ม **"Enable"**

---

### ✅ Step 4: สร้าง Service Account

1. ไปที่ **"APIs & Services" → "Credentials"**
2. คลิก **"+ Create Credentials" → "Service account"**
3. กรอก:
   - **Service account name:** `campus-recovery-bot`
   - **Service account ID:** (ระบบจะใส่ให้อัตโนมัติ)
   - **Description:** `Bot for accessing Campus Recovery database`
4. คลิก **"Create and Continue"**
5. **ข้าม** ส่วน "Grant this service account access" (กด **"Continue"**)
6. **ข้าม** ส่วน "Grant users access" (กด **"Done"**)

---

### ✅ Step 5: สร้าง Service Account Key (JSON)

1. คลิกที่ service account ที่เพิ่งสร้าง (`campus-recovery-bot@...`)
2. ไปที่ tab **"Keys"** → **"Add Key" → "Create new key"**
3. เลือก **"JSON"** → คลิก **"Create"**
4. ระบบจะดาวน์โหลดไฟล์ `.json` เก็บไว้ให้ดี (ปลอดภัย ห้ามแชร์)
5. **คัดลอก client_email** จากไฟล์ JSON (เช่น `campus-recovery-bot@xxx.iam.gserviceaccount.com`)

---

### ✅ Step 6: แชร์ Google Sheet ให้ Service Account

1. กลับไปที่ Google Sheet **`Campus Recovery Database`**
2. คลิกปุ่ม **"Share"** ที่มุมขวาบน
3. วาง **client_email** ของ service account
4. เปลี่ยนสิทธิ์เป็น **"Editor"**
5. **ยกเลิกการเช็ค** "Notify people" (เพราะ service account ไม่ใช่ email จริง)
6. คลิก **"Share"**

---

### ✅ Step 7: นำข้อมูลมาตั้งค่าในระบบ

ส่งข้อมูล 2 อย่างกลับมาให้ผมเพื่อตั้งค่า:

1. **Google Spreadsheet ID** (จาก Step 1)
2. **เนื้อหาไฟล์ JSON ทั้งหมด** ของ Service Account (จาก Step 5)

หรือสามารถวางไฟล์ JSON ที่ path:
```
/app/backend/google_service_account.json
```

และเพิ่มใน `/app/backend/.env`:
```env
GOOGLE_SHEET_ID="your-spreadsheet-id-here"
GOOGLE_SERVICE_ACCOUNT_FILE="/app/backend/google_service_account.json"
```

---

## 🎯 หลังตั้งค่าเสร็จ

ระบบจะใช้ Google Sheets แทน MongoDB อัตโนมัติ คุณสามารถ:
- ✅ เปิด Google Sheet เพื่อดู/แก้ไขข้อมูลผู้ใช้และรายการได้
- ✅ Export เป็น Excel ได้ทันที
- ✅ แชร์ให้คนอื่นดูได้ (read-only)
- ✅ ใช้ Google Sheets Formulas ในการวิเคราะห์ข้อมูล

---

## ⚠️ ข้อจำกัดสำคัญ

| ข้อจำกัด | รายละเอียด |
|---------|----------|
| Rate Limit | 60 reads/นาที, 100 writes/นาที ต่อ user |
| ขนาดสูงสุด | 10 ล้าน cells ต่อ spreadsheet |
| ความเร็ว | ช้ากว่า MongoDB ~10-20 เท่า |
| Concurrent writes | ต้องมี locking (ระบบจัดการให้แล้ว) |

---

## 🔧 Troubleshooting

### ❌ "Permission denied" หรือ "Spreadsheet not found"
→ ตรวจสอบว่าได้แชร์ Sheet ให้ service account email ในฐานะ **Editor** แล้ว

### ❌ "API not enabled"
→ ตรวจสอบว่าได้เปิด Google Sheets API ใน Google Cloud Console

### ❌ "Invalid credentials"
→ ตรวจสอบไฟล์ JSON ว่าถูกต้องและ path ถูกต้อง

---

> 💡 **เคล็ดลับ:** หลังตั้งค่าเสร็จ ลองเปิด Google Sheet ดูแบบ real-time ขณะที่มีคนสมัครสมาชิก/แจ้งของ คุณจะเห็นข้อมูลถูก insert เข้ามาแบบสด ๆ! 🎉
