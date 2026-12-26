# Google Meet integration status

Teachers can schedule an online class event by attaching an existing HTTPS Google Meet URL. The app checks teacher ownership, stores the event and link, and exposes it only to enrolled students. Students must join through the app authorization workflow. The app does not create or verify the room inside Google, and it does not send email invitations. Automated Google Meet creation is not implemented; credentials alone do not activate it.

Implement through an official supported Google API with server-side OAuth or approved Workspace delegation, documented least-privilege scopes, verified account/plan permissions, safe provider metadata, and explicit handling of API limits. Confirm which attendance and identity signals are actually available. University-app enrollment authorization remains authoritative; a URL alone is not authorization.
