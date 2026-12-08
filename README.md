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
2. Copy `.env.example` to `backend/.env`.
3. Set `MONGO_URI`, `JWT_SECRET`, and `PORT` in `backend/.env`. Never commit the real `.env`.

### Backend

The backend must be started from `backend/` with `node server.js` (or `npm start`).
Add the server entry point and start script as part of the backend implementation.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API Richardson maturity level

Record the implemented API's Richardson Maturity Model level and supporting evidence here.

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
