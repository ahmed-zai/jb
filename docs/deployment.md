# Deployment notes

Use Docker Compose for local/demo orchestration. The database has a named persistent volume and health check. Production requires TLS termination, private database networking, secret management, secure cookies, backups, migrations as a release step, and monitoring. Do not use the sample local DB password or expose PostgreSQL publicly. Camera permission requires HTTPS or localhost.
