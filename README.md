# 🚑 ระบบเช็คชื่ออาสาสมัครกู้ภัย

ระบบเช็คชื่อออนไลน์พร้อม GPS สำหรับอาสาสมัครกู้ภัย สร้างด้วย Next.js + Node.js + MySQL

---

## 📁 โครงสร้างโปรเจกต์

```
rescue-checkin/
├── database.sql          # SQL สำหรับสร้างฐานข้อมูล
├── backend/              # Node.js API Server
│   ├── server.js
│   ├── config/db.js
│   ├── middleware/auth.js
│   └── routes/
│       ├── auth.js
│       ├── checkin.js
│       ├── volunteers.js
│       ├── dashboard.js
│       └── settings.js
└── frontend/             # Next.js App
    └── app/
        ├── page.tsx              # หน้าเช็คชื่อ (Public)
        ├── admin/
        │   ├── layout.tsx        # Layout + Sidebar
        │   ├── login/page.tsx    # หน้าล็อกอิน
        │   ├── dashboard/page.tsx
        │   ├── report/page.tsx
        │   ├── users/page.tsx
        │   └── settings/page.tsx
        └── lib/
            ├── api.ts       # Axios client
            ├── alert.ts     # SweetAlert2 wrapper
            ├── store.ts     # Zustand auth store
            └── excel.ts     # Export Excel utility
```

---

## 🛠️ การติดตั้ง

### 1. ฐานข้อมูล MySQL

```bash
mysql -u root -p < database.sql
```

### 2. Backend (Node.js)

```bash
cd backend
cp .env.example .env
# แก้ไข .env ใส่ข้อมูล database และ JWT secret

npm install
npm run dev        # Development
npm start          # Production
```

Backend จะรันที่ `http://localhost:4000`

### 3. Frontend (Next.js)

```bash
cd frontend
cp .env.local.example .env.local
# แก้ไข NEXT_PUBLIC_API_URL ให้ตรงกับ backend

npm install
npm run dev        # Development (http://localhost:3000)
npm run build      # Build for production
npm start          # Production
```

---

## 🔐 Login Admin เริ่มต้น

| Username | Password |
|----------|----------|
| admin    | admin1234 |

> ⚠️ **เปลี่ยนรหัสผ่านทันทีหลัง deploy!** ไปที่หน้า Settings → เปลี่ยนรหัสผ่าน

---

## 📱 หน้าต่างๆ

| URL | คำอธิบาย |
|-----|---------|
| `/` | หน้าเช็คชื่อสำหรับอาสาสมัคร |
| `/admin/login` | ล็อกอิน Admin |
| `/admin/dashboard` | Dashboard สรุปข้อมูล |
| `/admin/report` | รายงานการเช็คชื่อรายคน |
| `/admin/users` | จัดการอาสาสมัคร |
| `/admin/settings` | ตั้งค่าระบบ |

---

## 🗺️ ตั้งค่าพิกัด GPS

1. ไปที่ `/admin/settings`
2. กรอกพิกัด GPS ของจุดบริการ (ละติจูด/ลองจิจูด)
3. กำหนดรัศมีที่อนุญาต (เมตร)

**วิธีหาพิกัด:**
- เปิด Google Maps
- คลิกขวาที่ตำแหน่งจุดบริการ
- คัดลอกพิกัด (ค่าแรก = ละติจูด, ค่าที่สอง = ลองจิจูด)

---

## 🎨 เปลี่ยน Theme สี

แก้ไขไฟล์ `frontend/tailwind.config.js` ส่วน `colors`:

```js
primary: {
  // เปลี่ยนสีหลักของระบบ
  500: '#f43f5e',   // Rose (ค่าเริ่มต้น)
  // หรือ '#3b82f6' = Blue
  // หรือ '#10b981' = Green  
  // หรือ '#8b5cf6' = Purple
}
```

---

## ⚙️ Tech Stack

| ส่วน | เทคโนโลยี |
|------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Font | Kanit (Google Fonts) |
| Alert | SweetAlert2 |
| State | Zustand |
| Export | SheetJS (xlsx) |
| Backend | Node.js, Express |
| Auth | JWT (jsonwebtoken) |
| Password | bcrypt |
| Database | MySQL 8+ |
| ORM | mysql2 (native query) |

---

## 📋 API Endpoints

### Public
- `POST /api/checkin` — เช็คชื่อ
- `POST /api/checkin/count` — เช็คจำนวนครั้ง
- `GET /api/settings/public` — ชื่อสถานี, GPS config

### Admin (ต้องมี JWT Token)
- `POST /api/auth/login` — ล็อกอิน
- `GET /api/auth/me` — ข้อมูล admin ปัจจุบัน
- `GET /api/dashboard` — ข้อมูล dashboard
- `GET /api/dashboard/report` — รายงานรายคน
- `GET /api/volunteers` — รายชื่ออาสา
- `POST /api/volunteers` — เพิ่มอาสา
- `PUT /api/volunteers/:id` — แก้ไข
- `PATCH /api/volunteers/:id/status` — เปลี่ยนสถานะ
- `DELETE /api/volunteers/:id` — soft delete
- `GET /api/settings` — ดูการตั้งค่า
- `PUT /api/settings` — บันทึกการตั้งค่า
# rescue-checkin
