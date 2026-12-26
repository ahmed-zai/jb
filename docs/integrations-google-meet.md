# Google Meet integration status

No Google Meet adapter is implemented. The API returns a clear 503 configuration error for meeting creation, and students cannot join a meeting without a provider-created record and URL. Credentials alone do not activate the integration.

Implement through an official supported Google API with server-side OAuth or approved Workspace delegation, documented least-privilege scopes, verified account/plan permissions, safe provider metadata, and explicit handling of API limits. Confirm which attendance and identity signals are actually available. University-app enrollment authorization remains authoritative; a URL alone is not authorization.
