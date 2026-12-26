# CareSync Backend

## Application overview

CareSync is a modular Express API built with TypeScript, MongoDB, and Mongoose. It supports authentication, doctor and department discovery, booking, payments, reviews, analytics, the AI assistant, support requests, and profile management.

## Project links

- **Live site:** [caresync-healthcare.vercel.app](https://caresync-healthcare.vercel.app)
- **Backend:** [care-sync-a10-backend.vercel.app](https://care-sync-a10-backend.vercel.app)
- **Frontend repository:** [mdraju116/CareSync-A10](https://github.com/mdraju116/CareSync-A10)
- **Backend repository:** [mdraju116/CareSync-A10-backend](https://github.com/mdraju116/CareSync-A10-backend)

## API routes

All routes are under `/api`. Authenticated requests use the `caresync_session` HttpOnly cookie. Browser requests must include credentials and come from an origin listed in `CLIENT_URLS` (or the legacy `CLIENT_URL`).

| Area | Routes | Access |
| --- | --- | --- |
| Health | `GET /health` | Public |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/me`, `POST /auth/logout` | Public/session |
| Users | `GET /users/me`, `PATCH /users/me`, `POST /users/me/avatar`, paginated `GET /users/admin`, `PATCH /users/:userId/admin` | Signed-in user; admin management routes require Admin |
| Departments | `GET /departments`, `GET /departments/:departmentId`, department `POST`/`PATCH`/`DELETE` | Reads public; writes Admin |
| Doctors | `GET /doctors`, `GET /doctors/:doctorId`, operator `GET /doctors/me`, `POST /doctors/me`, `PATCH /doctors/me`, admin applications/status/verification routes | Public, Operator, or Admin by route |
| Slots | `GET /slots`, `GET /slots/me`, slot `POST`/`PATCH`/`DELETE` | Reads public; management Operator |
| Appointments | booking, patient upcoming/completed, operator queue, cancellation, progress, attendance, consultation, prescriptions, and video start/access/end | Patient/Operator/Admin by route; video restricted to the appointment patient and assigned doctor |
| Payments | `POST /payments/initiate`, patient `GET /payments/my`, paginated admin `GET /payments/admin`, `GET` or `POST /payments/callback/:kind` | Patient/admin by route; gateway callbacks public and validated server-side |
| Analytics | `GET /analytics/operator`, `GET /analytics/admin` | Operator, Admin |
| Reviews | `POST /reviews`, `GET /reviews`, `GET /reviews/my`, `GET /reviews/doctor/:doctorId`, admin `GET /reviews/admin/requests`, `PATCH /reviews/admin/:reviewId/status` | Patient submission/history; public lists approved reviews; moderation requires Admin |
| AI | `POST /ai/chat` | Public, rate limited |
| Contact | `POST /contact`, paginated `GET /contact/admin`, `PATCH /contact/admin/:ticketId/close` | Submission public and rate limited; inbox actions require Admin |

## Project structure

```text
caresync-backend/
|-- documentation/           # Assignment brief and development plans
|-- src/
|   |-- config/              # Environment and database setup
|   |-- middlewares/         # Request, database, rate-limit, and error middleware
|   |-- modules/             # Feature API modules
|   |   |-- ai/              # AI chat and directory suggestions
|   |   |-- analytics/       # Operator and admin analytics
|   |   |-- appointments/    # Booking and consultation workflows
|   |   |-- auth/            # Login, registration, sessions, and role checks
|   |   |-- contact/         # Support ticket submission and administration
|   |   |-- departments/     # Department directory and admin management
|   |   |-- doctors/         # Doctor profiles, applications, and verification
|   |   |-- payments/        # SSLCommerz checkout and payment records
|   |   |-- prescriptions/   # Prescription model
|   |   |-- reviews/         # Patient reviews and moderation
|   |   |-- slots/           # Doctor availability and booking slots
|   |   `-- users/           # Profiles, avatars, and admin user management
|   |-- types/               # Express request type extensions
|   |-- utils/               # API responses, errors, and async handler
|   |-- app.ts               # Express app and API route mounting
|   `-- server.ts            # Database startup and HTTP server
|-- .postman/                # Postman collection resources
|-- .env.example             # Environment variable template
|-- agent.md                 # Backend contribution instructions
|-- index.ts                 # Package entry point
|-- package.json
|-- package-lock.json
|-- tsconfig.json
`-- README.md
```

Each feature module keeps its routes, controllers, services, validation, and models together where applicable.

## Requirements

- Node.js 22 or newer
- MongoDB (MongoDB Atlas is recommended; payment callback updates use transactions)
- A Gemini API key for `/api/ai/chat`
- An ImgBB API key for avatar uploads
- SSLCommerz sandbox credentials for payment flows

## Setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` and a `JWT_SECRET` with at least 32 characters.
4. Set `CLIENT_URL` to the exact frontend origin, such as `http://localhost:3000`.
5. Add optional service keys for Gemini and ImgBB when using those features.
6. For local SSLCommerz callbacks, set `API_BASE_URL` to a public HTTPS tunnel that forwards to the backend. A gateway cannot call a developer machine's `localhost` URL.
7. Start with `npm run dev`; run `npm run build` for the production TypeScript build and `npm start` to launch `dist/server.js`.

The server connects to MongoDB and seeds the initial admin (when all three `INITIAL_ADMIN_*` values are set) before listening. Never commit `.env` or provider credentials.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string |
| `MONGODB_DB_NAME` | No | Database name; defaults to `caresync_db` |
| `PORT` | No | HTTP port; defaults to `5000` |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `CLIENT_URLS` | No | Comma-separated allowed credentialed browser origins, such as local and deployed frontend URLs; takes precedence over `CLIENT_URL` |
| `CLIENT_URL` | No | Single-origin compatibility setting; defaults to `http://localhost:3000` |
| `JWT_SECRET` | Yes | CareSync session signing secret, minimum 32 characters |
| `JWT_EXPIRES_IN` | No | JWT lifetime; defaults to `7d` |
| `GOOGLE_CLIENT_ID` | No | Enables backend Google ID token verification |
| `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` | No | Set all three together to seed the first admin |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD` | For payments | SSLCommerz credentials |
| `SSLCOMMERZ_IS_LIVE` | No | Set `false` for sandbox; only set `true` for an intentionally live store |
| `API_BASE_URL` | For callbacks | Public base URL used to register SSLCommerz callbacks |
| `GEMINI_API_KEY` | For AI | Gemini API key; kept server-side |
| `GEMINI_MODEL` | No | Gemini model; defaults to `gemini-3.5-flash-lite` |
| `IMGBB_API_KEY` | For uploads | ImgBB API key; kept server-side |
| `JAAS_APP_ID`, `JAAS_API_KEY_ID`, `JAAS_PRIVATE_KEY` | For video | JaaS App ID, matching API key ID (full `AppID/keyId` or key ID suffix), and RSA private key PEM; keep all values on the backend |

## API behavior and contracts

### Directory and analytics

The public `GET /api/departments` response includes `doctorCount`, counting approved doctors whose accounts are active.

The admin analytics response includes `totalAppointments` (all records), `activeAppointments` (Pending, Confirmed, or In-Progress), `completedAppointments`, `cancelledAppointments`, and `paidAppointmentsByDoctor` (the verified paid appointment count for each doctor).

The authenticated operator `GET /api/doctors/me` response includes `doctorId`. The doctor Reviews page uses that ID with `GET /api/reviews/doctor/:doctorId`, which returns only approved reviews for the verified doctor profile.

### Prescriptions

Doctors can issue up to two prescriptions per appointment with `POST /api/appointments/:appointmentId/prescription`, during an active or completed consultation. Each prescription contains 1–30 medicines. `GET /api/appointments/:appointmentId/prescription` returns all prescriptions for an appointment to its patient, owning doctor, or an admin. The backend removes the legacy unique-per-appointment index at startup so the two-prescription limit can be enforced by the service.

### Consultation notes and attachments

Doctor consultation notes are saved through `PATCH /api/appointments/:appointmentId/consultation`. Doctors can upload PDF, JPG, JPEG, and PNG attachments up to 4 MiB each with `POST /api/appointments/:appointmentId/consultation/attachments`, download them with the matching `GET` route, and remove them with the matching `DELETE` route. All file routes require the owning Operator session; files are stored in MongoDB GridFS. Patient appointment responses omit consultation notes and attachment metadata.

### Video consultations

Video consultations use `POST /api/appointments/:appointmentId/video/start` (assigned Operator), `POST /api/appointments/:appointmentId/video/access` (assigned Operator or patient), and `POST /api/appointments/:appointmentId/video/end` (assigned Operator). Video access requires a verified `Paid` payment, an `Online` slot, and a `Confirmed` or `In-Progress` appointment. The doctor starts the consultation, which moves a confirmed appointment to `In-Progress`; ending destroys the JaaS conference and closes video access without completing the appointment. Participant tokens are short-lived, room-scoped, and signed only by the backend. Appointment lists omit the room name.

### Appointment and payment lifecycle

Patients can list their cancelled, previously paid appointments with `GET /api/appointments/my/cancelled` and cancel their own confirmed appointments with `PATCH /api/appointments/:appointmentId/cancel`. Cancellation releases the booked slot but does not issue a payment refund. Returning from SSLCommerz checkout calls the authenticated patient route `POST /api/payments/:appointmentId/abandon`, which atomically cancels only a pending unpaid checkout and releases its slot. Unpaid pending bookings and unpaid checkout cancellations are omitted from patient appointment lists. The operator queue (`GET /api/appointments/operator/queue`) includes confirmed, in-progress, and completed visits; Pending bookings are excluded. Doctor analytics exclude unpaid Pending bookings and unpaid checkout cancellations from appointment totals and monthly counts, while retaining paid cancellations. Patient and doctor payment histories show paid and failed transactions; pending and cancelled checkout attempts are hidden. Failed transactions are shown as “Payment failed.”

### Reviews

Patients can submit one 1–5 star review per completed appointment. `GET /api/reviews/my` returns appointment IDs already reviewed; public review listings are paginated.

### Admin privacy and permissions

Admin user updates return only public account fields. An admin cannot change their own role or active status, and the last active admin cannot be demoted or suspended. Admin payment listings omit gateway session secrets.

### Profile and avatar requests

Update only the editable profile fields:

```json
{
  "name": "A Patient",
  "phone": "+8801700000000"
}
```

Upload an avatar as a PNG, JPEG, or WebP data URL. The decoded image limit is 4 MB; the backend validates the encoded image signature before sending it to ImgBB.

```json
{
  "image": "data:image/png;base64,iVBORw0KGgo..."
}
```

The API stores only the returned HTTPS image URL on the user's profile. The ImgBB credential is never sent to the browser.

## Payment and AI notes

- Payment session creation returns the SSLCommerz `gatewayUrl`; redirect the browser there. Do not open callback URLs manually. SSLCommerz must be able to reach the configured callback base URL, and successful payments are validated with the gateway before confirming an appointment.
- AI requests accept a `messages` array containing `user` and `model` turns. The API returns an answer, directory suggestions, and a medical disclaimer. It does not diagnose or prescribe.
- Missing optional provider keys leave their feature unavailable and return a configuration response.

## Development checks

Run `npm run build` to type-check and compile the project. Manual API checks should cover authorization and ownership, booking/payment transitions, provider errors, rate limits, profile validation, and image upload behavior.
