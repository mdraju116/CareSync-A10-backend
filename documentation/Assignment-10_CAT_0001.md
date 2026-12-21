# Assignment-10_CAT_0001

**Explanation Video:** `caresync-explanation-video.mp4`

# CareSync — Next-Gen Telehealth & Specialist Care Booking Platform

## 1. Project Overview and Discussion

### What is the Project?

CareSync is a full-stack, role-based healthcare booking and telehealth management ecosystem. It connects patients with verified medical specialists, private clinics, and diagnostic centers while providing intelligent AI-driven health triage capabilities.

### Why Should We Develop the Project?

Finding verified, specialized medical care with clear schedules and transparent pricing is a major challenge for patients. CareSync introduces a structured digital ecosystem where appointment slots are guaranteed, payments are secure, patient history is organized, and intelligent AI assists users in selecting the right medical department.

### How the System Works

**Patients (Users):**
- Search specialists by department, medical condition, location, or consultation fee.
- Book available slots.
- Consult the built-in AI Health Assistant for initial guidance.
- Complete payments via SSLCommerz/Stripe.
- Track appointment status in real time.

**Specialists & Clinic Providers (Operators):**
- Create professional profiles.
- Set daily availability slots.
- Manage upcoming consultation schedules.
- View patient lists.
- Analyze revenue statistics using MongoDB aggregation.

**Admins:**
- Review and verify doctor credentials.
- Manage platform categories/departments.
- Oversee all system bookings.
- Review platform-wide revenue analytics.

### Similar Websites / Industry References

- [Zocdoc](https://www.zocdoc.com/) — Specialist Search & Appointment Booking
- DocTime — Digital Healthcare Scheduling & Patient Care
- Medwell Solutions — Local Consultation & Diagnostics Booking Workflow

---

## 2. Mandatory Requirements to Score 100%

### GitHub Commits

- Maintain at least **20 meaningful commits** on the client-side repository.
- Maintain at least **12 meaningful commits** on the server-side repository.

### Repository README (`README.md`)

Include:
- Project name.
- Clear summary.
- Live deployment URL.
- Test credentials (Admin, Doctor/Operator, Patient).
- Local setup guide.
- Key features.

### Environment Security

Secure the following information in environment variables (`.env.local` / `.env`):

- Database connection strings.
- JWT secrets.
- Payment API keys.
- AI API keys.

### Design Standards

Maintain:
- Proper visual hierarchy.
- Harmonious color contrast.
- Balanced whitespace.
- Clear typography.
- Consistent card heights.

### Zero Lorem Ipsum & Browser Alerts

- All content must be realistic medical data.
- Never use standard browser `alert()`, `confirm()`, or `prompt()` calls.
- Use toast notifications (e.g., Sonner, React Hot Toast).

### Deployment Guidelines

- Deploy live on Vercel/Render.
- Ensure zero CORS, 404, or 504 errors on route reloads.
- Refreshing private routes must persist authentication states.

---

## 3. Layout & Page Structure

### Navbar Requirements

**Brand Identity:**
- CareSync logo with a modern healthcare icon.

**Navigation Links:**
- Home
- Find Specialists
- Clinics & Departments
- How It Works
- AI Health Assistant

**Unauthenticated State:**
- Prominent Login and Register buttons.

**Authenticated State:**
- User avatar, name, and role badge with dropdown options:
  - Dashboard (Role-Specific: Admin, Operator, Patient)
  - My Appointments / Schedule Queue
  - Profile Settings
  - Logout Button (clears session and displays toast)

### Footer Requirements

- Brand logo.
- Health disclaimer statement.
- Copyright notice.
- Quick navigation links.
- Social links featuring the modern X logo.

---

## 4. Authentication & Authorization System

**Technology:** BetterAuth / NextAuth or JWT and role-based middleware.

### Roles

- Admin
- Operator (Doctor/Clinic)
- User (Patient)

### User Registration

Required fields:
- Name
- Email
- Password
- Role Selection (Patient or Doctor/Operator)
- Profile Image URL

### User Login

- Email and Password authentication.
- OAuth (Google Login) integration.

### Password Validation

- Minimum 6 characters.
- At least one uppercase letter.
- At least one lowercase letter.

---

## 5. Home & Key Pages Requirements

### Hero Section

- Animated hero banner.
- Search bar for quick specialist lookup by specialty or city.

### Dynamic Section 1: Featured Medical Specialists

- Displays top-rated verified doctors fetched dynamically from MongoDB.

### Dynamic Section 2: Browse by Department / Specialty

Interactive category cards:
- Cardiology
- Neurology
- Pediatrics
- Dermatology
- Orthopedics
- General Medicine

### Extra Section 1: How CareSync Works

Four-step workflow:

1. Find Doctor
2. Pick Slot
3. Instant Payment
4. Get Consultation

### Extra Section 2: Trust Metrics & Patient Feedback

- Metrics banner (e.g., 10,000+ Consultations, 98.4% Satisfaction).
- Testimonial slider.

### All Doctors Page

Comprehensive catalog displaying all registered medical specialists with:
- Search.
- Department filtering.
- Pricing filters.
- Instant booking links.

### About Us Page

Highlights:
- Platform vision.
- Mission.
- Healthcare advisory team.
- Partner medical centers.
- Core clinical standards.

### Contact Page

- Contact form (Name, Email, Subject, Message).
- Support hotlines.
- Emergency helpline details.
- Interactive map.
- Support ticket submission.

### My Profile Page

User profile management interface allowing updates to:
- Personal information.
- Bio.
- Phone number.
- Avatar image upload via ImgBB API integration.

---

## 6. Dynamic Role-Based Dashboards

### 6.1. Patient Dashboard (`/dashboard/patient`)

#### My Appointments Page

View upcoming and completed consultations with appointment status badges:

- Pending
- Confirmed
- Completed
- Cancelled

#### Payment History

- Review transaction records.
- Download payment receipts.

#### Cancel Appointment

- Cancel pending appointments.
- Update the backend in real time.

### 6.2. Specialist / Operator Dashboard (`/dashboard/operator`)

#### Manage Schedule & Slots

- Create, edit, and remove consultation time slots.
- Prevent multiple slot creation at a single space of time.
- During slot creation, input fields take:
  - Date
  - Start time
  - End time
  - Consultation fee
  - Mode (In-Person/Online)
- Doctor ID, clinic affiliation, and doctor name are automatically injected from the active user session token.

#### My Patients Queue

- View detailed patient lists for scheduled slots.
- Access patient medical history/symptom logs.
- Mark attendance.
- Update appointment progress:
  - Pending → In-Progress → Completed
- Write and issue digital prescriptions.
- Attach downloadable consultation notes.

#### Analytics & Earnings

Dynamic MongoDB aggregation statistics showing:
- Total appointments.
- Revenue generated.
- Patient feedback scores.

### 6.3. Admin Dashboard (`/dashboard/admin`)

#### Doctor Verification & Management

- Review pending doctor applications.
- Inspect submitted medical license documents/certificates.
- Approve or reject doctor listings.
- Toggle specialist verification badges.
- Suspend/reactivate doctor accounts.
- Manage user roles across the platform.

#### Global Overview Analytics

Aggregation dashboard showcasing:
- Total platform revenue.
- Total users.
- Active appointments.
- Top specialties.

#### Transaction Audit

Monitor all payment records processed through SSLCommerz / Stripe.

---

## 7. Payment Integration (SSLCommerz [Recommended] / Stripe)

### Payment Flow

- Secure payment gateway connection for confirming appointment bookings.

### Sandbox Configuration

- Full setup on Node.js/Express backend and Next.js client.

### Status Handlers

Handle the following callback redirects smoothly:

- `/success`
- `/fail`
- `/cancel`

### Database Record

Save the following information in MongoDB:

- Transaction IDs.
- Booking references.
- Payment status (Paid/Unpaid).
- Timestamp.

---

## 8. AI Integration (AI Assistant)

**Technology:** Flexible AI Integration using any preferred AI SDK or provider (e.g., Google AI Studio / Gemini API SDK, OpenAI SDK, Vercel AI SDK, or Anthropic SDK) on the backend.

### Feature — CareSync AI Health Assistant

- Interactive chat interface powered by an LLM backend for patients to describe symptoms or healthcare questions.
- Provides initial health triage guidance.
- Recommends appropriate medical departments (e.g., "Based on your symptoms, consulting a Cardiologist is recommended").
- Suggests relevant specialists available on the platform.
- Includes safety disclaimers emphasizing that AI recommendations do not replace professional medical advice.

---

## 9. Technical Challenges (Mandatory 4 Requirements)

| Challenge | Topic | Implementation Details |
|---|---|---|
| Challenge 1 | MongoDB Aggregation Pipeline | Implement an analytical endpoint (`GET /api/analytics/operator`) utilizing `$match`, `$group`, and `$project` to calculate total revenue, monthly appointment volume, and average patient ratings per doctor. |
| Challenge 2 | Slot Collision & Double-Booking Prevention | Before saving a booking, verify that the requested doctor ID, date, and time slot are not already booked with a Confirmed status. Reject colliding requests with a clean error response. |
| Challenge 3 | Role-Based Token Middleware | Secure API routes (`/api/appointments`, `/api/slots`, `/api/admin/*`) using JWT. Validate user identity and reject unauthorized access attempts with 401/403 statuses. |
| Challenge 4 | Compound Query, Pagination & Filtering | Implement a backend search API for doctors supporting compound multi-field filtering (department, min/max fee, location), sorting, and server-side `.skip()` and `.limit()` pagination. |

---

## 10. Optional Requirements (For Distinction)

- **Theme Toggle:** Dark and Light mode support with persistent user preference storage.
- **Downloadable PDF Consultation Invoice:** Generate downloadable PDF receipts containing appointment details, doctor registration number, fee breakdown, and payment confirmation.
- **Saved Specialists / Wishlist:** Allow authenticated patients to bookmark preferred specialists for quick booking.

---

## 11. Recommended Tech Stack Summary

| Layer | Recommended Technology Stack |
|---|---|
| Frontend Framework | Next.js (App Router) with TypeScript [recommended] / JavaScript |
| UI Components & Styling | Tailwind CSS v4 + ShadCN UI / Hero UI / DaisyUI |
| Animations & Icons | Framer Motion / Motion, Lucide-React Icons |
| Authentication | BetterAuth (with MongoDB adapter) or JWT |
| Backend API | Express.js (Node.js) or Next.js Route Handlers / Server Actions with Modular pattern |
| Database Architecture | MongoDB Atlas |
| Payment Gateway | SSLCommerz Sandbox [recommended] / Stripe Payment API |
| AI Integration | Any AI SDK (e.g., Gemini API SDK, Vercel AI SDK, OpenAI SDK, Anthropic SDK) |
| Deployment Platform | Vercel (Frontend/Fullstack) & Render / Vercel (Backend API) |

---

## 12. What to Submit

| Item | Details |
|---|---|
| Admin Email | `admin@caresync.com` |
| Admin Password | `Admin@1234` |
| Live Site Link | https://caresync-health.vercel.app |
| GitHub Repository (Client) | Public GitHub Link |
| GitHub Repository (Server-side) | Public GitHub Link |
