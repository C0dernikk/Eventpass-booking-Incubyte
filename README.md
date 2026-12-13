# EventPass — Event Ticket Booking System

A full-stack Event Ticket Booking System built with **Clean Architecture**, **SOLID principles**, and strict **Test-Driven Development (TDD)** from day one.

## Live Application

- **Live Frontend (Vercel):** https://eventpass-booking-incubyte.vercel.app
- **Live Backend API (Render):** https://eventpass-booking-incubyte.onrender.com/api
- **API Health Check:** https://eventpass-booking-incubyte.onrender.com/api/health
- **GitHub Repository:** https://github.com/C0dernikk/Eventpass-booking-Incubyte

> **Note:** The backend is hosted on Render's free tier and may take **~30–40 seconds** to wake up from a cold start on the very first request.

## Author & Contact

- **Author:** Nikhil Gupta
- **GitHub:** https://github.com/C0dernikk
- **LinkedIn / Portfolio:** https://www.linkedin.com/in/devnikk

---

## 1. Project Overview & Architecture

EventPass is organized as a monorepo with two decoupled applications: `backend/` (Express + TypeScript + Prisma) and `frontend/` (React + TypeScript + Vite + Tailwind CSS).

### Clean Layered Architecture (`backend/src/`)

```text
HTTP Request
   │
   ▼
routes/          ──▶ Express routing, authenticate & authorize middlewares
   │
   ▼
controllers/     ──▶ Thin HTTP handlers (parse req, delegate, format res)
   │
   ▼
services/        ──▶ Pure business logic, validation, & domain rules
   │
   ▼
repositories/    ──▶ Data access abstractions (IUserRepository, IEventRepository, IBookingRepository)
   │
   ▼
Prisma + SQLite  ──▶ Persistent storage (ready for PostgreSQL migration)
```

### SOLID Principles Applied
- **Single Responsibility (SRP)**: Controllers only handle HTTP concerns; services enforce validation and business rules; repositories encapsulate database queries.
- **Open/Closed (OCP)**: Centralized `errorMiddleware` handles `AppError` subclasses uniformly without modifying route handlers.
- **Liskov Substitution & Interface Segregation (LSP / ISP)**: Services depend on focused repository interfaces (`IUserRepository`, `IEventRepository`, `IBookingRepository`, `IHealthRepository`) rather than concrete Prisma implementations.
- **Dependency Inversion (DIP)**: Unit tests can inject in-memory/mock repositories into services without touching the database.

### Concurrency & Race-Condition Safety (`prisma.$transaction`)
Both ticket booking (`bookTicketsAtomic`) and cancellation (`cancelBookingAtomic`) execute inside **Prisma interactive transactions (`prisma.$transaction`)**:
- **Booking**: Verifies event existence and future `dateTime`, performs an atomic conditional decrement (`where: { id, seatsAvailable: { gte: tickets } }`), and creates the `CONFIRMED` booking in a single transaction—preventing double-booking or overselling under concurrent requests.
- **Cancellation**: Verifies ownership (`403`), non-cancelled status (`400`), and `event.dateTime > now` (`400`), then atomically restores `seatsAvailable` and marks the booking `CANCELLED`.

---

## 2. Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Node.js 22, TypeScript, Express 5, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors` |
| **Database & ORM** | Prisma ORM v6, SQLite (zero-config local persistence, PostgreSQL-compatible schema) |
| **Testing** | Jest 30, `ts-jest`, Supertest |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons |
| **CI/CD** | GitHub Actions (`.github/workflows/ci.yml` running backend tests & frontend build on every push) |

---

## 3. Local Setup & Running Instructions

### Prerequisites
- **Node.js** v20+ (tested on v22.14.0)
- **npm** v10+

### Step 1: Configure Environment Variables

**Backend (`backend/.env`):**
```bash
cp backend/.env.example backend/.env
```
Default `backend/.env`:
```env
PORT=4000
NODE_ENV=development
DATABASE_URL="file:./dev.db"
JWT_SECRET="dev-jwt-secret-change-in-production"
JWT_EXPIRES_IN="1d"
```

**Frontend (`frontend/.env`):**
```bash
cp frontend/.env.example frontend/.env
```
Default `frontend/.env`:
```env
VITE_API_URL=http://localhost:4000/api
```

### Step 2: Install Dependencies, Sync Database, & Seed Data

```bash
# Backend setup
cd backend
npm install
npx prisma generate
npx prisma db push
npx prisma db seed

# Frontend setup
cd ../frontend
npm install
```

### Step 3: Start Backend & Frontend Servers

Open two terminals:

```bash
# Terminal 1 — Backend (http://localhost:4000)
cd backend
npm run dev
```

```bash
# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### Seeded Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@incubyte.co` | `Admin@123` |
| **User** | `user@incubyte.co` | `User@123` |

> The seed script populates 6 available upcoming events across `Concert`, `Conference`, `Sports`, and `Theatre`, plus 1 sold-out event (`SPT-2027-07`, `seatsAvailable: 0`) so you can immediately verify the disabled **Sold Out** state.

---

## 4. API Endpoints Reference

| Module | Method & Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Returns service & database connectivity status |
| **Auth** | `POST /api/auth/register` | Public | Registers a new `USER` (hashes password, returns `201`) |
| **Auth** | `POST /api/auth/login` | Public | Authenticates credentials & returns signed JWT (`200`) |
| **Events** | `GET /api/events` | Protected | Lists upcoming events (`dateTime > now`) chronologically |
| **Events** | `GET /api/events/search` | Protected | Filters by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice` |
| **Events** | `POST /api/events` | Admin | Creates a new event (`201`; `409` on duplicate `eventCode`) |
| **Events** | `PUT /api/events/:id` | Admin | Updates event details (`200`; `409` on `eventCode` conflict) |
| **Events** | `DELETE /api/events/:id` | Admin | Deletes an event (`204`; `404` if not found) |
| **Events** | `POST /api/events/:id/add-seats` | Admin | Increments `seatsAvailable` by a positive integer (`200`) |
| **Bookings** | `POST /api/events/:id/book` | Protected | Atomically books `tickets` (`201`, decrements `seatsAvailable`) |
| **Bookings** | `GET /api/bookings/me` | Protected | Lists logged-in user's bookings with event details (`200`) |
| **Bookings** | `POST /api/bookings/:id/cancel` | Protected | Atomically cancels booking (`200`) and restores `seatsAvailable` |

---

## 5. Screenshots

<!-- [TODO: Verify screenshot filenames match docs/screenshots/] -->

- **Login & Quick Reviewer Sign-In**  
  ![Login Page](docs/screenshots/01-login.png)

- **Events Dashboard**  
  ![Events Dashboard](docs/screenshots/02-events-dashboard.png)

- **Search & Multi-Criteria Filter**  
  ![Search and Filter](docs/screenshots/03-search-filter.png)

- **My Bookings (Digital Pass Stubs)**  
  ![My Bookings](docs/screenshots/04-my-bookings.png)

- **Admin Create Event Modal**  
  ![Admin Modal](docs/screenshots/05-admin-modal.png)

- **Admin Dashboard Controls**  
  ![Admin Dashboard](docs/screenshots/06-admin-dashboard.png)

---

## 6. Test Report

All backend unit and integration tests are run with `npx jest --coverage` in `backend/`:

```text
PASS tests/bookings.test.ts (9.377 s)
PASS tests/events.test.ts (7.487 s)
PASS tests/auth.test.ts
PASS tests/health.test.ts
-------------------------|---------|----------|---------|---------|-----------------------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s                 
-------------------------|---------|----------|---------|---------|-----------------------------------
All files                |   93.13 |     79.8 |   98.48 |   93.51 |                                   
 src                     |     100 |      100 |     100 |     100 |                                   
  app.ts                 |     100 |      100 |     100 |     100 |                                   
 src/controllers         |    94.2 |       50 |     100 |    94.2 |                                   
  auth.controller.ts     |     100 |      100 |     100 |     100 |                                   
  booking.controller.ts  |   94.11 |      100 |     100 |   94.11 | 25                                
  event.controller.ts    |   93.75 |      100 |     100 |   93.75 | 21,30                             
  health.controller.ts   |    87.5 |       50 |     100 |    87.5 | 13                                
 src/middlewares         |   86.11 |    64.28 |     100 |   86.11 |                                   
  auth.middleware.ts     |   85.18 |       80 |     100 |   85.18 | 19-20,34-35                       
  error.middleware.ts    |   83.33 |       25 |     100 |   83.33 | 18                                
  notFound.middleware.ts |     100 |      100 |     100 |     100 |                                   
 src/repositories        |   96.87 |    86.36 |   95.23 |   96.87 |                                   
  booking.repository.ts  |     100 |      100 |     100 |     100 |                                   
  event.repository.ts    |     100 |    81.81 |     100 |     100 | 75-76,81-82                       
  health.repository.ts   |   83.33 |      100 |     100 |   83.33 | 15                                
  prisma.ts              |     100 |    66.66 |     100 |     100 | 8-11                              
  user.repository.ts     |      80 |      100 |      75 |      80 | 24                                
 src/routes              |     100 |      100 |     100 |     100 |                                   
  auth.routes.ts         |     100 |      100 |     100 |     100 |                                   
  booking.routes.ts      |     100 |      100 |     100 |     100 |                                   
  event.routes.ts        |     100 |      100 |     100 |     100 |                                   
  health.routes.ts       |     100 |      100 |     100 |     100 |                                   
  index.ts               |     100 |      100 |     100 |     100 |                                   
 src/services            |   88.51 |    79.85 |     100 |   89.43 |                                   
  auth.service.ts        |   88.67 |    77.27 |     100 |   88.67 | 16-19,78,104,112                  
  booking.service.ts     |     100 |      100 |     100 |     100 |                                   
  event.service.ts       |   86.74 |    79.06 |     100 |   88.31 | 35,96,104,111,118-119,141,150,170 
  health.service.ts      |     100 |      100 |     100 |     100 |                                   
 src/utils               |     100 |       50 |     100 |     100 |                                   
  AppError.ts            |     100 |       50 |     100 |     100 | 5                                 
-------------------------|---------|----------|---------|---------|-----------------------------------

Test Suites: 4 passed, 4 total
Tests:       44 passed, 44 total
Snapshots:   0 total
Time:        19.599 s
Ran all test suites.
```

---

## 7. My AI Usage

### Tool Used
- **Antigravity** (AI coding assistant) was used as a pair-programming collaborator throughout the project.

### How AI Was Used Across Each Stage
1. **Project Scaffolding & Clean Architecture**: Used Antigravity to initialize the `backend/` and `frontend/` monorepo, configure TypeScript, Prisma (SQLite with PostgreSQL-ready mappings), Jest + Supertest, Tailwind CSS v4, and the GitHub Actions CI workflow.
2. **Strict Red-Green-Refactor TDD**: For every domain module (**Auth**, **Events**, and **Bookings & Cancellation**), AI was directed to *only* write failing integration/unit tests first (`Red phase`), verify the failures with `npm test`, and pause for commits before implementing repositories, services, controllers, and routes (`Green phase`).
3. **Transactional Prisma Services**: Used AI to implement `prisma.$transaction` interactive transactions in `PrismaBookingRepository` for atomic seat decrements and cancellation restorations, as well as `AuthService` (`bcryptjs` + `jsonwebtoken`) and `EventService` validation.
4. **Frontend SPA**: Used AI to build the React + TypeScript + Tailwind CSS interface (`AuthContext`, `ToastContext`, `api/client.ts`, Events Dashboard with multi-criteria search, My Bookings, and Admin modals).

### Reflection on TDD & Human Architectural Review
Enforcing strict Red-phase commits before any implementation ensured every requirement—including edge cases like `0`, negative, and decimal ticket counts, past-event guards, duplicate `eventCode` conflicts (`409`), and cross-user cancellation blocks (`403`)—was verified by automated tests rather than assumed. Human architectural review kept controllers thin, enforced dependency inversion via repository interfaces, and caught environment subtleties (such as TypeScript/Jest compatibility, Express route ordering for `/events/search` before `/events/:id`, and SQLite worker serialization) early in the cycle.

### Session Logs
- The complete, unedited AI session transcript is preserved in [prompts/antigravity-session.jsonl](prompts/antigravity-session.jsonl) for full transparency.
