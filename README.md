# NextUp — Appointment & Queue Management System

A full-stack MERN web application for local businesses (salons, clinics, service centers) to manage online appointment scheduling, walk-in queue tokens, staff assignments, and daily business analytics.

## Key Features
- **Role-Based Access Control:** Separate workflows and route guards for `customer`, `staff`, and `admin` roles using JWT authentication.
- **Business Setup & PIN Autofill:** Weekly operating hours validation (`open < close`) plus live **India Postal PIN Code API** (`api.postalpincode.in`) lookup to auto-fill City and State from a 6-digit PIN.
- **Appointment Booking & Conflict Prevention:** Real-time slot availability, overlapping-booking prevention across staff schedules, back-to-back slot support, and full reschedule/cancel/completion lifecycle.
- **Walk-in Queue Kiosk & Live Tracker:** No-login walk-in token issuance powered by atomic daily counters, queue state transitions (`waiting → called → in-service → completed`, `cancelled`, `no-show`), and 15-second live wait-time polling.
- **Business Analytics Dashboard:** Daily appointment totals, walk-in breakdown, estimated revenue from completed services, top services ranking, and daily schedule in the business timezone.
- **Non-Blocking Email Notifications:** Asynchronous booking, cancellation, and reschedule emails via Brevo HTTP API with Resend fallback (never blocks core bookings).

## Tech Stack

| Layer      | Technology                                              |
|------------|---------------------------------------------------------|
| Frontend   | React (Vite) + React Router + Tailwind CSS v4 + Axios   |
| Backend    | Node.js + Express (`express.json`, `express.static`, CORS, Morgan) |
| Database   | MongoDB (Atlas) + Mongoose                              |
| Auth       | JWT + bcryptjs                                          |
| External APIs | India Postal PIN API (`api.postalpincode.in`), Brevo / Resend Email |
| Testing    | Jest + Supertest + Vitest + React Testing Library       |

## Installation & Local Execution

### Prerequisites
- Node.js v18+
- npm v9+
- MongoDB Atlas URI (or local MongoDB instance)

### 1. Clone the repository
```bash
git clone https://github.com/GaurangRahani/NextUp.git
cd NextUp
```

### 2. Backend setup
```bash
cd server
cp .env.example .env     # fill in MONGO_URI, JWT_SECRET, etc.
npm install
npm run dev              # starts Express server on http://localhost:5000
```

### 3. Frontend setup
```bash
cd ../client
cp .env.example .env     # configure VITE_API_URL if needed
npm install
npm run dev              # starts Vite app on http://localhost:5173
```

### 4. Database Scripts (Optional, from `/server`)
```bash
npm run seed             # seeds sample business, services, staff, and customer
npm run clear            # clears all collections cleanly
```

### 5. Verify Locally
- Backend static page: `GET http://localhost:5000/` → `200`
- Backend health check: `GET http://localhost:5000/api/v1/health` → `200`
- Frontend app: `http://localhost:5173`

## Environment Variables

### Backend (`server/.env`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Express server port |
| `MONGO_URI` | **Yes** | `mongodb+srv://...` | MongoDB connection string |
| `JWT_SECRET` | **Yes** | `your_jwt_secret_here` | Secret key for signing JWT tokens |
| `JWT_EXPIRES_IN` | No | `7d` | JWT token expiration duration |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed frontend origin for CORS |
| `EMAIL_ENABLED` | No | `false` | Enables real email delivery when `'true'` |
| `BREVO_API_KEY` | No | `xkeysib_...` | Primary transactional email API key (Brevo) |
| `RESEND_API_KEY` | No | `re_...` | Fallback email API key (Resend) |
| `EMAIL_FROM` | No | `noreply@nextup.app` | Sender email address |
| `NODE_ENV` | No | `development` | Runtime environment (`development` / `production`) |

### Frontend (`client/.env`)

| Variable | Required | Default / Example | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | Base URL for backend API requests |

## API Endpoints Summary

Base prefix: `/api/v1` (see [API-CONTRACT.md](./API-CONTRACT.md) for full request/response schemas and [postman/NextUp.postman_collection.json](./postman/NextUp.postman_collection.json) for Postman tests).

| Module | Method & Endpoint | Access | Description |
|---|---|---|---|
| **Static / Health** | `GET /` | Public | Static API landing page (`express.static`) |
| **Health** | `GET /api/v1/health` | Public | API health status & timestamp |
| **Auth** | `POST /api/v1/auth/register` | Public | Register user (`customer` / `staff` / `admin`) |
| | `POST /api/v1/auth/login` | Public | Authenticate & receive JWT |
| | `GET /api/v1/auth/me` | Authenticated | Fetch current authenticated user |
| **Business** | `GET /api/v1/business/public` | Public | List registered businesses |
| | `GET /api/v1/business/default` | Public | Get default business profile |
| | `GET /api/v1/business/:id` | Public | Get business profile by ID |
| | `GET /api/v1/business` | Admin / Staff | Get current user's business profile |
| | `POST /api/v1/business` | Admin | Create business profile & operating hours |
| | `PUT /api/v1/business/:id` | Admin | Update business profile & operating hours |
| | `GET /api/v1/business/dashboard/summary` | Admin | Aggregated daily analytics (`?date=YYYY-MM-DD`) |
| **Services** | `GET /api/v1/services` | Public / Auth | List services (`?businessId=...`) |
| | `GET /api/v1/services/:id` | Public | Get single service by ID |
| | `POST /api/v1/services` | Admin | Create a new service |
| | `PUT /api/v1/services/:id` | Admin | Update service details |
| | `DELETE /api/v1/services/:id` | Admin | Delete or soft-deactivate if bookings exist |
| **Staff** | `GET /api/v1/staff` | Public / Auth | List staff (`?businessId=...&serviceId=...`) |
| | `GET /api/v1/staff/:id` | Public / Auth | Get staff profile by ID |
| | `POST /api/v1/staff` | Admin | Create staff member & service assignments |
| | `PUT /api/v1/staff/:id` | Admin / Staff | Update staff profile |
| | `PUT /api/v1/staff/:id/services` | Admin | Assign services to staff member |
| | `DELETE /api/v1/staff/:id` | Admin | Deactivate staff member |
| **Availability** | `GET /api/v1/availability` | Public / Auth | Real-time slot availability (`?businessId=...&serviceId=...&date=...`) |
| **Appointments** | `POST /api/v1/appointments` | Customer | Book an appointment |
| | `GET /api/v1/appointments` | Authenticated | List appointments (`?timeframe=...&status=...`) |
| | `GET /api/v1/appointments/:id` | Authenticated | Get appointment by ID |
| | `PATCH /api/v1/appointments/:id/cancel` | Authenticated | Cancel an appointment |
| | `PATCH /api/v1/appointments/:id/reschedule` | Authenticated | Reschedule appointment date/time |
| | `PATCH /api/v1/appointments/:id/status` | Admin / Staff | Mark appointment `completed` or `no-show` |
| **Walk-in Queue** | `POST /api/v1/queue/tokens` | Public / Auth | Issue sequential daily walk-in token |
| | `GET /api/v1/queue/tokens/:id` | Public | Get token details by ID |
| | `GET /api/v1/queue/today` | Public | List today's queue (`?businessId=...`) |
| | `GET /api/v1/queue/position/:tokenId` | Public / Auth | Live queue position & estimated wait time |
| | `GET /api/v1/queue/dashboard` | Admin / Staff | Queue desk summary & tokens (`?businessId=...&date=...`) |
| | `PATCH /api/v1/queue/tokens/:id/status` | Authenticated | Update token status (`called`, `in-service`, `completed`, `cancelled`, `no-show`) |

## Project Structure
```
NextUp/
├── client/                     React frontend (Vite + Tailwind CSS v4)
│   ├── .env.example
│   └── src/
│       ├── api/                Axios instance & domain API modules
│       ├── components/         Reusable UI & layout components (`AppShell`, `PageWrapper`, etc.)
│       ├── context/            AuthContext (React Context API)
│       ├── hooks/              useAuth, useToast
│       ├── pages/              Route-level page components
│       │   └── __tests__/      Vitest + React Testing Library specs
│       ├── routes/             AppRouter + ProtectedRoute
│       └── utils/              Date/formatting utilities
├── server/                     Node.js / Express backend
│   ├── .env.example
│   ├── app.js                  Express middleware stack & route mounting
│   ├── server.js               HTTP server & DB bootstrap
│   ├── config/                 MongoDB connection (`db.js`)
│   ├── controllers/            Business logic handlers
│   ├── middleware/             auth, authorize, ownership, notFound, errorHandler
│   ├── models/                 Mongoose schemas (7 models)
│   ├── public/                 Static assets served via `express.static`
│   ├── routes/                 Express REST routers
│   ├── scripts/                `seed.js` and `clear.js`
│   ├── utils/                  ApiError, sendResponse, conflictChecker, hoursValidator, jwt, emailService
│   └── __tests__/              Jest + Supertest integration tests
├── postman/                    Postman collection + environment
├── API-CONTRACT.md             Detailed endpoint reference
├── DEMO-SCRIPT.md              Demo walkthrough guide
├── DESIGN-NOTES.md             Architecture notes
├── ER-DIAGRAM.md               Entity relationships & transitions
├── USER-GUIDE.md               Customer, Staff & Admin user guide
└── README.md
```

## Automated Test Coverage

- **Backend (Jest + Supertest):** `191` tests across `14` test suites passing (`cd server && npm test`)
- **Frontend (Vitest + React Testing Library):** `86` tests across `15` test files passing (`cd client && npm test -- --run`)

## Live URLs
- **Frontend:** https://next-up-iota.vercel.app
- **Backend:** https://nextup-5x51.onrender.com (Health check: `/api/v1/health`)

## Team
MSC IT — Sem 3 Web & Mobile Dev Project
