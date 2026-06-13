"""
ElevenLabs webhook: receives transcript + extracted data after call ends.
Saves case to MongoDB and triggers the 4-agent pipeline.
"""

import asyncio
from fastapi import APIRouter, BackgroundTasks, Request, HTTPException
from database import get_db
from models.case import HealthcareCase, PatientInfo, CaseStatus
from services import orchestrator
from datetime import datetime

router = APIRouter(prefix="/webhook/elevenlabs", tags=["elevenlabs"])

@router.post("/call-end")
async def call_ended(request: Request, background_tasks: BackgroundTasks):
    """
    ElevenLabs posts here when a call ends.

    Expected payload structure (adjust to match your ElevenLabs agent's
    data collection tool output):
    {
      "transcript": "full conversation text",
      "call_id": "...",
      "data_collection": {
        "name": "...",
        "age": "...",
        "gender": "...",
        "village": "...",
        "symptoms": "...",
        "existing_conditions": "..."
      },
      "metadata": {
        "phone_number": "+91xxxxxxxxxx"
      }
    }
    """
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    transcript = body.get("transcript", "")
    data = body.get("data_collection", {})
    metadata = body.get("metadata", {})

    # Build patient info from ElevenLabs data collection
    age_raw = data.get("age", "0")
    try:
        age = int(str(age_raw).strip())
    except ValueError:
        age = 0

    patient = PatientInfo(
        name=data.get("name", "Unknown"),
        age=age,
        gender=data.get("gender", "Unknown"),
        village=data.get("village", ""),
        phone_number=metadata.get("phone_number", ""),
        language_detected="en",  # orchestrator will update this
    )

    case = HealthcareCase(
        patient=patient,
        raw_transcript=transcript,
        status=CaseStatus.RECEIVED,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )

    db = get_db()
    result = await db.cases.insert_one(case.model_dump(exclude={"case_id"}))
    case_id = str(result.inserted_id)

    print(f"[ElevenLabs] New case created: {case_id}")

    # Kick off 4-agent pipeline in background
    background_tasks.add_task(
        orchestrator.process_case,
        case_id,
        transcript,
        patient.model_dump()
    )

    return {"case_id": case_id, "status": "processing"}
