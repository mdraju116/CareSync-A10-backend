# CareSync Backend Development Plan

## 1. Project Overview

**Project:** CareSync --- Next-Gen Telehealth & Specialist Care Booking
Platform\
**Backend:** Node.js, Express.js, TypeScript, MongoDB Atlas, Mongoose\
**Architecture:** Modular monolith with feature-based modules\
**Repository:** `CareSync-A10-Backend`, separate from the local
`CareSync-A10-Frontend` project and its GitHub repository\
**Session:** JWT issued in an HttpOnly cookie for password and Google
login; credentialed CORS is restricted to the configured frontend origin\
**Development workflow:** Implement one milestone → test it → fix issues
→ commit → move to the next milestone.

The assignment requires at least **12 meaningful server-side GitHub
commits**. This plan targets **15 meaningful backend commits**.


## 2. Proposed Backend Project Structure

``` text
caresync-server/
├── src/
│   ├── app.ts
│   ├── server.ts
│   │
│   ├── config/
│   │   ├── env.ts
│   │   ├── database.ts
│   │   └── sslcommerz.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   │   ├── auth.model.ts
│   │   │   ├── auth.validation.ts
│   │   │   ├── auth.service.ts
│   │   │   ├── auth.controller.ts
│   │   │   └── auth.route.ts
│   │   ├── users/
│   │   ├── doctors/
│   │   ├── departments/
│   │   ├── clinics/
│   │   ├── slots/
│   │   ├── appointments/
│   │   ├── payments/
│   │   ├── reviews/
│   │   ├── prescriptions/
│   │   ├── analytics/
│   │   ├── ai/
│   │   └── contact/
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.ts
│   │   ├── role.middleware.ts
│   │   ├── validate.middleware.ts
│   │   ├── error.middleware.ts
│   │   └── not-found.middleware.ts
│   │
│   ├── utils/
│   │   ├── ApiError.ts
│   │   ├── ApiResponse.ts
│   │   ├── asyncHandler.ts
│   │   └── token.ts
│   │
│   ├── constants/
│   ├── types/
│   └── routes/
│       └── index.ts
│
├── tests/
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Each feature module should own its model, validation, service,
controller, and route files as needed. Avoid creating empty files merely
to match the tree; add files when implementing the relevant feature.


## Installation List
1. Core Dependencies :
npm install express mongoose dotenv cors

2. Authentication & Security :
npm install bcryptjs jsonwebtoken cookie-parser helmet express-rate-limit

Google login must verify Google ID tokens on the backend using the
configured Google client ID, then issue the same CareSync JWT cookie used
by password login. Do not trust a client-supplied user identity.

3. Validation :
npm install zod

4. File Upload & AI :
npm install multer @google/genai

5. TypeScript & Development :
npm install -D typescript tsx @types/node @types/express @types/cors @types/bcryptjs @types/jsonwebtoken @types/cookie-parser @types/multer

6. Testing :
npm install -D vitest supertest @types/supertest

7. Optional :
npm install axios

### Backend environment variables

Keep these values in the backend `.env`; provide blank placeholders in
`.env.example` and never commit real credentials:

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=
CLIENT_URL=http://localhost:3000
GOOGLE_CLIENT_ID=
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
GEMINI_API_KEY=
IMGBB_API_KEY=
```

## 3. Commit-by-Commit Development Plan

For every milestone:

1.  Implement only the milestone's scope.
2.  Run the TypeScript/build checks.
3.  Test the feature using Postman and/or automated tests.
4.  Fix failures before proceeding.
5.  Review the diff and ensure secrets are excluded.
6.  Create the suggested commit.

### Commit 01 --- Initialize the backend project

**Commit message**

``` bash
chore: initialize express typescript backend
```

**Actions** - Initialize the Node.js project. - Install Express,
TypeScript and required development types. - Configure
`tsconfig.json`. - Add development, build and start scripts. - Create
`src/app.ts` and `src/server.ts`. - Add `.gitignore` and
`.env.example`. - Add a basic health-check endpoint.

**Test** - Start the development server. - Confirm the health-check
endpoint responds. - Run the initial TypeScript/build check.

### Commit 02 --- Configure MongoDB connection

**Commit message**

``` bash
feat: configure mongodb database connection
```

**Actions** - Create the MongoDB Atlas database. - Install and configure
Mongoose. - Implement the database connection utility. - Load and
validate environment variables. - Handle connection success and failure
clearly.

**Test** - Connect to the Atlas database. - Confirm the connection is
established. - Test behavior with an invalid connection string.

### Commit 03 --- Add global middleware and error handling

**Commit message**

``` bash
feat: add global middleware and error handling
```

**Actions** - Configure CORS and JSON parsing. - Add request logging. -
Implement a consistent API response format. - Create an async
error-handling utility. - Add global error and not-found middleware. -
Add reusable API error utilities.

**Test** - Test an unknown route and confirm a 404 response. - Test
malformed JSON and invalid requests. - Trigger a controlled server
error. - Verify allowed and disallowed CORS origins.

### Commit 04 --- Create user and doctor models

**Commit message**

``` bash
feat: add user and doctor database models
```

**Actions** - Create the User model. - Define roles: `Admin`,
`Operator`, and `User` (patient). - Add user profile fields. - Create
the Doctor profile model. - Add specialty, qualifications, registration
number, fees, location, clinic affiliation and verification status. -
Add required references, indexes and uniqueness constraints.

**Test** - Create sample user and doctor records. - Verify
required-field validation. - Verify unique email and doctor registration
constraints.

### Commit 05 --- Implement registration and login

**Commit message**

``` bash
feat: implement user registration and login
```

**Actions** - Implement patient registration. - Implement
doctor/operator registration. - Hash passwords using bcrypt. - Validate
passwords against assignment rules: at least six characters, one
uppercase and one lowercase letter. - Implement email/password login. -
Generate JWT access tokens and set them in an HttpOnly cookie. -
Implement Google ID-token verification and issue the same CareSync JWT
session for Google and password login. - Implement a safe initial admin
seeding process.

**Test** - Register a patient and a doctor. - Reject duplicate emails
and invalid passwords. - Login with valid credentials. - Reject
incorrect credentials. - Verify passwords are never stored in plaintext.
- Reject invalid Google ID tokens and verify valid Google login
establishes the same cookie-based JWT session.

### Commit 06 --- Implement JWT authentication and role authorization

**Commit message**

``` bash
feat: implement jwt authentication and role authorization
```

**Actions** - Implement JWT verification middleware. - Attach
authenticated user information to the request. - Implement role-based
authorization middleware. - Protect private endpoints. - Restrict admin
and operator operations. - Handle expired, missing and invalid tokens.
- Read the JWT from the HttpOnly cookie. Configure credentialed CORS for
the explicit frontend origin and configure cookie attributes for local
development and production. The browser client must use credentialed
requests; it must not read or store the JWT in JavaScript.

**Test** - Unauthenticated private request returns 401. - Authenticated
user with the wrong role receives 403. - Authorized operator and admin
requests succeed. - Test invalid and expired tokens. - Test missing,
invalid and expired cookie JWTs. - Verify allowed frontend origins can
make credentialed requests and unapproved origins cannot.

**Assignment challenge:** Technical Challenge 3 --- role-based token
middleware.

### Commit 07 --- Implement doctor and department management

**Commit message**

``` bash
feat: implement doctor and department management APIs
```

**Actions** - Create Department model and CRUD APIs. - Implement doctor
profile creation and updates. - Implement doctor list and details
endpoints. - Implement admin approval/rejection of doctor
applications. - Implement verification badge management. - Implement
doctor suspension/reactivation and role management where appropriate.

**Test** - Test department CRUD. - Create, retrieve and update doctor
profiles. - Test approval and rejection. - Confirm only authorized
admins can perform admin actions.

### Commit 08 --- Implement doctor search, filtering and pagination

**Commit message**

``` bash
feat: implement doctor search filtering and pagination
```

**Actions** - Search doctors by name and specialty. - Filter by
department. - Filter by minimum and maximum consultation fee. - Filter
by location. - Implement sorting. - Implement server-side `.skip()` and
`.limit()`. - Return pagination metadata.

**Test** - Test each filter independently. - Test multiple filters
together. - Test sorting and page navigation. - Test empty results and
invalid query values.

**Assignment challenge:** Technical Challenge 4 --- compound query,
filtering and pagination.

### Commit 09 --- Implement schedule and slot management

**Commit message**

``` bash
feat: implement doctor schedule and slot management
```

**Actions** - Create the Slot model. - Implement slot creation, update,
deletion and retrieval. - Associate slots with the authenticated
doctor. - Validate date, start time, end time, fee and consultation
mode. - Prevent overlapping slots for the same doctor. - Prevent
operators from modifying another doctor's slots.

**Test** - Create and retrieve valid slots. - Reject invalid time
ranges. - Reject overlapping slots. - Test ownership and role
restrictions.

### Commit 10 --- Implement appointment booking and collision prevention

**Commit message**

``` bash
feat: implement appointment booking and collision prevention
```

**Actions** - Create the Appointment model. - Implement appointment
booking. - Validate doctor, date and requested slot. - Check existing
confirmed bookings before accepting a booking. - Prevent double booking,
including concurrent booking attempts. - Implement appointment
cancellation. - Implement appointment status updates. - Store patient
and doctor references.

**Test** - Book an available slot. - Reject a slot already confirmed as
booked. - Test two simultaneous requests for the same slot. - Test
cancellation and status changes.

**Assignment challenge:** Technical Challenge 2 --- slot collision and
double-booking prevention.

**Implementation note:** Use an atomic database strategy or suitable
transaction/locking approach. A simple check followed by an insert can
still allow race conditions under concurrent requests.

### Commit 11 --- Implement patient and operator appointment management

**Commit message**

``` bash
feat: implement patient and operator appointment management
```

**Actions** - Add patient upcoming and completed appointment
endpoints. - Add operator appointment queue endpoint. - Add operator
patient details endpoint. - Implement attendance marking. - Implement
progress transitions: Pending → In-Progress → Completed. - Implement
digital prescription creation. - Implement consultation notes and
attachment metadata.

**Test** - Confirm patients can access only their own appointments. -
Confirm operators can access only their assigned appointments. - Test
valid and invalid status transitions. - Test prescription creation and
access control.

### Commit 12 --- Integrate SSLCommerz Sandbox

**Commit message**

``` bash
feat: integrate sslcommerz sandbox payment gateway
```

**Actions** - Create the Payment model. - Configure SSLCommerz Sandbox
credentials. - Implement payment-session initialization. - Implement
success, failure and cancellation callbacks. - Validate payment with the
gateway before marking it paid. - Store transaction ID, booking
reference, amount, status and timestamp. - Confirm the appointment only
after verified payment. - Prevent duplicate payment processing.

**Test** - Test successful sandbox payment. - Test failed and cancelled
payments. - Reject unverified callbacks. - Test repeated callback
handling and duplicate transactions.

### Commit 13 --- Implement analytics aggregation

**Commit message**

``` bash
feat: implement operator and admin analytics aggregation
```

**Actions** - Implement `GET /api/analytics/operator`. - Use MongoDB
`$match`, `$group` and `$project`. - Calculate total revenue. -
Calculate monthly appointment volume. - Calculate average patient
ratings per doctor. - Implement admin global analytics for users, active
appointments, revenue and top specialties. - Scope operator analytics to
the authenticated operator.

**Test** - Seed representative records. - Compare aggregation output
with manually calculated results. - Test empty datasets. - Confirm one
operator cannot view another operator's analytics.

**Assignment challenge:** Technical Challenge 1 --- MongoDB aggregation
pipeline.

### Commit 14 --- Implement reviews, AI assistant and support APIs

**Commit message**

``` bash
feat: implement reviews ai assistant and support APIs
```

**Actions** - Create the Review model. - Implement patient review
submission and retrieval. - Implement doctor ratings. - Integrate the
selected AI provider (Gemini). - Implement the AI health assistant
endpoint. - Return appropriate department and specialist suggestions. -
Include a clear medical safety disclaimer. - Implement contact/support
ticket submission.

**Test** - Test review submission and retrieval. - Reject invalid or
unauthorized reviews. - Test AI responses and provider failures. - Test
rate limits and malformed AI requests. - Verify the medical disclaimer
is present. - Test support ticket creation.

### Commit 15 --- Finalize profile management and backend documentation

**Commit message**

``` bash
feat: finalize profile management and backend documentation
```

**Actions** - Implement profile retrieval and updates. - Integrate ImgBB
image upload. - Validate uploaded image data and URLs. - Review route
organization and request validation. - Add automated tests for critical
business logic. - Review environment security and production build. -
Document API endpoints and setup instructions in the backend README.

**Test** - Test profile updates and image upload. - Run the complete
backend test suite. - Re-test authentication, authorization and booking
collision prevention. - Run the production build. - Verify no secrets
are tracked by Git.

## 4. Backend API Groups

Use a consistent base path, for example `/api`.

  -----------------------------------------------------------------------
  Module                              Example endpoints
  ----------------------------------- -----------------------------------
  Auth                                `POST /auth/register`,
                                      `POST /auth/login`, `GET /auth/me`

  Users                               `GET /users/me`, `PATCH /users/me`

  Doctors                             `GET /doctors`, `GET /doctors/:id`,
                                      `PATCH /doctors/:id`

  Departments                         `GET /departments`, admin CRUD
                                      routes

  Slots                               `GET /slots`, `POST /slots`,
                                      `PATCH /slots/:id`,
                                      `DELETE /slots/:id`

  Appointments                        `POST /appointments`,
                                      `GET /appointments/my`,
                                      `PATCH /appointments/:id/cancel`

  Payments                            `POST /payments/initiate`, payment
                                      callback routes

  Reviews                             `POST /reviews`,
                                      `GET /reviews/doctor/:doctorId`

  Analytics                           `GET /analytics/operator`, admin
                                      analytics route

  AI                                  `POST /ai/chat`

  Contact                             `POST /contact`
  -----------------------------------------------------------------------

These are proposed endpoint names; finalize exact routes and payloads
while implementing each module.

## 5. Backend Completion Checklist

-   [ ] All 15 planned milestones implemented and committed.
-   [ ] At least 12 meaningful server-side commits.
-   [ ] MongoDB Atlas connection works.
-   [ ] Registration and login work.
-   [ ] Google ID tokens are verified server-side and Google login issues
    the same CareSync JWT cookie session as password login.
-   [ ] JWT authentication and role authorization work.
-   [ ] Credentialed CORS and HttpOnly cookie settings support the
    separately deployed frontend without exposing JWTs to JavaScript.
-   [ ] Doctor verification and management work.
-   [ ] Compound doctor search and pagination work.
-   [ ] Slot management and collision prevention work.
-   [ ] Patient and operator appointment workflows work.
-   [ ] SSLCommerz Sandbox callbacks are verified.
-   [ ] Operator aggregation endpoint uses `$match`, `$group` and
    `$project`.
-   [ ] AI assistant and support APIs work.
-   [ ] Profile and ImgBB integration work.
-   [ ] Environment secrets are excluded from Git.
-   [ ] Production build succeeds.
-   [ ] Backend README is complete.

The optional dark/light theme, downloadable PDF consultation invoices,
and saved-specialist wishlist are frontend deliverables. Add backend API
support only where the frontend implementation requires it; do not count
them as backend milestones by default.
