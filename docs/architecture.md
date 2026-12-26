# Architecture

The system is a modular monolith API backed by PostgreSQL, a stateless React frontend, and a separate AI service boundary. The browser never reaches the database or model. The current API uses Prisma for persisted domain records, opaque random session tokens stored by hash, and middleware for authentication and role checks. Resource routes additionally check the teacher's class or student's enrollment.

Online checkpoint defaults: 600 second interval, 120 second grace, schedule anchored at app-verified join. This is a configurable prototype policy, not an academic standard. Provider connection state is not verified by browser-side reporting.
