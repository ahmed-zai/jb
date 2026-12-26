# Biometric privacy status

Face enrollment, image processing, matching, and template persistence are disabled. No raw image or embedding is stored. A FastAPI boundary exists without database credentials and requires a service token, but its observation route is not connected to the backend.

Before enabling any biometric feature: obtain institutional approval and applicable Moroccan data-protection review; document lawful basis, consent, alternative attendance, retention/deletion and backup handling; select and license a model; encrypt templates with separately managed keys; validate quality, false acceptance/rejection, fairness limitations, and operator review; and avoid retaining classroom frames by default. A face result must remain evidence and uncertain matches require review.
