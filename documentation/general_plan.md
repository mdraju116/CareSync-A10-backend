# CareSync --- General Project Plan

## 1. Project Summary

**Project name:** CareSync --- Next-Gen Telehealth & Specialist Care
Booking Platform

CareSync is a role-based healthcare booking and telehealth platform
connecting patients with verified medical specialists, clinics and
diagnostic centers. Patients can discover doctors, review availability,
book consultations, pay online and use an AI health assistant for
initial guidance. Operators manage schedules and patient consultations,
while admins oversee verification, users, bookings and financial
activity.

## 2. Repositories and Commit Targets

Keep the client and server as two separate local project folders and two
separate public GitHub repositories:

- Backend: `CareSync-A10-Backend`
- Frontend: `CareSync-A10-Frontend`

Develop and document the backend API first. Start frontend integration
against the implemented, documented API contract.

  Repository          Planned commits   Assignment minimum
  ----------------- ----------------- --------------------
  Backend/server                   15                   12
  Frontend/client                  20                   20
  **Total**                    **35**               **32**

Every commit should represent a meaningful, implemented and tested
milestone. Do not create empty commits or split trivial changes solely
to inflate the count.

## 3. Technology Stack

  -----------------------------------------------------------------------
  Layer        -           Selected technology  -   Purpose
  ----------------------- ----------------------- -----------------------
  Frontend framework :     Next.js App Router      Client application and
                                                  routing

  Language :               TypeScript              Type safety

  Styling  :               Tailwind CSS v4         Responsive styling

  UI components :          shadcn/ui               Reusable interface
                                                  components

  Icons :                  Lucide React            Icons

  Notifications :          Sonner                  Toast notifications

  Backend runtime :        Node.js                 JavaScript runtime

  Backend framework :      Express.js              REST API

  Database :               MongoDB Atlas           Persistent data

  ODM :                    Mongoose                Models, queries and
                                                  aggregation

  Authentication :         JWT + bcrypt            Authentication and
                                                  password hashing

  Session transport :      HttpOnly cookie         JWT session shared by
                                                  password and Google login

  Google login :           Google ID-token          Backend verifies the
                           verification              token before issuing
                                                  the CareSync JWT cookie

  Validation :             Zod (optional)          Request and form
                                                  validation

  Payment :                SSLCommerz Sandbox      Test payment
                                                  integration

  AI :                    Gemini API              AI health assistant

  Image hosting :          ImgBB API               Profile image uploads

  API testing :            Postman                 Manual endpoint testing

  Automated testing :      A suitable TypeScript   Critical logic and
                          test runner             regression tests

  Version control :        Git and GitHub          Source control and
                                                  commits

  Frontend deployment :    Vercel                  Next.js deployment

  Backend deployment :     Render or Vercel        Express API deployment
  -----------------------------------------------------------------------

### Is Zod required?

No. The assignment does not explicitly require Zod. It is an optional
implementation choice and can be used to validate request bodies, query
parameters and form data.

## 4. Architecture

Use a **modular monolith** for the backend.

-   One Express application and one backend deployment.
-   Organize code by business feature/module.
-   Each module owns its relevant model, validation, service, controller
    and routes.
-   Share infrastructure such as middleware, configuration and
    utilities.
-   Do not introduce microservices unless a genuine requirement emerges.

Use a feature-oriented organization in the frontend:

-   `app/` for routes and layouts.
-   `features/` for domain-specific UI and logic.
-   `components/` for reusable shared UI.
-   `lib/` for API clients and utilities.
-   `providers/` for application-wide context/providers.

## 5. User Roles

  -----------------------------------------------------------------------
  Role                                Responsibilities
  ----------------------------------- -----------------------------------
  Admin                               Verify doctors, manage users and
                                      departments, oversee bookings and
                                      payments, view global analytics

  Operator                            Manage doctor profile and
                                      availability, view patient queue,
                                      manage consultations, prescriptions
                                      and earnings

  User / Patient                      Search doctors, book and cancel
                                      appointments, pay, review doctors
                                      and use the AI assistant
  -----------------------------------------------------------------------

## 6. Main Functional Modules

1.  Authentication and authorization.
2.  User and profile management.
3.  Doctor profiles and verification.
4.  Departments and clinics.
5.  Doctor search, filtering and pagination.
6.  Schedule and slot management.
7.  Appointment booking and cancellation.
8.  Patient and operator consultation workflows.
9.  Prescriptions and consultation notes.
10. SSLCommerz payments.
11. Reviews and ratings.
12. Operator and admin analytics.
13. AI health assistant.
14. Contact and support tickets.
15. Profile image uploads.

## 7. Four Mandatory Technical Challenges

These four challenges must be deliberately implemented and demonstrated.
They are not optional enhancements.

### Challenge 1 --- MongoDB aggregation pipeline

Implement:

``` http
GET /api/analytics/operator
```

Use MongoDB aggregation operators:

-   `$match`
-   `$group`
-   `$project`

Calculate:

-   Total revenue.
-   Monthly appointment volume.
-   Average patient ratings per doctor.

### Challenge 2 --- Slot collision and double-booking prevention

Before saving a booking, verify the requested doctor, date and time slot
against existing confirmed appointments.

-   Reject a conflicting booking with a clear error response.
-   Handle concurrent booking attempts safely.
-   Use an atomic database strategy or suitable transaction/locking
    approach.

### Challenge 3 --- Role-based token middleware

Secure relevant endpoints, including:

``` text
/api/appointments
/api/slots
/api/admin/*
```

-   Verify JWT identity.
-   Enforce roles.
-   Return 401 for unauthenticated requests.
-   Return 403 for authenticated users without permission.

### Challenge 4 --- Compound query, pagination and filtering

Implement a doctor search API with:

-   Department filter.
-   Minimum and maximum consultation fee.
-   Location filter.
-   Sorting.
-   Server-side `.skip()` and `.limit()` pagination.

## 8. Security and Engineering Rules

-   Store secrets only in environment variables.
-   Never commit `.env` files.
-   Keep `.env.example` free of real credentials.
-   Hash passwords with bcrypt.
-   Return the CareSync JWT in an HttpOnly cookie after password or
    Google login; verify it on protected backend routes.
-   Configure credentialed CORS to allow the deployed frontend origin.
-   Configure cookie attributes for local development and production;
    never expose the JWT to browser JavaScript.
-   Enforce role and resource ownership checks on the server.
-   Validate and sanitize incoming data.
-   Validate payment callbacks with the payment gateway before updating
    payment status.
-   Do not trust client-submitted prices, roles or payment status.
-   Avoid exposing private patient information to unauthorized users.
-   Configure production CORS for the deployed frontend origin.
-   Use meaningful API error responses.
-   Do not use browser `alert()`, `confirm()` or `prompt()`; use toast
    notifications in the frontend.

## 9. Environment Variable Planning

Actual variable names should be finalized in implementation. Example
placeholders:

### Backend `.env`

``` env
NODE_ENV=development
PORT=5000
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=
CLIENT_URL=
GOOGLE_CLIENT_ID=

SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false

GEMINI_API_KEY=
IMGBB_API_KEY=
```

### Frontend `.env.local`

``` env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

The frontend must send credentialed requests to the backend so the
browser can use the HttpOnly JWT cookie. Do not store or expose the JWT
in frontend JavaScript or a `NEXT_PUBLIC_` variable.

Only variables safe for browser exposure should use the `NEXT_PUBLIC_`
prefix. Never put private API keys or JWT secrets in frontend
environment variables.

## 10. Development and Testing Workflow

Follow this sequence for each planned commit:

1.  Review the feature requirements.
2.  Implement the smallest complete milestone.
3.  Run the server or frontend.
4.  Test expected successful behavior.
5.  Test invalid input, errors and permissions as relevant.
6.  Fix issues.
7.  Run build/type checks.
8.  Review the Git diff.
9.  Commit with a meaningful message.
10. Move to the next milestone.

### Backend testing

Use Postman for API requests and a test runner for critical business
logic.

Prioritize: - Authentication and role authorization. - Doctor search
filters and pagination. - Slot validation. - Concurrent booking
collision prevention. - Payment callback verification. - Analytics
correctness. - Patient data access restrictions.

### Frontend testing

Prioritize: - Form validation. - API integration. - Loading, empty and
error states. - Role-based navigation. - Responsive layout. -
Authentication persistence after refresh. - Appointment and payment
workflows.

## 11. Overall Development Order

### Phase 1 --- Backend

Complete the 15 milestones in `backend_plan.md`, including Google
ID-token verification and JWT-cookie session handling.

### Phase 2 --- Frontend

Complete the 20 milestones in `frontend_plan.md`.

### Phase 3 --- Full-stack integration and deployment

1.  Deploy the backend.
2.  Configure production database and environment variables.
3.  Configure CORS for the frontend domain.
4.  Deploy the frontend.
5.  Configure the production API URL.
6.  Test registration and login.
7.  Test patient booking and payment Sandbox flow.
8.  Test operator and admin workflows.
9.  Test AI assistant and profile uploads.
10. Test Google and password login, credentialed cookie requests, direct
    route navigation and private-route refresh.
11. Fix production errors.
12. Update both repository READMEs.

## 12. Assignment Submission Requirements

The assignment specifies:

-   Admin email: `admin@caresync.com`
-   Admin password: `Admin@1234`
-   Live site: `https://caresync-health.vercel.app`
-   Public client GitHub repository link.
-   Public server-side GitHub repository link.

The supplied admin credentials are assignment-provided submission
credentials. Configure them safely through an admin seed process and
change or handle them appropriately outside a public source-code
repository.

Both repository READMEs should include:

-   Project name and summary.
-   Live deployment URL.
-   Local setup instructions.
-   Environment variable guidance.
-   Key features.
-   Test credentials for Admin, Operator and Patient.
-   Relevant repository links.

## 13. Optional Features --- After Mandatory Requirements

Implement these distinction features after the required workflows work.
They are frontend deliverables and do not add backend milestones unless
the implementation needs supporting API behavior:

-   Dark/light theme with persistent preference.
-   Downloadable PDF consultation invoices containing appointment and
    payment details.
-   Saved specialists / wishlist.

Use clearly labeled demo metrics and testimonials until real platform
data and authorized patient feedback are available. Do not present
invented values or endorsements as real.

## 14. Final Completion Checklist

-   [ ] Backend has at least 12 meaningful commits (target: 15).
-   [ ] Frontend has at least 20 meaningful commits (target: 20).
-   [ ] All four technical challenges are implemented and tested.
-   [ ] Authentication and all three roles work.
-   [ ] Doctor discovery and booking work.
-   [ ] Payment Sandbox integration is verified.
-   [ ] Operator and admin analytics work.
-   [ ] AI assistant includes a medical safety disclaimer.
-   [ ] Google login verifies an ID token and establishes the CareSync
    JWT cookie session.
-   [ ] Dark/light theme, PDF invoices and saved specialists are
    implemented.
-   [ ] Demo metrics and testimonials are clearly labeled.
-   [ ] No secrets are committed.
-   [ ] Both repositories have complete READMEs.
-   [ ] Frontend and backend are deployed.
-   [ ] No CORS, 404 or 504 errors in required workflows.
-   [ ] Authentication persists when refreshing private routes.
