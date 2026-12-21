# CareSync Frontend Development Plan

## 1. Project Overview

**Project:** CareSync --- Next-Gen Telehealth & Specialist Care Booking
Platform\
**Frontend:** Next.js App Router, TypeScript, Tailwind CSS v4\
**UI:** shadcn/ui, Lucide React, Sonner\
**Architecture:** Feature-oriented App Router application\
**Development workflow:** Implement one milestone → test it → fix issues
→ commit → move to the next milestone.

The assignment requires at least **20 meaningful client-side GitHub
commits**. This plan targets exactly **20 planned frontend commits**.

**Prerequisite:** Begin frontend feature integration after the backend's
essential APIs are implemented, documented and tested. Use the actual
backend API contract rather than guessing request or response shapes.

## 2. Proposed Frontend Project Structure

``` text
caresync-client/
├── public/
│   ├── images/
│   ├── icons/
│   └── logo/
│
├── src/
│   ├── app/
│   │   ├── (public)/
│   │   │   ├── page.tsx
│   │   │   ├── doctors/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [doctorId]/page.tsx
│   │   │   ├── departments/
│   │   │   ├── about/
│   │   │   └── contact/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/
│   │   │   └── dashboard/
│   │   │       ├── patient/
│   │   │       ├── operator/
│   │   │       └── admin/
│   │   ├── ai-assistant/
│   │   ├── profile/
│   │   ├── payment/
│   │   │   ├── success/page.tsx
│   │   │   ├── fail/page.tsx
│   │   │   └── cancel/page.tsx
│   │   ├── layout.tsx
│   │   ├── globals.css
│   │   └── not-found.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── shared/
│   │   ├── forms/
│   │   └── ui/
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── doctors/
│   │   ├── departments/
│   │   ├── appointments/
│   │   ├── payments/
│   │   ├── dashboards/
│   │   ├── reviews/
│   │   ├── ai-assistant/
│   │   └── profile/
│   │
│   ├── lib/
│   │   ├── api-client.ts
│   │   ├── auth.ts
│   │   ├── utils.ts
│   │   └── constants.ts
│   │
│   ├── hooks/
│   ├── providers/
│   └── types/
│
├── .env.example
├── .gitignore
├── components.json
├── package.json
├── tsconfig.json
└── README.md
```

This is a proposed structure. Create feature folders and files when
their functionality is implemented. Keep reusable UI in `components`,
API communication in `lib`, and domain-specific UI and logic in
`features`.

## 3. Commit-by-Commit Development Plan

For every milestone:

1.  Implement only the milestone's scope.
2.  Run the application and check the browser console.
3.  Test the relevant page and interactions.
4.  Test API loading, success, empty and error states where applicable.
5.  Check responsive layouts.
6.  Review the Git diff and create the suggested commit.

### Commit 01 --- Initialize the Next.js project

**Commit message**

``` bash
chore: initialize nextjs typescript frontend
```

**Actions** - Create the Next.js App Router project. - Configure
TypeScript and Tailwind CSS v4. - Configure ESLint. - Set up `src/app`,
`src/components`, `src/lib` and `src/types`. - Add `.env.example` and
`.gitignore`. - Add the backend API base URL variable.

**Test** - Run the development server. - Verify the homepage loads. -
Run the production build.

### Commit 02 --- Configure UI foundation and shared components

**Commit message**

``` bash
feat: configure ui foundation and shared components
```

**Actions** - Configure shadcn/ui. - Configure Lucide React icons. -
Define color tokens, typography and spacing. - Configure reusable
buttons, inputs, cards, badges and dialogs. - Add reusable loading
skeletons and empty-state components.

**Test** - Render the shared components on a temporary component
showcase page or development section. - Check variants, sizes and
responsive behavior.

### Commit 03 --- Implement global layout, navbar and footer

**Commit message**

``` bash
feat: implement global layout navbar and footer
```

**Actions** - Implement root layout and fonts. - Create CareSync
branding and logo placement. - Create responsive navbar. - Add Home,
Find Specialists, Clinics & Departments, How It Works and AI Health
Assistant links. - Add Login and Register actions. - Create footer with
health disclaimer, copyright, navigation and social links.

**Test** - Test desktop and mobile navigation. - Test navigation
destinations. - Verify layout consistency across public pages.

### Commit 04 --- Build homepage hero and search

**Commit message**

``` bash
feat: build homepage hero and search section
```

**Actions** - Create animated hero section. - Add specialist search
input. - Add city/location search. - Add primary booking/search
actions. - Use realistic healthcare content.

**Test** - Test search interactions. - Verify responsive hero layout. -
Confirm search navigates to the doctor catalog with the appropriate
query.

### Commit 05 --- Integrate featured doctors and departments

**Commit message**

``` bash
feat: integrate featured doctors and departments
```

**Actions** - Fetch featured verified doctors from the backend. - Create
reusable doctor cards. - Fetch departments dynamically. - Create
department cards. - Add loading, error and empty states.

**Test** - Verify API data appears correctly. - Test failed API
requests. - Verify doctor and department links.

### Commit 06 --- Add homepage workflow, metrics and testimonials

**Commit message**

``` bash
feat: add workflow trust metrics and testimonials
```

**Actions** - Create the four-step How CareSync Works section. - Add
trust metrics. - Create patient feedback/testimonial slider. - Add
remaining homepage informational sections.

**Test** - Test slider controls. - Check section spacing and responsive
behavior. - Ensure metrics and testimonials are presented as
genuine/sample content rather than unsupported real-world claims.

### Commit 07 --- Implement doctor catalog and filters

**Commit message**

``` bash
feat: implement doctors listing and filtering page
```

**Actions** - Create the All Doctors page. - Fetch doctors from the
backend. - Add name/specialty search. - Add department filters. - Add
minimum and maximum fee filters. - Add location filters. - Add sorting
and pagination. - Add booking links.

**Test** - Test individual and combined filters. - Test sorting and
pagination. - Test loading, empty and error states.

### Commit 08 --- Implement doctor details page

**Commit message**

``` bash
feat: implement doctor profile details page
```

**Actions** - Create dynamic doctor detail route. - Display biography,
qualifications and registration details. - Display department, clinic,
ratings and consultation fee. - Display available consultation slots. -
Add appointment booking action.

**Test** - Test valid and invalid doctor IDs. - Verify details match
backend data. - Test slot display and booking navigation.

### Commit 09 --- Build authentication pages

**Commit message**

``` bash
feat: implement login and registration pages
```

**Actions** - Create login form. - Create patient registration form. -
Create doctor/operator registration form. - Add role selection. - Add
profile image URL input where appropriate. - Add client-side validation
and useful error messages. - Add Google login UI only when its backend
OAuth flow is configured.

**Test** - Test required fields. - Test password rules. - Test invalid
email and password inputs. - Verify accessible form controls.

### Commit 10 --- Integrate authentication and protected routes

**Commit message**

``` bash
feat: integrate jwt authentication and protected routes
```

**Actions** - Integrate registration and login APIs. - Implement
authentication state/provider. - Store authentication securely using the
backend's agreed HttpOnly cookie strategy. - Implement current-user
retrieval. - Implement logout. - Add role-aware route protection. -
Update navbar for authenticated users.

**Test** - Test registration and login. - Test logout. - Refresh a
private route and verify session persistence. - Test patient, operator
and admin access restrictions.

### Commit 11 --- Implement role-based dashboard layouts

**Commit message**

``` bash
feat: implement role based dashboard layouts
```

**Actions** - Create shared dashboard shell. - Create sidebar and
dashboard navigation. - Add user information and role badge. - Implement
patient, operator and admin dashboard layouts. - Add responsive sidebar
behavior.

**Test** - Test navigation for each role. - Verify users cannot access
another role's dashboard. - Check mobile dashboard layout.

### Commit 12 --- Implement patient dashboard and appointments

**Commit message**

``` bash
feat: implement patient dashboard and appointments
```

**Actions** - Create patient dashboard overview. - Fetch upcoming
appointments. - Fetch completed appointments. - Display Pending,
Confirmed, Completed and Cancelled badges. - Implement cancellation
actions. - Add loading and empty states.

**Test** - Verify patient-specific appointment data. - Test
cancellation. - Verify status changes after backend updates.

### Commit 13 --- Implement patient payment history and receipts

**Commit message**

``` bash
feat: implement patient payment history and receipts
```

**Actions** - Create payment history page/section. - Display transaction
IDs and booking references. - Display payment amount, date and status. -
Add receipt viewing/download behavior supported by the backend.

**Test** - Test paid and unpaid records. - Verify transaction details. -
Test unavailable or failed receipt cases.

### Commit 14 --- Implement operator schedule and slot management

**Commit message**

``` bash
feat: implement operator schedule and slot management
```

**Actions** - Create schedule management interface. - Add slot creation
form. - Add date, start/end time, consultation fee and mode fields. -
Add slot editing and deletion. - Display existing availability. - Show
backend validation errors for overlapping slots.

**Test** - Test slot creation, update and deletion. - Test invalid time
ranges. - Test duplicate/overlapping slot rejection.

### Commit 15 --- Implement operator patient queue and consultation management

**Commit message**

``` bash
feat: implement operator patient queue and consultation management
```

**Actions** - Display upcoming patient queue. - Display patient details
and available medical history/symptom logs. - Implement attendance
marking. - Implement appointment progress updates. - Add digital
prescription interface. - Add consultation notes and attachment
handling.

**Test** - Test queue data. - Test attendance updates. - Test status
transitions. - Test prescription and consultation note submission.

### Commit 16 --- Implement operator analytics dashboard

**Commit message**

``` bash
feat: implement operator analytics dashboard
```

**Actions** - Fetch operator analytics. - Display total appointments. -
Display total revenue. - Display monthly appointment volume. - Display
average patient ratings. - Add charts and summary cards.

**Test** - Compare UI values with backend responses. - Test empty
analytics data. - Test API errors and loading states.

### Commit 17 --- Implement admin dashboard and doctor verification

**Commit message**

``` bash
feat: implement admin dashboard and doctor verification
```

**Actions** - Create global admin overview. - Display total users and
active appointments. - Display pending doctor applications. - Show
license documents/certificates. - Implement approve/reject actions. -
Implement verification badge management. - Implement account
suspension/reactivation and role management.

**Test** - Test admin-only access. - Test approval and rejection. -
Verify updated doctor status appears correctly.

### Commit 18 --- Implement admin transaction audit

**Commit message**

``` bash
feat: implement admin transaction audit dashboard
```

**Actions** - Create transaction listing. - Display payment references
and transaction IDs. - Display amounts and payment statuses. - Add
transaction detail view. - Display global financial analytics.

**Test** - Test transaction retrieval. - Test status display. - Verify
figures against backend analytics.

### Commit 19 --- Implement AI assistant, profile and informational pages

**Commit message**

``` bash
feat: implement ai assistant profile and informational pages
```

**Actions** - Create AI health assistant chat interface. - Integrate the
backend AI endpoint. - Display health safety disclaimer. - Create About
Us page. - Create Contact page and support form. - Create My Profile
page. - Integrate profile editing and ImgBB image upload.

**Test** - Test AI chat and error handling. - Test profile retrieval and
updates. - Test image upload. - Test contact submission. - Check
responsive informational pages.

### Commit 20 --- Final frontend integration and polish

**Commit message**

``` bash
chore: finalize frontend integration and documentation
```

**Actions** - Review all page layouts. - Fix responsive issues. - Add
loading, empty and error states where missing. - Ensure toast
notifications are used instead of browser alerts. - Add metadata and
page titles. - Review direct navigation and private-route refresh
behavior. - Check API integration and environment variables. - Complete
frontend README. - Prepare deployment configuration.

**Test** - Run the production build. - Test all major user workflows. -
Test desktop, tablet and mobile layouts. - Check browser console and
network errors. - Verify private routes after refresh.

## 4. Frontend Route Plan

  Route                   Access
  ----------------------- -----------------------------------------
  `/`                     Public
  `/doctors`              Public
  `/doctors/[doctorId]`   Public
  `/departments`          Public
  `/about`                Public
  `/contact`              Public
  `/login`                Public
  `/register`             Public
  `/ai-assistant`         Patient/authenticated access as decided
  `/profile`              Authenticated
  `/dashboard/patient`    Patient
  `/dashboard/operator`   Operator
  `/dashboard/admin`      Admin
  `/payment/success`      Payment callback landing
  `/payment/fail`         Payment callback landing
  `/payment/cancel`       Payment callback landing

Final route access rules must match the backend authorization contract.

## 5. Frontend Completion Checklist

-   [ ] All 20 planned milestones implemented and committed.
-   [ ] At least 20 meaningful client-side commits.
-   [ ] Responsive public layout, navbar and footer.
-   [ ] Homepage dynamic sections integrated.
-   [ ] Doctor catalog, filters and pagination work.
-   [ ] Doctor detail and slot selection work.
-   [ ] Login and registration work.
-   [ ] Authentication persists securely after refresh.
-   [ ] Role-specific dashboards work.
-   [ ] Patient appointment and payment pages work.
-   [ ] Operator scheduling and consultation workflows work.
-   [ ] Operator analytics display backend data.
-   [ ] Admin verification and transaction audit work.
-   [ ] AI assistant, profile and contact pages work.
-   [ ] No browser `alert()`, `confirm()` or `prompt()` calls.
-   [ ] Loading, empty and error states are handled.
-   [ ] Production build succeeds.
-   [ ] Frontend README is complete.
