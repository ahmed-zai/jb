# University Attendance Management System

A security-oriented monorepo foundation for a university attendance portal. It includes a React/TypeScript browser application, Express/TypeScript API, PostgreSQL/Prisma data model, and a separately deployable FastAPI AI boundary. This is an MVP foundation; provider and biometric integrations remain disabled unless explicitly configured and implemented.

## Current capabilities

- Provisioned-account-only login (no public signup), Argon2id password verification, 12-hour revocable HttpOnly session cookie, login throttling, role checks, request IDs, safe API errors, and audit events.
- Student profile/class/attendance views; teacher-owned class/student/attendance reads; administrator read-only user, attendance, and audit views.
- Teachers can schedule an event for an assigned class and attach an existing HTTPS Google Meet link. Enrolled students see it on their dashboard and meetings page; opening it goes through the app authorization flow. The app does not create the Google room.
- Enrolled student authorization for meeting listing and join; persisted participation and ten-minute checkpoint schedule; server checked, idempotent confirmations and missed/expired handling.
- Normalized Prisma domain schema for academic records, sessions, meetings, evidence, attendance summaries, invitations, audit, and auth sessions.
- Responsive role-aware portal, real API wiring, empty/error/loading states, and evidence caveat.

## Local setup

Requirements: Node.js 22+, npm, and PostgreSQL 16+. From the repository root:

```sh
cp .env.example .env
npm install
```

Set `SESSION_SECRET` to a random value of at least 32 characters. Start PostgreSQL, then apply the checked-in initial migration and run:

```sh
npm run db:migrate -w backend
npm run dev
```

The web app runs at http://localhost:5173 and API at http://localhost:4000. Readiness is at `/api/ready`.

To provision student, teacher, or admin accounts, set `PROVISION_EMAIL`, `PROVISION_PASSWORD` (at least 12 characters), `PROVISION_NAME`, and `PROVISION_ROLE` in the environment. Students also need `PROVISION_STUDENT_NUMBER`; teachers need `PROVISION_STAFF_NUMBER`. Run:

```sh
npm run provision -w backend
```

Use a secure shell or secret manager, then clear the environment variables. The CLI creates one account and never logs the password. No users or passwords are embedded in source.

## Docker

Copy `.env.example` to `.env`, replace `SESSION_SECRET`, and run `docker compose up --build`. PostgreSQL data persists in a named volume. Compose runs `prisma migrate deploy` before starting the API and applies the checked-in initial schema migration. Never expose the development PostgreSQL port or use the sample local password on a public host.

Docker Desktop with WSL2 works on Windows; the same Compose commands work on macOS and Linux. Camera access requires localhost or HTTPS plus browser permission and compatible hardware.

## Environment

`.env.example` documents the supported configuration names. `DATABASE_URL`, `SESSION_SECRET`, `CORS_ALLOWED_ORIGINS`, `COOKIE_SECURE`, checkpoint interval/grace, physical capture interval, and policy version are the core settings. Google and SMTP values are reserved for adapters; setting credentials alone does not enable integrations. Secrets must remain server-side.

## Privacy and security notes

- Students and teachers cannot write academic attendance data. Teacher routes check class assignment; student routes derive student identity from the authenticated account. Admin routes are read-only.
- Session tokens are random, stored only as SHA-256 hashes, and sent in HttpOnly SameSite=Lax cookies. Production requires `COOKIE_SECURE=true` and HTTPS. Deploy frontend and API under the same site or configure trusted origins deliberately.
- Checkpoint interval defaults to 600 seconds, grace to 120 seconds, and intervals start at app-verified join time. A checkpoint is evidence of periodic response, not proof of continuous attention.
- The current online flow creates eligible interval rows up to the configured session end and marks expired pending rows missed when the student's history is requested. A scheduled worker and provider-verified join/leave events are still needed for production reliability.
- Face enrollment and recognition are disabled. Before deployment, obtain university approval and applicable Moroccan data-protection review, define consent/alternative attendance and retention, select a licensed model, encrypt template storage, validate false-match risks, and connect the AI service through a restricted backend endpoint. The AI service has no database credentials.
- No Google Meet adapter, SMTP delivery worker, SSO, password recovery, manual review workflow, physical capture operator flow, or attendance recalculation worker is implemented yet.

## Commands

- `npm run dev` — API and frontend development servers.
- `npm run typecheck` — TypeScript checks.
- `npm run build` — production builds.
- `npm run db:migrate -w backend` — apply checked-in migrations locally.
- `npm run provision -w backend` — provision one account from protected environment variables.

## Requirement status

| Area | Status | Notes |
|---|---|---|
| AUTH | Partial | Provisioned account login/logout and revocable sessions. SSO, password recovery, account import, and broader security test coverage remain. |
| USER / ACADEMIC | Partial | Read APIs and schema. Secure provisioning/import and full admin academic views remain. |
| SESSION | Partial | Schema only; scheduling/lifecycle APIs and overlap checks remain. |
| FACE / PHYSICAL | Not implemented | AI service boundary is authenticated and intentionally disabled; no face model/capture/template storage. |
| MEET / INVITE | Partial | Teachers can schedule class events and attach existing Google Meet links; app-side authorization works. Official room creation, SMTP delivery, and invitation jobs remain. |
| ONLINE / CHECKPOINT | Partial | Enrolled join authorization, participation/checkpoints, confirmation and expiration-on-read. Leave exists; worker, lifecycle/provider signals, and robust race-safe transaction handling need completion. |
| ATTENDANCE / REPORT | Partial | Read reports and normalized evidence/summary models; deterministic calculation, export, filters, pagination, and review workflow remain. |
| AUDIT | Partial | Login, join, leave, and checkpoint actions logged; complete coverage/retention controls remain. |
| UX | Partial | Responsive functional shell and live API reads; detailed workflows, accessibility audit, and full tables/forms remain. |
| DEPLOYMENT | Partial | Compose, Dockerfiles, and checked-in migration exist; clean container startup could not be verified in this workspace. |
| TESTS | Partial | Policy unit tests cover checkpoint scheduling, confirmation windows, and percentage denominator behavior. |

## Integration setup

Teachers can add an existing HTTPS `meet.google.com` link to a class event without Google API credentials. Automated room creation still needs an official Google API adapter, OAuth/Workspace configuration, supported scopes and a tested account/plan. Verify provider identity and attendance capabilities and document provider-side limits. Email invitations need a configured provider and durable worker; they are not sent by the current app.
