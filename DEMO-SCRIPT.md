# NextUp — Final Demo Script (7-Step Flow)

## Pre-Demo Checklist
- Backend running and `/api/v1/health` returns `200 OK`.
- Frontend running and connected to the live backend (`VITE_API_URL`).
- Database seeded (`cd server && npm run seed`) or clean test accounts ready:
  - **Admin:** `admin@nextup.com` / `password123`
  - **Staff:** `rahul@nextup.com` / `password123`
  - **Customer:** `customer@nextup.com` / `password123`

---

## Step 1 — Admin Setup (M1–M4)
1. Log in as **Admin** (`admin@nextup.com`).
2. Open **Business Profile** (`/business/profile`): verify operating hours and update a field (e.g. phone number).
3. Open **Services** (`/services`): show active services and create or toggle a service.
4. Open **Staff** (`/staff`): show staff members and their assigned services.

## Step 2 — Customer Registration & Booking (M5, M6, M12)
1. Log out and register a new **Customer** at `/register` (or log in as `customer@nextup.com`).
2. Go to **Book Appointment** (`/book`):
   - Pick a service (e.g., *Haircut & Styling*).
   - Pick a staff member (or *Any available*).
   - Pick a future date and show available 15-minute slots.
   - Book a slot → show confirmation screen & email sent notice.

## Step 3 — Reschedule & Cancel (M7, M12)
1. Go to **Appointments** (`/appointments`).
2. Click **Reschedule**, choose a new free slot, and confirm.
3. Click **Cancel**, confirm cancellation → show cancellation email notice.

## Step 4 — Walk-in Token Generation (M8)
1. Open **Walk-in Kiosk** (`/walk-in`).
2. Enter guest name + select service → click **Get Token**.
3. Show the generated sequential token number and live position/wait estimate.

## Step 5 — Queue Progression & Live Wait Updates (M9, M10)
1. Log in as **Staff** (`rahul@nextup.com`) and open **Queue Dashboard** (`/queue`).
2. Progress the token: **Call** → **Start Service** → **Complete**.
3. Show that invalid action buttons are not available and wait/position updates on the kiosk/tracking view.

## Step 6 — Business Dashboard (M11)
1. Log in as **Admin** (`admin@nextup.com`) and open **Analytics** (`/business-dashboard`).
2. Show today's summary cards (appointments, completed services, waiting/active queue tokens, estimated revenue), top services, and today's schedule.

## Step 7 — Error & Edge Cases
1. **Conflicting Slot (R1):** Attempt to book the same staff member at an overlapping time → rejected with `409 Conflict`.
2. **Invalid Queue Transition (R5):** Attempt `waiting → completed` via Postman/API → rejected with `400 Bad Request`.
3. **Unauthorized Access (R6):** Customer visits `/business/profile` → redirected to `/403`, or calls admin/staff API → `403 Forbidden`.
4. **Email Failure (R7):** Even when `EMAIL_ENABLED=false` or email provider fails, booking/cancellation still succeeds (`201`/`200`).

