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
bcrypt. One seeded doctor is unavailable. It does not insert appointments. MongoDB creates the `users`, `doctors`, and
`appointments` collections when Mongoose first writes documents; creating an appointment
through `POST /api/v1/appointments` is the way to demonstrate a real booking.

To verify in MongoDB Compass, connect with the same `MONGO_URI`, refresh the database
after seeding, and check `doctors` for three records and one unavailable doctor. Check
`users` for the configured doctor email and `role: "doctor"`; its password is stored as a
bcrypt hash. After booking through the API, refresh `appointments` to see the saved
appointment document, including its generated `appointmentNo`.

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

Fill these values from the production build output.

| Bundle | Size |
| --- | ---: |
| Main bundle | TBD |
| DoctorPanel lazy-loaded chunk | TBD |
| CSS | TBD |

## Cache response-time measurements

Fill these values from measured API requests.

| Request | Cache status | Response time |
| --- | --- | ---: |
| Doctor list | MISS | TBD |
| Doctor list | HIT | TBD |

## Scaling analysis

Document observed bottlenecks, current limits, and appropriate scaling options here.

## PDF report and evidence

Submit `[RollNo]_SetB_Report.pdf` through the faculty Google Form. Include the required
screenshots as evidence; do not report measurements or results that have not been captured.
