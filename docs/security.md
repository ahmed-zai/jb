# Security decisions

- No public signup. Accounts are provisioned through an operational process and the seed is development-only.
- Argon2id password verification; random opaque session cookie; token hash persisted; active-account check on each request; 12-hour expiration and logout revocation.
- API defaults to deny for routes without auth middleware; role and resource checks are explicit. Admin data routes are read-only.
- Helmet, allowlisted credentialed CORS, request-size limit, login and checkpoint rate limits, safe error objects, correlation IDs, and audit events are enabled.
- Production deployment must use TLS, a strong secret, secure cookies, restricted DB credentials, secret storage, backup controls, and operational monitoring. Rate limiting is currently process-local; use a shared store for multi-instance deployment.
