# JAUNPUR SOUL — Complete Homestay, Trekking & Hospitality Management System

> **"Experience the Soul of the Himalayas."**
> Miriyagaon, Nainbagh, Jaunpur, Tehri Garhwal, Uttarakhand, India • `+91 9410505636`

An integrated, full-stack hospitality and adventure tourism platform evolved from the original `jaunpur-stay` React site—preserving all 10 original homestay photographs, Uttarakhandi heritage copy (*"VIRASAT."*, *"Pure Kitchen."*), WhatsApp integration, and Manish Aswal developer credits while adding a complete PostgreSQL + Prisma + Express backend, real-time double-booking-proof booking engines, Razorpay payments, PDF GST invoices, Customer Dashboard, and RBAC Admin Control Center.

---

## Architecture & Tech Stack

- **Frontend (`client/`)**: React 19, Vite, Tailwind CSS, Framer Motion, React Router, Lucide React, Axios, React Hook Form, Zod, Recharts
- **Backend (`server/`)**: Node.js, Express.js, Prisma ORM, PostgreSQL, JWT + Refresh Tokens, bcryptjs, Zod, Helmet, Rate Limiting, Multer + Cloudinary, Razorpay, Nodemailer, PDFKit
- **EmailJS 412 Gmail API Fix**: Replaced hardcoded frontend EmailJS credentials (`service_v27do8l` / `template_snzz80n`) that threw `412 Gmail_API` session errors with a secure backend transactional email service (`server/src/services/emailService.js`) supporting SMTP / Resend / Brevo / SendGrid via environment variables, plus a zero-config `EMAIL_MODE=console` preview mode that logs every notification to the PostgreSQL `Notification` table.

---

## Quick Start (Local Development)

### 1. Prerequisites
- Node.js `>= 18.20` (recommended: Node 20 LTS)
- PostgreSQL `>= 15`

### 2. Configure Environment Variables
Copy `.env.example` into `server/.env` and `client/.env`:
```bash
cp .env.example server/.env
```
Update `DATABASE_URL` in `server/.env` with your local PostgreSQL connection string:
```env
DATABASE_URL="postgresql://postgres:your_password@localhost:5432/jaunpur_soul?schema=public"
```
Create `client/.env` (optional for local dev since Vite proxies `/api` to `localhost:5000`):
```env
VITE_API_URL="http://localhost:5000/api"
VITE_WHATSAPP_NUMBER="919410505636"
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Run Database Migrations & Safe Seed
```bash
npm run db:generate
npm run db:deploy
npm run db:seed
```
> **Note**: `prisma/seed.js` uses idempotent `upsert` and existence checks so it never deletes existing customer or business records.

### 5. Start Development Servers
Run in two terminals:
```bash
npm run dev:server   # Express API on http://localhost:5000
npm run dev:client   # Vite React app on http://localhost:5173
```

---

## Demo Accounts (Seeded Data)

All demo listings (especially sample trek packages) are clearly labeled `[DEMO]` so administrators can replace them with verified local business details, routes, and guide credentials inside **Admin > Trekking** and **Admin > Business Settings**.

| Role | Email | Password | Access Scope |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@jaunpursoul.com` | `Admin@123` | Full platform control |
| **Receptionist** | `reception@jaunpursoul.com` | `Staff@123` | Bookings, check-in/out, customers |
| **Trek Guide** | `guide@jaunpursoul.com` | `Staff@123` | Assigned treks, participants, progress |
| **Housekeeping** | `housekeeping@jaunpursoul.com` | `Staff@123` | Room cleaning statuses |
| **Kitchen Staff** | `kitchen@jaunpursoul.com` | `Staff@123` | Guest stay & meal bookings |
| **Demo Customer** | `guest@jaunpursoul.com` | `Guest@123` | Customer dashboard & invoices |

---

## Third-Party Credentials Checklist (Production)

The platform runs out of the box in **Test / Sandbox Mode** (`PAYMENT_TEST_MODE=true`, `EMAIL_MODE=console`, local `/uploads` fallback). To enable live third-party services in production, set these environment variables in `server/.env` (or Render Dashboard):

1. **Razorpay Live Payments**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and set `PAYMENT_TEST_MODE=false`.
2. **Transactional Email (Resend / Brevo / SendGrid / SMTP)**: `EMAIL_MODE=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`, `ADMIN_NOTIFICATION_EMAIL`.
3. **Cloudinary Image Storage**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

---

## Automated Tests

Run the backend end-to-end integration suite against PostgreSQL:
```bash
npm test
```
Tests verify: server health, customer registration, admin & staff logins, RBAC enforcement, room availability, Serializable double-booking prevention (HTTP 409), Razorpay order + HMAC signature & webhook verification, PDF GST invoice generation, atomic trek capacity validation (HTTP 409 on overbooking), housekeeping updates, real DB dashboard analytics, Quick Inquiry API, and PDF Financial Report generation.

---

## Deployment

### Backend + PostgreSQL (Render)
1. Push repository to GitHub.
2. Create a new **Blueprint** on Render using the included `render.yaml` (or create a Web Service pointing to `server/` with build command `npm install && npx prisma generate && npx prisma migrate deploy` and start command `npm start`).
3. Add production environment variables (`CLIENT_URL`, `RAZORPAY_*`, `SMTP_*`, `CLOUDINARY_*`).
4. Run `npm run prisma:seed` once from the Render Shell.

### Frontend (Vercel)
1. Import the repository on Vercel and set **Root Directory** to `client`.
2. Framework Preset: **Vite** (`npm run build`, output `dist`).
3. Set `VITE_API_URL=https://<your-render-api>.onrender.com/api`.
4. `client/vercel.json` is preconfigured for React Router SPA rewrites.

---

Designed & Developed by **Manish Aswal** for **JAUNPUR SOUL Heritage Tourism**.
