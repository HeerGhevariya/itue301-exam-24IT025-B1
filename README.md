# MediSlot Clinic Appointment Booking System

ITUE301 · Set B

## Project structure

```text
.
├── frontend/
├── backend/
├── README.md
└── .env.example
```

## Setup and run

### MongoDB and environment

1. Start a local MongoDB server or create a MongoDB Atlas cluster.
2. Copy the repository-root `.env.example` to `.env` in the repository root.
3. Set `MONGO_URI`, `JWT_SECRET`, `PORT`, and `VITE_API_URL` in the root `.env`. The backend reads the server settings, while Vite exposes only `VITE_API_URL` to the frontend. Never commit the real `.env`.

### Backend

From `backend/`, install dependencies and start the API:

```bash
npm install
npm start
```

The backend reads the shared root `.env`. To add the sample doctors and doctor login, set
`DOCTOR_SEED_EMAIL` and `DOCTOR_SEED_PASSWORD` there (the `.env.example` values are
development examples), then run:

```bash
cd backend
npm run seed
```

The seed script upserts three doctor profiles and one linked `doctor` user, hashing the password with
bcrypt. Seeded doctors have a ₹1,000 in-person fee (₹800 for video visits); rerun the seed script to
update existing seeded profiles. One seeded doctor is unavailable. It does not insert appointments.
MongoDB creates the `users`, `doctors`, and
`appointments` collections when Mongoose first writes documents; creating an appointment
through `POST /api/v1/appointments` is the way to demonstrate a real booking.

To verify in MongoDB Compass, connect with the same `MONGO_URI`, refresh the database
after seeding, and check `doctors` for three records and one unavailable doctor. Check
`users` for the configured doctor email and `role: "doctor"`; its password is stored as a
bcrypt hash. After booking through the API, refresh `appointments` to see the saved
appointment document, including its generated `appointmentNo`.

### Admin access

Registration creates patient accounts only. To grant admin access, register the account and
change its `users.role` to `admin` in the MongoDB database configured by `MONGO_URI`; then log
in again to receive an admin token. Admin tokens can use all existing protected API operations,
view all appointments through either appointment-list endpoint, cancel or advance any
appointment while still following appointment status rules, and change any doctor's availability.
For admin bookings on behalf of a patient, include that patient's MongoDB user ID as `patientId`
in the booking request. The frontend gives admins access to the Doctor panel as well. Patient
and doctor accounts retain their existing access restrictions.

Doctors can view their own patient bookings at `GET /api/v1/appointments/doctor`.
The API links an unlinked doctor account to its uniquely matching doctor profile and
includes older bookings that stored the doctor user ID instead of the doctor profile ID.
Appointment fees are calculated from the doctor's configured consultation fee (video
visits are 80% of the in-person fee); legacy bookings with a missing or zero fee are
repaired from the linked doctor's configured rate when appointment lists are loaded.

### Appointment validation and error responses

Appointment dates are stored at midnight UTC. A doctor can have only one non-cancelled
appointment for a given date and time slot; cancelling a booking releases that slot.
Video visits cost 80% of the doctor's consultation fee, calculated by the API.

Database errors are returned as JSON rather than raw Mongoose errors. For example, an
invalid schema value returns HTTP 400 with a message list:

```json
{
  "success": false,
  "message": "Validation failed.",
  "errors": ["Path `phone` is invalid (12345)."]
}
```

Duplicate keys return HTTP 409, and invalid MongoDB ObjectIds return HTTP 400.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Richardson maturity level

The API reaches Level 2: it models doctors and appointments as resources and uses HTTP methods and status codes.
It does not expose hypermedia controls (HATEOAS), so it does not reach Level 3.

## Production bundle-size measurements

Measured with `npm --prefix frontend run build`, using the same source once with
`DoctorPanel` eagerly imported and once with the lazy route enabled.

| Build | Main JS bundle | DoctorPanel chunk |
| --- | ---: | ---: |
| Before lazy loading | 256.63 kB (80.27 kB gzip) | Included in main bundle |
| After lazy loading | 257.84 kB (80.92 kB gzip) | 0.79 kB (0.38 kB gzip) |

The doctor panel is emitted as a separate chunk and is requested only when its
route renders. Since the panel is currently a small placeholder, the lazy-loading
runtime slightly increases the main bundle by 1.21 kB (0.65 kB gzip) rather than
reducing its measured size.

## Doctor cache response-time measurements

Record each request's Postman response time for `GET /api/v1/doctors`, with the response
headers `X-Cache` and `X-Response-Time-Ms` confirming cache status and server processing
time. Replace the pending entries with the three Postman-measured timings before submitting.

| Request | Cache status | Response time (ms) |
| --- | --- | ---: |
| Doctor list 1 | MISS | Pending Postman measurement |
| Doctor list 2 | MISS | Pending Postman measurement |
| Doctor list 3 | MISS | Pending Postman measurement |
| **MISS average** |  | **Pending Postman measurement** |
| Doctor list 1 | HIT | Pending Postman measurement |
| Doctor list 2 | HIT | Pending Postman measurement |
| Doctor list 3 | HIT | Pending Postman measurement |
| **HIT average** |  | **Pending Postman measurement** |

The HIT average should be lower because those requests avoid the MongoDB query.

## Event-driven reminder evidence

After a successful `POST /api/v1/appointments`, the API emits `appointment-booked` and
returns without waiting for the two-second simulated SMS reminder. Capture the server
console and include the actual `[POST] [/api/v1/appointments] [201] [...]` requestLogger
line before the matching `[REMINDER] done ...` line as submission evidence.

## Scaling analysis

- With three instances, local `node-cache` copies can become stale or inconsistent; use shared Redis and invalidate the shared key.
- An in-process EventEmitter only reaches its own instance; use a durable shared broker/queue for reminders.
- Two instances can pass the slot-clash query at once; enforce booking atomically with a database uniqueness/transaction strategy.
- Shared cache/queue services and database-enforced invariants keep API instances stateless and interchangeable.

## PDF report and evidence

Submit `[RollNo]_SetB_Report.pdf` through the faculty Google Form. Include the required
screenshots as evidence; do not report measurements or results that have not been captured.
