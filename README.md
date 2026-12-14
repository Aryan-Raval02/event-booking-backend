# EventPulse — Backend API (Event Ticket Booking System)

Modular RESTful API built with **Node.js, TypeScript, Express, Prisma (SQLite), and Vitest** using **Test-Driven Development (Red-Green-Refactor)**.

- **Live Backend API**: https://api-events.aryanraval.pro (Health: https://api-events.aryanraval.pro/api/health)
- **Live Frontend App**: https://events.aryanraval.pro
- **Frontend Repository**: https://github.com/Aryan-Raval02/event-booking-frontend
- **Main Overview Repository**: https://github.com/Aryan-Raval02/event-booking-system

---

## Architecture

```text
src/
├── config/                 # Environment validation, Prisma DB client, CORS policy
├── security/               # PasswordHasher (bcrypt), JwtService, auth & role middlewares
├── exception/              # AppException hierarchy & global error handler middleware
├── utility/                # Standardized JSON envelope, UTC date checks, Zod validator, async wrapper
└── modules/
    ├── auth/               # controller, service, repository, entities, enums, dto, exception, routes
    ├── event/              # controller, service, repository, entities, enums, dto, exception, routes
    └── booking/            # controller, service, repository, entities, enums, dto, exception, routes
```

---

## API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Events (Protected)**:
  - `GET /api/events` — List upcoming events
  - `GET /api/events/search` — Filter by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`
  - `POST /api/events` *(Admin)* — Create event (unique `eventCode`)
  - `PUT /api/events/:id` *(Admin)* — Update event
  - `DELETE /api/events/:id` *(Admin)* — Delete event
  - `POST /api/events/:id/add-seats` *(Admin)* — Increment available seats
- **Bookings (Protected)**:
  - `POST /api/events/:id/book` — Atomic ticket booking with booking-time `totalPrice` snapshot
  - `GET /api/bookings/me` — Logged-in user's bookings
  - `POST /api/bookings/:id/cancel` — Owner-only cancellation before event start

---

## Local Setup & Testing

```bash
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

Run tests and V8 coverage:

```bash
npm test
npm run test:coverage
```

**Test Results**: `30 passed (30)` across `tests/auth.test.ts`, `tests/events.test.ts`, and `tests/bookings.test.ts` (`90.14%` statements/lines, `96.00%` functions). See `docs/TEST_REPORT.md` for full details.

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini 4 Hydrogen)** — used for architecture planning, TDD Red-Green-Refactor test authoring, module implementation, and concurrency verification.

### How AI Was Used
1. Verified requirements and mapped endpoints onto the modular `config/`, `security/`, `exception/`, `utility/`, and `modules/<name>/{controller,service,repository,entities,enums,dto,exception}` architecture.
2. Wrote failing Vitest + Supertest specs first (`Red`), implemented minimal passing layers (`Green`), and extracted shared helpers (`Refactor`).
3. Structured `PrismaBookingRepository.bookTickets` to perform an atomic conditional `updateMany` first inside `$transaction` to prevent overselling under concurrent requests.

### Reflection on Workflow Impact
Using AI inside a strict Red-Green-Refactor loop sped up boilerplate creation while keeping every invariant tested upfront. Raw session transcripts are stored in `prompts/antigravity-session.jsonl`.
