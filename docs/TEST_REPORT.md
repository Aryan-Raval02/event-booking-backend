# Test Suite Report

## Summary

| Suite | Framework | Test Files | Tests Passed | Status |
| :--- | :--- | :---: | :---: | :---: |
| **Backend API (`backend/`)** | Vitest + Supertest (SQLite test DB) | 3 | 30 / 30 | Passed |
| **Frontend SPA (`frontend/`)** | Vitest + React Testing Library (`jsdom`) | 1 | 4 / 4 | Passed |
| **Total** | | **4** | **34 / 34** | **All Passed** |

---

## Backend Test Results & Coverage (`npm run test:coverage`)

- `tests/auth.test.ts` — **12 passed**:
  - Password hashing & verification (`PasswordHasher`)
  - JWT signing & payload verification (`JwtService`)
  - `POST /api/auth/register` (standard `USER` creation, privilege-escalation guard, duplicate email `409`, validation `400`)
  - `POST /api/auth/login` (valid credentials `200`, wrong password `401`, unknown email `401`)
  - Bearer token guard & `/api/auth/me` (`401` missing/invalid token, `200` valid token)
- `tests/events.test.ts` — **9 passed**:
  - `POST /api/events` (Admin create `201`, non-admin `403`, duplicate `eventCode` `409`)
  - `GET /api/events` (Auth guard `401`, chronological upcoming events excluding past events)
  - `GET /api/events/search` (name, venue, category, date range, and price range filters)
  - `PUT /api/events/:id` & `DELETE /api/events/:id` (own `eventCode` update allowed, colliding `eventCode` `409`, non-admin `403`, delete `200` / `404`)
  - `POST /api/events/:id/add-seats` (Admin add seats `200`, non-admin `403`, invalid `0`/float counts `400`)
- `tests/bookings.test.ts` — **9 passed**:
  - `POST /api/events/:id/book` (seat decrement, booking-time `totalPrice` snapshot unaffected by later price edits, invalid ticket counts `400` leaving seats unchanged, insufficient seats `409`, past event rejection `400`, concurrent booking race-condition protection `[201, 409]`)
  - `GET /api/bookings/me` (user-scoped booking list with embedded event details)
  - `POST /api/bookings/:id/cancel` (owner cancellation restoring seats, double-cancel rejection `409`, non-owner/Admin cancellation rejected `403`, past event cancellation rejected `400`)

### V8 Coverage Summary (`backend/src`)

- **All files**: `90.14%` Statements | `82.56%` Branches | `96.00%` Functions | `90.14%` Lines
- `src/modules/event/service/event.service.ts`: `100%` Statements | `100%` Branches | `100%` Functions
- `src/modules/booking/service/booking.service.ts`: `100%` Statements | `100%` Branches | `100%` Functions
- `src/modules/event/controller/event.controller.ts`: `100%` Statements | `100%` Branches | `100%` Functions
- `src/utility/*`: `100%` Statements | `100%` Functions
- `src/security/password.hasher.ts`: `100%` Statements | `100%` Functions

---

## Frontend Test Results (`npm test`)

- `src/test/app.test.tsx` — **4 passed**:
  - `EventCard`: Enables booking for available upcoming events; disables button with `"Sold Out"` when `seatsAvailable === 0` and `"Event Started"` when `dateTime` is in the past.
  - `BookingCard`: Shows `"Cancel Booking"` only for `CONFIRMED` future bookings and hides it for `CANCELLED` or already-started events.
  - `EventsDashboardPage`: Fetches upcoming events, opens `BookTicketsModal`, books 2 tickets, and decrements displayed available seats.
  - `MyBookingsPage`: Fetches user bookings and cancels a confirmed booking, updating card status to `CANCELLED`.
