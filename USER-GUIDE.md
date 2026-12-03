# NextUp — User Guide

Welcome to **NextUp**, an appointment booking and walk-in queue management platform for local businesses.

---

## 1. Customer Guide

### Register & Sign In
1. Open `/register` to create a customer account (Name, Email, Password), or sign in at `/login`.
2. After signing in, you are redirected to `/dashboard`.

### Book an Appointment (`/book`)
1. Select a **Service** (displays duration and price).
2. Choose a **Staff Member** or select **Any available** (the system automatically assigns the least-loaded qualified staff member).
3. Pick a **Date** and choose an available **Time Slot** (15-minute intervals; past, closed, and conflicting slots are disabled).
4. Review the confirmation summary and click **Confirm Booking**. An email confirmation is sent to your registered email address.

### Manage Appointments (`/appointments`)
* Switch between **Upcoming** and **Past / History** tabs.
* **Reschedule:** Click **Reschedule** on a scheduled appointment, pick a new date and available slot, and confirm.
* **Cancel:** Click **Cancel**, optionally provide a reason, and confirm. A cancellation notice is sent to your email.

### Walk-in Queue Kiosk (`/walk-in` or `/kiosk`)
1. Enter your **Name** (and optional phone number) and select a **Service**.
2. Click **Get Token** to receive a sequential daily token number (e.g. `#1`, `#2`).
3. Your live **Queue Position** and **Estimated Wait Time** refresh automatically every 15 seconds.

---

## 2. Staff Guide

### Queue Dashboard (`/queue`)
* View today's walk-in queue sorted by token number and filter by status (`All`, `Active`, `Waiting`, `Called`, `In Service`, `Completed`, `Cancelled`, `No-Show`).
* Manage tokens using the allowed workflow transitions:
  * **Waiting** → **Call** (`called`) or **Cancel** (`cancelled`)
  * **Called** → **Start Service** (`in-service`) or **No-Show** (`no-show`)
  * **In Service** → **Complete** (`completed`)
* Invalid transitions are disabled automatically, and the live queue auto-refreshes every 15 seconds.

### Appointments (`/appointments`)
* View your assigned schedule and mark scheduled visits as **Completed** or **No-Show**.

---

## 3. Admin Guide

Admins have full access to business setup, team management, queues, and analytics:

1. **Business Profile & Hours (`/business/profile`):** Update business name, timezone, contact details, and weekday operating hours (with open/close times and closed-day toggles).
2. **Services (`/services`):** Create, edit, activate/deactivate, or delete services. Services with future scheduled appointments are automatically deactivated instead of deleted.
3. **Staff Management (`/staff`):** Add staff members, assign them to specific services, or deactivate staff profiles.
4. **Queue Dashboard (`/queue`):** Oversee and update walk-in tokens for your business.
5. **Business Analytics (`/business-dashboard`):** View daily summary cards (appointments, queue tokens, active queue, estimated revenue), status breakdowns, top services, and the day's appointment schedule.

