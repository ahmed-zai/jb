# CONTEXT.md
# University AI Attendance Management System
## Master Product, Architecture, Security, and Implementation Specification

> **Purpose:** This file is the authoritative project context and implementation contract for Codex or any coding agent working in this repository.
>
> **Instruction:** Build a complete, maintainable, secure, working application—not a mockup, disconnected UI, or collection of placeholder endpoints. Read this file fully before making changes. Inspect the existing repository first, preserve useful working code, and adapt the implementation without silently removing requirements.
>
> **Project status:** University project / MVP with production-minded engineering practices.
>
> **Important:** External integrations (university identity provider, Google Meet, email provider) require credentials, configuration, and sometimes account/plan permissions. Implement real integration adapters, setup documentation, and graceful configuration states. Never fake successful external operations.

---

# 1. Product Vision

Build a cross-platform University Attendance Management System that manages academic classes and student attendance in:

1. **Physical classrooms**, using a PC camera and a dedicated AI/computer-vision service to detect and identify enrolled students from classroom images.
2. **Online classes**, using an external video-meeting provider (Google Meet as the initial integration target, with a provider abstraction so Jitsi or another provider can be added later). The university app manages identities, enrollment authorization, meeting invitations, participation sessions, ten-minute attendance checkpoints, and reports.
3. **Academic attendance management**, allowing students to view their own attendance, teachers to view attendance for their assigned classes, and administrators to view university-wide records.

The application must be usable on common desktop and laptop operating systems and modern mobile/desktop browsers. Camera access is browser/device-dependent and must be clearly handled.

## 1.1 Core principles

- Secure by default; deny access unless explicitly authorized.
- No public self-registration.
- Human user roles are Student, Teacher, and Admin.
- Student, Teacher, and Admin are read-only for academic records and attendance evidence, except Teachers can create/manage their own meeting scheduling records within defined permissions.
- Trusted backend services perform writes to attendance data.
- AI is a separate service and never receives unrestricted database credentials or direct arbitrary database access.
- Store evidence/events separately from calculated attendance summaries.
- Use server timestamps and server-enforced rules.
- Do not claim facial recognition or periodic click confirmation proves continuous attention or identity with certainty.
- Provide clear uncertainty, privacy, consent, and manual review/alternative attendance paths.
- Keep the MVP modular and comprehensible; do not use microservices for every domain.
- Do not leave essential functions as TODOs, hardcoded fake data, mock success responses, or nonfunctional buttons.
- Build, test, and document in incremental phases; maintain a runnable application throughout development.

---

# 2. Actors and Permissions

## 2.1 Student

Students can:
- Log in using a provisioned university account.
- Log out securely.
- View their own profile and university information.
- View their own assigned courses/classes and teachers.
- View scheduled, active, and past meetings for classes in which they are enrolled.
- Open an invitation and request to join a meeting.
- Join only meetings/classes for which they are enrolled and authorized.
- View their own physical and online attendance history.
- View their own session/course attendance percentages and status breakdown.
- Complete online attendance checkpoints during an authorized meeting.
- View checkpoint history and calculation explanations.
- Enroll/register their facial template only through the approved, authenticated, consent-based enrollment workflow, if enabled.
- View privacy information and request help/alternative verification through the documented process.

Students cannot:
- Self-register an account.
- View another student's private attendance or biometric information.
- Create meetings.
- Modify attendance records, checkpoint evidence, or calculated summaries.
- Modify their academic enrollment or role.
- Bypass meeting authorization by guessing or sharing a URL.

## 2.2 Teacher

Teachers can:
- Log in using a provisioned university account.
- View their profile.
- View only their assigned classes/courses.
- View only students enrolled in their assigned classes.
- Create online meeting sessions for their assigned classes.
- Set meeting title, class, scheduled date/time, duration, provider, and meeting options supported by the provider.
- Create a meeting through the configured provider integration.
- Send invitations automatically to enrolled students.
- View meetings they own/manage.
- View participant join/leave status and attendance checkpoint summaries for their classes.
- View class and individual student attendance history for their own classes.
- Filter attendance reports by class, meeting/session, student, and date range.
- End/cancel a meeting they are authorized to manage, subject to lifecycle rules.
- See AI uncertain matches and attendance review flags, without being allowed to overwrite evidence directly.

Teachers cannot:
- Self-register.
- View other teachers' private classes or attendance unless separately authorized.
- Modify, delete, or fabricate attendance evidence or final attendance records.
- Create or edit student accounts, roles, enrollments, or face templates.
- Access administrator-only university-wide views.

## 2.3 Administrator

Admin can:
- Log in using a provisioned university account.
- Read/view all students, teachers, courses/classes, enrollments, sessions, meetings, attendance evidence, attendance summaries, and audit logs according to privacy policy.
- Search and filter university-wide data.
- View system/integration health and error/configuration states.

Admin cannot through the ordinary application UI:
- Self-register.
- Modify/delete attendance evidence or summaries.
- Modify academic records unless a separate, explicitly approved future admin-management requirement is added.
- Access plaintext passwords or raw biometric images/templates unnecessarily.

Account provisioning/import is a protected operational function (e.g. secure CLI, authorized import workflow, or university identity integration), not public signup. If an admin-only import feature is added, it must be explicitly documented, validated, audited, and kept separate from attendance record editing.

## 2.4 Internal system actors

- Backend application services: authorize and perform required writes.
- AI Attendance Service: analyze authorized image data and submit structured observations through a restricted authenticated API.
- Background worker: send emails, process meeting/checkpoint lifecycle tasks, calculate summaries, and handle retryable jobs.
- External meeting provider: video/audio and provider-specific meeting functionality.
- Email provider: invitation and account notifications.

---

# 3. Complete Functional Requirements and User Stories

All listed stories must be implemented or explicitly marked as an integration/configuration dependency in the final completion report. Do not silently omit stories.

## Epic AUTH — Authentication and Account Security

- AUTH-01: As a user, I can log in with my provisioned university email and password or configured university SSO so I can access my account.
- AUTH-02: The app resolves my role server-side and shows the correct dashboard.
- AUTH-03: I can log out and invalidate my session.
- AUTH-04: There is no public signup/registration route or API.
- AUTH-05: Only provisioned active university accounts can authenticate.
- AUTH-06: University email/domain validation is not considered proof of enrollment or staff status; provisioning or verified university identity is required.
- AUTH-07: I can use a secure password recovery flow if local-password authentication is enabled.
- AUTH-08: Authentication attempts are rate-limited and security-relevant events are logged.
- AUTH-09: The app supports secure session/token expiration and renewal.
- AUTH-10: Passwords are hashed with a modern password hashing algorithm; never stored in plaintext.
- AUTH-11: The app supports account disabled/suspended status and refuses authentication for inactive accounts.
- AUTH-12: Role and enrollment authorization are checked on the backend for every protected operation.

## Epic USER — Profiles and Account Data

- USER-01: Student can read their own profile.
- USER-02: Teacher can read their own profile.
- USER-03: Admin can read all user profiles permitted by policy.
- USER-04: Student can read their own student number/department and enrolled classes.
- USER-05: Teacher can read their assigned classes and enrolled student lists.
- USER-06: Admin can read all student and teacher profiles and academic assignments.
- USER-07: Users cannot change their own role, enrollment, or authoritative academic data.

## Epic ACADEMIC — Courses, Classes, and Enrollment

- ACAD-01: The system distinguishes Course (academic subject) from Class/Offering (teacher's course instance in a semester/year).
- ACAD-02: The system supports Teacher-to-Class assignment.
- ACAD-03: The system supports Student-to-Class enrollment.
- ACAD-04: Students can view only their own assigned classes and course information.
- ACAD-05: Teachers can view only their assigned classes and students enrolled in those classes.
- ACAD-06: Admin can view all courses, classes, teachers, and enrollments.
- ACAD-07: Enrollment status and academic year/semester are stored.
- ACAD-08: The system supports import/provisioning of initial users and academic data through a documented secure operational process (CSV/Excel import or seed command for development); no public signup.

## Epic SESSION — Academic Sessions

- SESSION-01: A class can have scheduled physical or online sessions.
- SESSION-02: A session stores class, type, start/end time, status, and attendance policy.
- SESSION-03: A teacher can view sessions for assigned classes.
- SESSION-04: A student can view sessions for enrolled classes.
- SESSION-05: Sessions have lifecycle states such as Scheduled, Active, Ended, Cancelled.
- SESSION-06: Session time and attendance intervals are stored consistently in UTC and displayed in the user's configured/local timezone.
- SESSION-07: Prevent invalid overlapping/duplicate session records where business rules require it.

## Epic FACE — Face Enrollment and Privacy

- FACE-01: The app supports an authenticated student face-enrollment flow only when the feature is enabled and required consent/legal basis has been configured.
- FACE-02: Explain purpose, data processed, retention, and available alternative attendance method before enrollment.
- FACE-03: Capture/enrollment must use a camera with explicit browser permission and a clear preview/retake/submit flow.
- FACE-04: Enrollment must validate image quality and face count; reject unsuitable enrollment images with helpful messages.
- FACE-05: Store biometric templates/embeddings securely, not unnecessary raw face photos.
- FACE-06: Restrict biometric access to the AI service and authorized enrollment/administrative workflows.
- FACE-07: Do not expose biometric template values or raw enrollment images to students, teachers, or admin dashboards.
- FACE-08: Support template deletion/retention policy and consent withdrawal workflow, subject to university policy.
- FACE-09: Record enrollment/consent status and relevant audit events without logging biometric content.
- FACE-10: Provide an alternative/manual verification route when face recognition is unavailable, uncertain, or not consented to.
- FACE-11: Face recognition must not automatically make a final punitive/academic decision from a low-confidence match; uncertain results must be flagged for review.
- FACE-12: Use a configurable confidence threshold and test/measure false acceptance and false rejection risks; do not hardcode an unexplained universal threshold.

## Epic PHYSICAL — Physical Classroom Attendance

- PHYS-01: An authorized physical class session can be started/stopped by the configured classroom operator/teacher workflow.
- PHYS-02: The first version uses a PC webcam/camera source; camera capture must be configurable and documented.
- PHYS-03: Capture images at a configurable interval; default interval is five minutes during an active session.
- PHYS-04: Camera capture must stop when session ends/cancels and must not run secretly in the background.
- PHYS-05: Show camera permission, device availability, capture status, and errors to the operator.
- PHYS-06: AI service detects faces in a captured frame.
- PHYS-07: AI service compares detected faces with authorized student templates for the session/class only.
- PHYS-08: AI service returns structured results including session ID, observation time, detected/recognized student identifiers where applicable, confidence, model/version, and uncertain/unknown result status.
- PHYS-09: AI submits observations to the backend through a restricted authenticated API; no direct database connection from AI service.
- PHYS-10: Backend validates active session, student enrollment, source, request identity, timestamps, and schema before saving.
- PHYS-11: Store individual attendance observations as immutable evidence events.
- PHYS-12: Prevent duplicate/near-duplicate observations from creating duplicate attendance evidence for the same student/session/capture.
- PHYS-13: A missed single camera frame or uncertain recognition must not automatically mark a student absent.
- PHYS-14: Attendance calculation uses a documented configurable policy based on observations/session duration, not arbitrary AI output.
- PHYS-15: Teacher can view detected, uncertain, not-yet-detected, and calculated attendance status for assigned sessions.
- PHYS-16: Provide a privacy-conscious camera capture/retention policy; avoid retaining full classroom images by default after processing unless explicitly required and approved.
- PHYS-17: Handle multiple faces, no faces, poor lighting, occlusion, camera failure, model failure, and unknown faces.
- PHYS-18: Log AI service failures and processing metadata without logging sensitive images or biometric embeddings.

## Epic MEETING — Online Meeting Creation and Provider Integration

- MEET-01: Teacher can create an online meeting for a class they are assigned to teach.
- MEET-02: Teacher sets title, class, scheduled start, duration/end, and supported meeting settings.
- MEET-03: Backend validates teacher ownership, class/session, scheduling rules, and student enrollment before creation.
- MEET-04: Meeting record is stored in the university database, independent of external provider.
- MEET-05: Initial provider adapter targets Google Meet where API/account configuration and policy permit.
- MEET-06: Use a provider abstraction/interface so another provider such as Jitsi can be added without changing attendance domain logic.
- MEET-07: Google integration must use official supported Google APIs/authentication and documented scopes; never scrape Google Meet web pages or automate private UI in an unsupported way.
- MEET-08: Do not claim that Google Meet automatically provides every required attendance signal. Confirm API capabilities, identity mapping, plan/permissions, and applicable Google Workspace terms.
- MEET-09: External provider failures must be visible and must not result in a false “meeting created” success.
- MEET-10: Store provider name, provider meeting/space identifier, meeting URL, creation status, and safe provider metadata.
- MEET-11: Meeting URL is not authorization by itself.
- MEET-12: Teacher can view, cancel, or end meetings they are authorized to manage.
- MEET-13: Student can view meeting links only for meetings/classes they are enrolled in.
- MEET-14: Students are authorized in the university app before the app grants the join workflow; provider-side access controls must be configured as far as provider capabilities allow.
- MEET-15: If the provider does not support strict university-app authorization, document the limitation and implement app-side authorization plus provider settings/identity requirements; do not falsely claim complete provider-level blocking.
- MEET-16: Keep Google OAuth/service credentials server-side and encrypted/secret-managed; never expose secrets to frontend.
- MEET-17: Provide an integration setup guide and health/configuration status.

## Epic INVITE — Email Invitations

- INV-01: After a meeting is successfully created, automatically invite all currently enrolled active students in that class.
- INV-02: Invitation contains class/session/meeting information, scheduled time/timezone, and a link to the university app's authenticated meeting page.
- INV-03: Invitation link must not grant attendance access without login and enrollment authorization.
- INV-04: Track email job status (queued, sent, failed) and support safe retries.
- INV-05: Avoid duplicate invitations from retries.
- INV-06: Use configured email provider/SMTP; never hardcode credentials.
- INV-07: Provide development email testing mode (e.g. local mail catcher) and document it.
- INV-08: Email content must be accessible, clear, and not disclose other students' information.

## Epic ONLINE — Online Join and Participation Sessions

- ONLINE-01: Student must be authenticated to join a meeting through the app.
- ONLINE-02: Backend verifies active account, enrollment, meeting lifecycle, class ownership/assignment, and allowed time window.
- ONLINE-03: Backend creates a MeetingParticipant/ParticipationSession record for an authorized join attempt.
- ONLINE-04: Record app-verified join time and leave/end time where available.
- ONLINE-05: Support provider-independent join workflow and safe redirect/opening of external provider meeting URL.
- ONLINE-06: Prevent unauthorized students from creating valid attendance sessions.
- ONLINE-07: Handle duplicate join requests idempotently.
- ONLINE-08: Handle late join, early leave, disconnection, reconnection, meeting end, cancellation, and provider outage.
- ONLINE-09: Explain in UI that app participation/checkpoints are evidence of periodic response, not proof of continuous attention.
- ONLINE-10: Do not rely on browser client events alone as authoritative proof of provider connection; document whether join/leave is app-reported or provider-verified.

## Epic CHECKPOINT — Ten-Minute Attendance Confirmation

- CHK-01: For each authorized online participation session, create checkpoint intervals at a configurable default of ten minutes.
- CHK-02: Checkpoint schedule is based on server-side session/meeting timestamps and policy, not the student's local clock.
- CHK-03: Student UI displays current checkpoint state, server-derived deadline/countdown, and confirmation action.
- CHK-04: Student can confirm only their own currently eligible checkpoint.
- CHK-05: Backend derives student identity from authenticated session, not an arbitrary student ID in request payload.
- CHK-06: Backend validates checkpoint belongs to the student's authorized participation session.
- CHK-07: Backend validates meeting/checkpoint lifecycle, open window, server deadline, and account status.
- CHK-08: Store confirmation timestamp and status.
- CHK-09: Confirmation endpoint is idempotent; repeated requests cannot create duplicate confirmations.
- CHK-10: Late confirmation is rejected or recorded separately as a review request; it must not silently change a missed checkpoint.
- CHK-11: A background worker processes expired checkpoints and marks them Missed if no valid confirmation exists.
- CHK-12: API itself enforces deadline rules even if background job has not yet run.
- CHK-13: Worker operations are idempotent and retry-safe.
- CHK-14: Student can view their own checkpoint history.
- CHK-15: Teacher can view checkpoint history for students in their own class.
- CHK-16: Admin can read university-wide checkpoint history.
- CHK-17: Cancelled meeting or future intervals are marked Cancelled, not Missed.
- CHK-18: A student joining late is not penalized for checkpoints before their authorized join time.
- CHK-19: A student leaving early is not expected to confirm checkpoints after their recorded end time, subject to configured policy.
- CHK-20: Handle network errors and reconnection without duplicate or forged confirmation.
- CHK-21: Make interval boundaries, grace period, and policy configurable and documented. Default interval is ten minutes; grace period should be explicitly defined.
- CHK-22: Do not claim checkpoint clicking proves the student is watching/attentive or physically present.

## Epic ATTENDANCE — Evidence and Final Records

- ATT-01: Store immutable physical AI observations and online checkpoint/join/leave events as evidence.
- ATT-02: Store calculated AttendanceRecord per student and academic session, with source and calculation version/policy.
- ATT-03: Final status supports Present, Partial, Absent, PendingReview, Excused, Cancelled as appropriate.
- ATT-04: Attendance calculations are deterministic, documented, tested, and configurable.
- ATT-05: Never allow AI or frontend to directly overwrite final attendance without backend validation.
- ATT-06: Recalculation is auditable and preserves original evidence.
- ATT-07: Enforce unique attendance summary per student/session as appropriate.
- ATT-08: Use transactions where multiple related records must remain consistent.
- ATT-09: Distinguish “not observed,” “missed checkpoint,” “absent,” and “uncertain” rather than treating all as the same state.
- ATT-10: Any future correction/appeal workflow must be separate, permissioned, and audited.

## Epic REPORT — Dashboards and Reports

- REP-01: Student can view their own attendance history by course, session, type, and date.
- REP-02: Student can view attendance percentages and Present/Partial/Absent/PendingReview breakdown.
- REP-03: Student can view physical observations/checkpoint history in a clear privacy-safe format.
- REP-04: Teacher can view attendance for only their assigned classes.
- REP-05: Teacher can view per-session student list, join/leave times, checkpoint totals, status, and attendance percentage.
- REP-06: Teacher can filter by class, session, student, date, and attendance status.
- REP-07: Admin can view university-wide attendance data.
- REP-08: Admin can filter by teacher, class, student, session, date, and status.
- REP-09: Support report export (CSV initially; PDF optional) with authorization and audit.
- REP-10: Report percentages use clear denominators and do not count cancelled/excused intervals incorrectly.
- REP-11: UI must explain why a status/percentage was calculated.
- REP-12: Dashboard uses real backend data, loading/error/empty states, and pagination for large lists.

## Epic AUDIT — Logging and Auditability

- AUD-01: Record security-relevant actions (login failures/success, meeting creation/cancellation, invitation dispatch, attendance calculation, AI observation submission, data export, review request).
- AUD-02: Audit logs include actor/service, action, resource identifier, timestamp, outcome, and safe metadata.
- AUD-03: Never log passwords, tokens, OAuth secrets, raw face images, or biometric embeddings.
- AUD-04: Attendance evidence and audit events are protected from ordinary user modification.
- AUD-05: Admin can read permitted audit records.
- AUD-06: Audit retention is configurable and documented.

## Epic UX — User Experience and Accessibility

- UX-01: Role-specific dashboards and navigation.
- UX-02: Responsive layout for desktop, laptop, tablet, and mobile browsers.
- UX-03: Accessible forms, keyboard navigation, visible focus, semantic controls, and adequate contrast.
- UX-04: Consistent loading, success, validation, empty, unauthorized, and error states.
- UX-05: Confirmation before destructive/irreversible actions such as cancelling a meeting.
- UX-06: Clear timezone display for scheduled sessions.
- UX-07: Camera permissions and unsupported-device errors are explained.
- UX-08: Avoid nonfunctional buttons and fake dashboard data in production paths.
- UX-09: Use a coherent modern university portal design and reusable components.
- UX-10: Do not display raw biometric data or unnecessarily sensitive information in any dashboard.

---

# 4. Technology Stack

Use this stack unless the existing repository has a strong, documented reason to preserve a different compatible choice. Avoid unnecessary dependencies.

## Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- TanStack Query (or equivalent robust server-state management)
- React Hook Form + Zod for forms/validation
- Accessible component patterns
- Browser MediaDevices API for consented camera capture where appropriate
- A typed API client shared through generated/OpenAPI types if feasible

## Backend

- Node.js LTS
- TypeScript
- Express
- REST API with OpenAPI/Swagger documentation
- Prisma ORM
- PostgreSQL
- Zod (or equivalent) for runtime request validation
- Secure authentication/session strategy
- RBAC and resource-level authorization middleware/services
- Background jobs: BullMQ + Redis when needed for reliable email/checkpoint jobs; Redis may be optional for local minimal setup but worker behavior must be documented and tested
- Structured logging
- Rate limiting and request correlation IDs

## AI Attendance Service

- Python 3.11+ (choose a supported stable version)
- FastAPI
- Pydantic
- OpenCV for camera/image handling
- A well-maintained face detection/recognition model/library selected after checking license, compatibility, and accuracy; do not assume a library is appropriate without documenting it
- Model confidence thresholds and versioning
- Structured result schemas
- Restricted service-to-service authentication
- No direct database access
- CPU-friendly default; document optional GPU acceleration without requiring it

## Integrations

- Google Meet official API adapter as initial provider when configuration and terms permit
- Provider abstraction for Jitsi or another service
- SMTP or configured email service
- University SSO via OIDC/OAuth2 if available; local provisioned-account login as fallback for university project/demo
- Local development mail catcher if useful

## Database

- PostgreSQL
- Prisma migrations
- Seed scripts for development/demo data only
- No hardcoded production users/passwords
- Use UUID primary keys where appropriate
- Foreign keys, indexes, unique constraints, and transactions

## Deployment

- Docker
- Docker Compose for local development and self-hosted demo
- Nginx or equivalent reverse proxy in deployment
- Environment-based configuration
- Health/readiness endpoints
- Cross-platform Docker setup for Linux, Windows with Docker Desktop/WSL2, and macOS
- The app must not depend on absolute host paths, a specific OS, or a developer's machine configuration
- Browser-based frontend must work on modern Chrome, Firefox, Edge, and Safari as reasonably supported; document camera/browser limitations
- Provide native development instructions for systems where Docker is unavailable, where practical

---

# 5. Architecture and Boundaries

Use a **modular monolith backend** plus a separately deployable AI service and background worker. Do not split every module into microservices.

## 5.1 High-level components

1. React frontend:
   - Student dashboard
   - Teacher dashboard
   - Admin dashboard
   - Auth screens
   - Meeting and attendance pages
   - Physical camera operator/enrollment UI

2. Express backend:
   - Authentication
   - User/profile
   - Academic data
   - Class/session
   - Meeting/provider adapter
   - Invitations/notifications
   - Online participation
   - Checkpoints
   - Physical attendance observations
   - Attendance calculation
   - Reports
   - Audit
   - Integration health/configuration

3. PostgreSQL:
   - Authoritative academic and attendance data

4. Python AI service:
   - Face enrollment processing (only authorized workflow)
   - Image/frame analysis
   - Face detection and matching
   - Structured observations
   - Model metadata and uncertain results

5. Background worker:
   - Email dispatch/retries
   - Checkpoint expiration
   - Session lifecycle tasks
   - Attendance summary calculations
   - Retryable integration jobs

6. External services:
   - Google Meet/Jitsi
   - Email
   - University SSO (optional/configurable)

## 5.2 Service boundaries

- Frontend never connects directly to PostgreSQL or AI model internals.
- AI service never has general database credentials.
- AI service submits observations to authenticated backend endpoints.
- Backend validates AI results and derives final attendance.
- External meeting provider does not become the application's source of truth for academic enrollment.
- Provider-specific meeting identifiers/URLs are stored separately from academic class/session IDs.
- External provider identity/attendance capabilities must be explicitly documented.
- Use DTOs/API contracts between services; do not share internal ORM models as public API payloads.

## 5.3 Suggested monorepo structure

Adapt existing repo if present; avoid destructive restructuring.

university-attendance/
  CONTEXT.md
  README.md
  .env.example
  .gitignore
  docker-compose.yml
  docs/
    architecture.md
    requirements.md
    user-stories.md
    use-cases.md
    database-erd.md
    api-spec.md
    security.md
    privacy-biometric-data.md
    integrations-google-meet.md
    deployment.md
    testing.md
  frontend/
    src/
      app/
      routes/
      layouts/
      components/
      features/
        auth/
        profile/
        academic/
        sessions/
        physical-attendance/
        meetings/
        online-attendance/
        checkpoints/
        reports/
        admin/
        privacy/
      services/
      hooks/
      types/
      utils/
    Dockerfile
  backend/
    src/
      config/
      middleware/
      common/
      modules/
        auth/
        users/
        students/
        teachers/
        courses/
        classes/
        enrollments/
        sessions/
        face-enrollment/
        physical-attendance/
        meetings/
        meeting-providers/
        invitations/
        online-participation/
        checkpoints/
        attendance/
        reports/
        audit/
        health/
      jobs/
      database/
      app.ts
      server.ts
    prisma/
      schema.prisma
      migrations/
      seed.ts
    Dockerfile
  ai-service/
    app/
      api/
      config/
      schemas/
      camera/
      face_detection/
      face_matching/
      enrollment/
      analysis/
      service_auth/
      main.py
    tests/
    requirements.txt
    Dockerfile
  worker/
    src/
      jobs/
      processors/
      config/
      main.ts
    Dockerfile
  infrastructure/
    nginx/
    scripts/

Use feature-oriented module boundaries and keep each module's routes/controller/service/repository/types/validation separated as the codebase grows. Do not create empty folders or excessive abstraction without real use.

---

# 6. Database Domain Model

Design and implement a normalized relational schema with appropriate constraints, indexes, and migrations. Exact naming may be adapted, but all domain concepts must exist.

## 6.1 Core entities

### User
- id (UUID)
- universityEmail (unique, normalized)
- passwordHash (nullable if SSO-only)
- role (STUDENT, TEACHER, ADMIN)
- status (ACTIVE, DISABLED, SUSPENDED)
- displayName
- createdAt
- updatedAt
- lastLoginAt (nullable)

### Student
- id
- userId (unique FK User)
- studentNumber (unique)
- department (nullable)
- academic metadata as needed

### Teacher
- id
- userId (unique FK User)
- department (nullable)
- staffNumber (nullable/unique when present)

### Course
- id
- courseCode (unique as appropriate)
- name
- description (nullable)
- department
- createdAt

### ClassOffering / Class
- id
- courseId FK
- teacherId FK
- semester
- academicYear
- section
- status

### Enrollment
- id
- studentId FK
- classId FK
- status
- enrolledAt
- unique student/class relationship as policy requires

### ClassSession
- id
- classId FK
- sessionType (PHYSICAL, ONLINE)
- title
- scheduledStartAt
- scheduledEndAt
- actualStartAt (nullable)
- actualEndAt (nullable)
- status (SCHEDULED, ACTIVE, ENDED, CANCELLED)
- attendancePolicyVersion
- createdBy
- createdAt

### FaceTemplate
- id
- studentId FK
- encrypted template/blob reference (not raw image by default)
- modelName
- modelVersion
- enrollmentStatus
- consent status/version/timestamp
- createdAt
- expiresAt/retention metadata as policy requires
- never expose template in public API response

### Meeting
- id
- classSessionId FK
- provider (GOOGLE_MEET, JITSI, OTHER)
- providerMeetingId / providerSpaceId (nullable until created)
- meetingUrl (protected/controlled API response)
- title
- createdByTeacherId FK
- providerStatus
- scheduledStartAt
- scheduledEndAt
- actualStartAt
- actualEndAt
- createdAt
- updatedAt

### MeetingParticipant / ParticipationSession
- id
- meetingId FK
- studentId FK
- appJoinAt
- providerJoinAt (nullable; only if legitimately available and verified)
- appLeaveAt (nullable)
- providerLeaveAt (nullable)
- status (ACTIVE, ENDED, DISCONNECTED, REJECTED)
- unique/idempotency strategy for repeated joins and reconnections

### AttendanceCheckpoint
- id
- participationSessionId FK
- intervalNumber
- opensAt
- deadlineAt
- confirmedAt nullable
- status (PENDING, CONFIRMED, MISSED, EXCUSED, CANCELLED)
- createdAt
- unique participationSessionId + intervalNumber

### AttendanceObservation
- id
- studentId FK nullable for unknown face
- classSessionId FK
- source (AI_PHYSICAL, ONLINE_JOIN, ONLINE_LEAVE, ONLINE_CHECKPOINT, MANUAL_REVIEW, etc.)
- eventType
- observedAt
- receivedAt
- confidence nullable
- modelName/modelVersion nullable
- externalEventId/idempotencyKey nullable
- uncertainty/review status
- safe metadata only; no raw biometric data in ordinary logs

### AttendanceRecord
- id
- studentId FK
- classSessionId FK
- finalStatus (PRESENT, PARTIAL, ABSENT, PENDING_REVIEW, EXCUSED, CANCELLED)
- attendancePercentage nullable
- expectedUnits
- completedUnits
- missedUnits
- calculationPolicyVersion
- calculatedAt
- unique studentId + classSessionId

### Invitation
- id
- meetingId FK
- studentId FK
- recipientEmail snapshot as needed
- status (QUEUED, SENT, FAILED)
- providerMessageId nullable
- attempts
- lastError safe/limited
- sentAt
- unique meetingId + studentId

### AuditLog
- id
- actorUserId nullable
- actorService nullable
- action
- resourceType
- resourceId nullable
- outcome
- timestamp
- requestId
- safe metadata
- no secrets/biometric data

### ConsentRecord / PrivacyRequest (where needed)
- id
- studentId
- consent purpose/version/status
- grantedAt/withdrawnAt
- retention/deletion request status
- audit metadata

## 6.2 Database rules

- Use foreign keys and constraints.
- Normalize data and avoid storing redundant mutable attendance data.
- Add indexes for common queries: universityEmail, studentNumber, teacher/class IDs, enrollment class/student, session time/status, meeting IDs, checkpoint deadline/status, attendance student/session/date, audit timestamp.
- Use transactions for multi-table operations.
- Enforce uniqueness/idempotency at database level where appropriate.
- Use migrations, not ad hoc production schema changes.
- Seed demo data only in development/test environments.
- Do not include production default credentials.
- Use soft-disable/account status for users; do not cascade-delete attendance history accidentally.
- Establish biometric retention/deletion rules and protect backups.

---

# 7. Attendance Policy and Calculation

Implement attendance calculation as a separate, tested domain service. Never hardcode logic into UI or AI code.

## 7.1 Physical attendance

- Default capture interval: five minutes during an active physical session.
- Each frame produces observations, not an immediate final presence/absence decision.
- Deduplicate observations.
- Use configurable confidence threshold/model version.
- Unknown or low-confidence detections remain uncertain/reviewable.
- Absence cannot be concluded from a single missed frame.
- Define a documented policy for minimum number/percentage of successful detections and expected observation windows.
- The MVP policy must be configurable and shown in docs/UI.
- Include `PENDING_REVIEW` or equivalent for uncertain cases.
- Preserve raw observation events and calculation policy version.
- Do not retain classroom images by default after analysis; configurable approved retention only.

## 7.2 Online attendance

- Default checkpoint interval: ten minutes.
- Define whether the first checkpoint starts at join time or meeting's scheduled start; default recommendation: start based on authorized actual app participation time, avoiding penalties before joining.
- Define grace period explicitly; do not silently invent it. Make it a config value and document the default.
- Each expected interval has one checkpoint.
- A checkpoint is Confirmed only if a valid backend-accepted confirmation arrives within its window.
- Expired unconfirmed checkpoints become Missed.
- Cancelled future intervals become Cancelled.
- Do not count intervals before join or after leave as expected.
- If network interruption is detected, record interruption evidence and follow a documented policy; don't automatically convert unknown connectivity into deliberate absence.
- Attendance percentage is `confirmed eligible checkpoints / eligible checkpoints * 100`, with explicit handling for zero eligible checkpoints and excused/cancelled intervals.
- Final session status thresholds must be configurable/documented (e.g. Present/Partial/Absent) and should not be represented as a universal academic policy.
- A checkpoint confirms a periodic response, not continuous attention or identity with absolute certainty.

---

# 8. API Requirements

Implement REST endpoints, consistent error format, OpenAPI documentation, request validation, pagination, and resource-level authorization.

Suggested API groupings:

## Auth
- POST `/api/auth/login`
- POST `/api/auth/logout`
- POST `/api/auth/refresh` (if token strategy requires)
- POST `/api/auth/forgot-password` (if local password recovery enabled)
- POST `/api/auth/reset-password`
- GET `/api/auth/me`

No public signup endpoint.

## Profile / Academic
- GET `/api/student/profile`
- GET `/api/student/classes`
- GET `/api/teacher/profile`
- GET `/api/teacher/classes`
- GET `/api/teacher/classes/:classId/students`
- GET `/api/admin/users`
- GET `/api/admin/students`
- GET `/api/admin/teachers`
- GET `/api/admin/classes`
- GET `/api/admin/enrollments`

## Sessions
- GET `/api/classes/:classId/sessions` (authorization scoped)
- GET `/api/sessions/:sessionId` (authorization scoped)
- Teacher session creation/update/cancel endpoints only if allowed by academic scheduling policy; validate ownership.

## Face Enrollment / Physical
- POST `/api/student/face-enrollment/start`
- POST `/api/student/face-enrollment/submit` (protected, consent/quality validation)
- DELETE `/api/student/face-enrollment` (policy-controlled deletion/withdrawal)
- POST `/api/physical-sessions/:sessionId/start`
- POST `/api/physical-sessions/:sessionId/stop`
- POST `/api/internal/ai/observations` (service-to-service only)
- GET `/api/teacher/sessions/:sessionId/physical-attendance`
- GET `/api/student/physical-attendance`

## Meetings
- POST `/api/teacher/classes/:classId/meetings`
- GET `/api/teacher/meetings`
- GET `/api/teacher/meetings/:meetingId`
- POST `/api/teacher/meetings/:meetingId/cancel`
- POST `/api/teacher/meetings/:meetingId/end`
- GET `/api/student/meetings`
- GET `/api/student/meetings/:meetingId`
- POST `/api/student/meetings/:meetingId/join`
- POST `/api/student/meetings/:meetingId/leave`
- GET `/api/teacher/meetings/:meetingId/participants`
- GET `/api/teacher/meetings/:meetingId/attendance`

## Checkpoints
- GET `/api/student/meetings/:meetingId/checkpoints`
- GET `/api/student/checkpoints/current`
- POST `/api/attendance/checkpoints/:checkpointId/confirm`
- GET `/api/student/meetings/:meetingId/attendance`
- GET `/api/teacher/meetings/:meetingId/attendance`
- GET `/api/admin/attendance`

## Reports
- GET `/api/student/attendance`
- GET `/api/teacher/attendance`
- GET `/api/admin/attendance`
- GET `/api/reports/attendance/export` (authorization-scoped)

## Health
- GET `/api/health`
- GET `/api/ready`
- Integration status endpoint restricted to appropriate roles/operations

Endpoint names may be improved, but all functionality and authorization boundaries must remain.

---

# 9. Security Requirements

Security is a first-class requirement. Implement and document at least the following.

## Authentication and sessions
- Use secure password hashing (Argon2id preferred; bcrypt with suitable cost if needed).
- Never store plaintext passwords.
- Prefer secure HttpOnly, Secure, SameSite cookies for browser sessions when architecture permits; protect cookie-based state-changing endpoints against CSRF.
- If JWT is used, short-lived access tokens, secure refresh rotation/revocation, issuer/audience validation, and safe storage; avoid persistent localStorage tokens when possible.
- Session expiration and logout invalidation.
- Rate limit login, password reset, confirmation, and sensitive endpoints.
- Prevent account enumeration in password recovery.
- Enforce university account provisioning/SSO policy.
- MFA/SSO support can be documented as future/university integration where unavailable.

## Authorization
- Enforce role-based and resource-based authorization on backend for every endpoint.
- Deny by default.
- Student can access only own records.
- Teacher can access only records for assigned classes.
- Admin is read-only on academic/attendance data.
- AI service has only its dedicated observation submission and necessary enrollment-analysis capabilities.
- Worker uses restricted service credentials.
- Never trust role, student ID, teacher ID, enrollment, meeting status, checkpoint status, confidence, or timestamp from the client without server validation.
- Prevent IDOR/BOLA by checking resource ownership/enrollment on every request.
- Protect external meeting URLs and internal service endpoints.

## Input and API
- Validate all request bodies, query parameters, path parameters, and provider callbacks.
- Use parameterized ORM/database queries.
- Limit upload size and allowed content types.
- Validate image file content, not only extension.
- Use secure CORS allowlist.
- Apply rate limits and request size limits.
- Use security headers (Helmet or equivalent).
- Use TLS/HTTPS in deployment.
- Consistent safe error responses; no stack traces/secrets to clients.
- Add request IDs and structured safe logging.
- OpenAPI docs must not expose secret values.

## Secrets and integrations
- All secrets in environment variables or secret manager.
- Provide `.env.example` with placeholders only.
- Never commit `.env`, OAuth client secrets, API keys, service-account private keys, SMTP passwords, biometric files, or real student data.
- Keep Google OAuth/service credentials server-side.
- Use least-privilege scopes and document Google API setup.
- Validate provider webhook signatures where supported.
- Protect internal AI endpoints with service authentication and, where feasible, network restrictions.
- Rotate/revoke credentials and document incident procedure.

## Biometric and privacy security
- Face data is sensitive biometric data.
- Require university approval, lawful basis/consent process, privacy notice, and applicable Moroccan data-protection review before real deployment.
- Minimize capture, storage, and access.
- Store templates encrypted at rest and protect keys separately.
- Encrypt transport.
- Do not put face images/templates in logs, analytics, public URLs, or ordinary reports.
- Define retention, deletion, backups, and consent withdrawal.
- Restrict who can enroll/renew/delete templates.
- Use human review/alternative attendance when uncertain or unavailable.
- Test model fairness/accuracy limitations and document false match/non-match risks.
- Do not use facial recognition to infer emotion, ethnicity, health, or other unrelated attributes.
- Do not claim a camera image proves liveness unless a tested liveness mechanism is implemented.

## Data and audit
- Immutable attendance evidence for ordinary users.
- Audit important actions.
- Use least privilege for database/service accounts.
- Backups must be protected and restoration tested.
- Avoid unnecessary personal data in exports.
- Provide retention policy and deletion workflow documentation.

## OWASP
- Apply OWASP Top 10 and OWASP ASVS-relevant practices.
- Add tests for authentication, authorization, input validation, session handling, and IDOR.
- Do not add vulnerable dependencies knowingly; use dependency scanning where feasible.

---

# 10. UI / UX Requirements

Build a polished, coherent, responsive university portal.

## Shared
- Login page with university branding configurable (no fake official branding).
- Role-aware navigation and dashboard.
- Profile and logout.
- Responsive desktop/tablet/mobile layout.
- Accessible forms, keyboard support, focus states, readable contrast.
- Loading skeletons/spinners, empty states, error states, success feedback.
- Pagination and search/filter for tables.
- Confirmation dialogs for cancellation and irreversible actions.
- Timezone-aware date/time display.
- Consistent design tokens, reusable components, and form validation.
- No fake metrics or hardcoded attendance in production UI.
- Any demo seed data must be clearly labeled and only loaded in development/demo.

## Student dashboard
- Own profile and class list.
- Upcoming/current/past meetings.
- Secure meeting join flow.
- Checkpoint countdown/status and confirmation action.
- Attendance history and percentages.
- Physical and online attendance breakdown.
- Privacy/face enrollment status and alternative attendance instructions.

## Teacher dashboard
- Assigned classes and students.
- Class sessions.
- Create online meeting form.
- Meeting provider configuration/error state.
- Invitation dispatch status.
- Active meeting/participant view.
- Physical AI attendance observations and uncertainty flags.
- Online checkpoint table and per-student detail.
- Reports and export.

## Admin dashboard
- University-wide read-only students, teachers, classes, meetings, and attendance.
- Search/filter/pagination.
- Attendance summaries and export.
- Audit log viewer.
- Integration/system health view with no secrets displayed.

## Physical camera UI
- Camera permission and device selection.
- Clear camera preview and active capture indicator.
- Session start/stop.
- Five-minute capture interval status.
- Processing result count and uncertain-match list.
- Error/retry behavior.
- Clear notice when camera is active.
- Never capture when session inactive or without the required permissions/consent.

## Online attendance UI
- Meeting details.
- Join external meeting button/link.
- Current checkpoint, server-based countdown, confirm button.
- Pending/confirmed/missed history.
- Clear network/meeting status.
- Do not imply the app can detect attention continuously.

---

# 11. Cross-Platform and Deployment Requirements

- Use Docker and Docker Compose so the complete system can be run on Linux, Windows (Docker Desktop/WSL2), and macOS.
- Do not depend on OS-specific file paths, shell utilities, or camera drivers without a documented adapter.
- Use relative paths and environment-based configuration.
- Use multi-stage Docker builds where useful.
- Pin compatible dependency versions and document upgrades.
- Include health checks and dependency startup handling.
- Persist PostgreSQL data using Docker volumes.
- Provide migrations and seed commands.
- Provide local development mode and container mode.
- Document camera access requirements: browser camera access generally requires HTTPS or localhost, permissions, and compatible device/browser.
- Document that a physical PC webcam can only capture what is in its field of view; the five-minute camera process is a prototype and may not reliably capture an entire classroom.
- Provide deployment instructions for a single demo server and a path to future scaling.
- Keep frontend stateless so it can be served behind Nginx or a CDN later.
- Backend should support multiple instances in the future; do not store essential shared state only in process memory.
- Use PostgreSQL as source of truth and a queue/worker for asynchronous jobs.
- Document backups, environment setup, migrations, and recovery.

---

# 12. Testing Requirements

Implement real automated tests. Do not report tests as passing unless they were actually run.

## Backend
- Unit tests for attendance calculations.
- Unit tests for checkpoint deadline/grace-period behavior.
- Unit tests for physical observation confidence/deduplication policy.
- Integration tests for database repositories/services.
- API tests for login, logout, meeting creation, student join, confirmation, reports.
- Role and resource authorization tests.
- IDOR/BOLA negative tests.
- Idempotency and duplicate event tests.
- Worker retry and expired checkpoint tests.
- Provider failure tests.
- Email invitation retry/deduplication tests.

## AI service
- Schema tests for structured observations.
- Tests for no face, multiple faces, unknown face, low confidence, malformed image, and service failure.
- Model selection/license/limitations documented.
- Keep real biometric samples out of source control and normal CI.
- Provide synthetic/mock test fixtures for API contract tests; clearly distinguish mocks from real recognition validation.

## Frontend
- Component tests for login, role dashboards, meeting join, checkpoint button, countdown/status, attendance table, error/empty states.
- End-to-end tests for main student/teacher flows where feasible.
- Ensure UI is wired to real APIs, not only mock data.

## Security / quality
- Lint, format, typecheck, test, and build scripts.
- Dependency/security scan if available.
- Validate environment configuration at startup.
- Ensure CI does not use production credentials/data.

---

# 13. Development and Codex Execution Instructions

Codex must follow this process.

## Phase 0 — Repository inspection
1. Inspect the repository, existing files, package managers, framework versions, and current implementation.
2. Identify existing working functionality and tests.
3. Read this entire CONTEXT.md.
4. Create a concise implementation plan and map existing code to requirements.
5. Do not delete or rewrite working features without explaining why.
6. If the repository is empty, initialize the proposed monorepo.

## Phase 1 — Foundation
- Establish monorepo structure.
- Configure TypeScript/Python linting, formatting, typechecking, and tests.
- Add Docker Compose, environment validation, health endpoints, PostgreSQL, and migrations.
- Add `.env.example` and safe README setup instructions.
- Implement consistent API errors and logging.

## Phase 2 — Identity and academic domain
- Implement account provisioning/seeding/import.
- Authentication, logout, password recovery if applicable.
- RBAC and resource-level authorization.
- Users, students, teachers, courses, classes, enrollments, sessions.
- Role-specific dashboards using real API data.
- Test no public signup and unauthorized access.

## Phase 3 — Attendance foundation
- Implement attendance observation, checkpoint, record, and audit models.
- Implement attendance calculation service and policy configuration.
- Add comprehensive tests.
- Build student/teacher/admin attendance views.

## Phase 4 — Online meeting integration
- Implement provider interface.
- Implement Google Meet adapter using official supported API, if configured.
- Implement meeting creation, storage, provider failure handling, and app-side authorization.
- Implement invitations/email jobs.
- Implement student join/leave workflow and participation session.
- Implement ten-minute checkpoints, server deadlines, confirmation API, expiration worker, idempotency, and reports.
- Add setup docs and integration tests.
- If credentials are unavailable, implement the adapter and tests, clearly show “integration not configured,” and never pretend external meeting creation succeeded.

## Phase 5 — Physical AI attendance
- Implement consent/privacy flow and face enrollment.
- Select and document a suitable licensed model.
- Implement camera capture workflow with configurable five-minute interval.
- Implement Python AI service and structured API.
- Implement restricted backend AI endpoint.
- Implement observation validation, deduplication, uncertainty/review, and calculation.
- Build teacher camera/session dashboard.
- Test failures and privacy controls.
- Do not bypass biometric/privacy requirements to make a demo work.

## Phase 6 — Reports, admin, and UX
- Complete student/teacher/admin reports.
- Add filters, pagination, export.
- Add audit viewer and integration health.
- Polish responsive/accessibility/error/empty/loading states.
- Remove fake data from production code paths.

## Phase 7 — Hardening and delivery
- Run formatting, lint, typecheck, tests, and production builds.
- Fix discovered issues.
- Verify Docker Compose startup and migrations from a clean environment.
- Test end-to-end critical workflows.
- Review authorization and secrets handling.
- Update README and docs.
- Provide a final requirement coverage matrix listing each story as implemented, tested, integration-dependent, or not implemented—with honest explanation.
- Provide run commands, environment variables, provider setup steps, demo account provisioning instructions, known limitations, and next steps.

## General agent rules
- Work in small, coherent increments and keep the app runnable.
- Before each major phase, summarize intended changes and relevant assumptions.
- Do not ask the user to paste secrets into chat or commit them.
- If a key decision is missing, choose a safe, configurable default, document it, and proceed unless it risks irreversible data/security/privacy behavior.
- Ask for clarification when external credentials, legal/consent policy, or an essential product rule cannot safely be assumed.
- Never use a mock as a hidden replacement for a required integration. Mocks are allowed in tests and clearly labeled demo mode only.
- Never claim complete Google Meet integration without testing against actual configured credentials and documenting required permissions.
- Never claim real face recognition accuracy based only on mocked test results.
- Never generate fake attendance or production users.
- Do not make AI-generated attendance decisions final without backend policy validation.
- Do not expose sensitive biometric data or secrets in UI/logs.
- Keep code modular, typed, documented, and testable.
- Avoid huge one-shot file generation; use incremental implementation and inspect files after writing.
- Maintain a TODO list for genuine remaining work and report it transparently.

---

# 14. Environment Configuration

Create `.env.example` containing placeholders and explanations, not real secrets. Include values as applicable:

- NODE_ENV
- FRONTEND_URL
- BACKEND_URL
- API_PORT
- DATABASE_URL
- SESSION_SECRET / JWT secrets (depending on chosen auth design)
- COOKIE_SECURE
- CORS_ALLOWED_ORIGINS
- REDIS_URL (if worker queue is enabled)
- AI_SERVICE_URL
- AI_SERVICE_TOKEN
- AI_MODEL_NAME
- AI_MODEL_VERSION
- AI_CONFIDENCE_THRESHOLD
- PHYSICAL_CAPTURE_INTERVAL_SECONDS (default 300)
- ONLINE_CHECKPOINT_INTERVAL_SECONDS (default 600)
- ONLINE_CHECKPOINT_GRACE_SECONDS (explicit configurable policy)
- ATTENDANCE_POLICY_VERSION
- EMAIL_PROVIDER
- SMTP_HOST
- SMTP_PORT
- SMTP_USER
- SMTP_PASSWORD
- EMAIL_FROM
- GOOGLE_OAUTH_CLIENT_ID
- GOOGLE_OAUTH_CLIENT_SECRET
- GOOGLE_REDIRECT_URI
- GOOGLE_WORKSPACE/DELEGATED_AUTH_CONFIG (only if applicable)
- MEETING_PROVIDER (GOOGLE_MEET or JITSI)
- JITSI_BASE_URL (if applicable)
- BIOMETRIC_ENCRYPTION_KEY / key-management reference (never commit actual key)
- BIOMETRIC_RETENTION_DAYS or policy reference
- LOG_LEVEL

Validate required configuration at startup and display safe, actionable errors. Never display secret values.

---

# 15. Definition of Done

The application is not considered complete until:

- All three roles can authenticate with provisioned accounts.
- No public signup exists.
- Role-specific dashboards use real persisted data.
- Students can see only their own data and enrolled classes.
- Teachers can see only their assigned classes and students.
- Admin can read university-wide data but cannot edit attendance evidence.
- Academic entities and enrollment are persisted with valid relationships.
- Physical session camera capture can run at the configured five-minute interval when enabled.
- AI service produces structured observations through a restricted API and has no general database access.
- Uncertain face matches are flagged and not blindly marked as confirmed.
- Physical attendance is calculated by documented backend rules.
- Teacher can create an online meeting for an assigned class.
- Meeting integration works with configured provider credentials or clearly reports it is not configured.
- Invitations are sent to enrolled students through configured email service, with retry/status handling.
- Student meeting join requires authentication and enrollment authorization.
- Online participation session is stored.
- Ten-minute checkpoints are created and confirmed through backend-validated endpoints.
- Missed checkpoints are processed safely and idempotently.
- Student, teacher, and admin attendance reports respect their permissions.
- Attendance evidence and final summaries are separated.
- Security, privacy, audit, and biometric retention documentation exists.
- Docker Compose starts the application on supported host platforms.
- Migrations, seed/demo provisioning, tests, and build instructions work from a clean checkout.
- Tests are run and results reported honestly.
- README and integration setup docs are complete.
- A requirement coverage matrix is included in the final Codex report.
- Any incomplete, external-credential-dependent, or legally blocked functionality is explicitly identified.

---

# 16. Final Instruction to Codex

Build the system described in this file as a cohesive application. Prioritize correctness, security, maintainability, and complete workflows over superficial UI breadth.

Start by inspecting the repository and preparing a phased implementation plan. Then implement the phases incrementally, running tests and builds after each meaningful milestone. Do not stop after generating a plan or frontend. Do not claim completion while essential requirements remain unimplemented.

At the end, provide:
1. Architecture and module summary.
2. Implemented feature list mapped to user stories.
3. Database migration and seed instructions.
4. Local and Docker run instructions for Linux, Windows, and macOS.
5. Environment variables and integration setup instructions.
6. Test/build commands and actual results.
7. Demo account provisioning instructions without production default passwords.
8. Security/privacy decisions and limitations.
9. Google Meet/provider integration status and required permissions.
10. AI model, license, setup, and validation limitations.
11. Known incomplete items and a prioritized next-step list.
