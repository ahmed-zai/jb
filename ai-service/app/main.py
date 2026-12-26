"""Restricted AI attendance service shell. Recognition is intentionally disabled until approved."""
import os
import secrets
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="University Attendance AI Service", version="0.1.0", docs_url=None, redoc_url=None)
TOKEN = os.getenv("AI_SERVICE_TOKEN", "")

class ObservationSubmission(BaseModel):
    session_id: str = Field(min_length=1, max_length=80)
    observed_at: str
    result: str = Field(pattern="^(unknown|uncertain|recognized)$")
    student_id: str | None = None
    confidence: float | None = Field(default=None, ge=0, le=1)
    model_name: str = Field(min_length=1, max_length=80)
    model_version: str = Field(min_length=1, max_length=80)
    idempotency_key: str = Field(min_length=8, max_length=120)

@app.get("/health")
def health():
    return {"status": "ok", "recognition": "disabled_pending_approved_model_and_privacy_policy"}

@app.post("/analyze")
def analyze():
    raise HTTPException(status_code=503, detail="Face processing is disabled until a licensed model, consent policy, encryption, and validation process are configured.")

@app.post("/observations")
def observations(payload: ObservationSubmission, x_ai_service_token: str = Header(default="")):
    if not TOKEN or not secrets.compare_digest(x_ai_service_token, TOKEN):
        raise HTTPException(status_code=401, detail="Unauthorized service.")
    raise HTTPException(status_code=503, detail="Observation submission is not connected to the application backend yet.")
