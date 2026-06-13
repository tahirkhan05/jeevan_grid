"""
Session router — start a new screening session via API.
For the terminal runner, use cli.py directly.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.patient import Patient
from services.session import run_screening_session
import json

router = APIRouter(prefix="/session", tags=["session"])

class SessionRequest(BaseModel):
    patient_id: str
    module_id: str
    vitals: Optional[dict] = None
    symptom_answers: Optional[dict] = None
    transcript: Optional[str] = None

@router.post("/start")
async def start_session(req: SessionRequest):
    """
    API endpoint to run a screening session programmatically.
    Useful when the Android app sends pre-collected data.
    """
    db = await get_db()
    async with db.execute("SELECT * FROM patients WHERE id=?", (req.patient_id,)) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Patient not found")

    patient = Patient(**dict(row))

    # For API mode, we bypass terminal input — answers come from request body
    if req.symptom_answers is None:
        raise HTTPException(400, "symptom_answers required for API mode")

    from modules.registry import get_module
    from models.patient import Vitals
    from services.vitals import interpret_vitals
    from services.referral import generate_referral_slip
    from models.case import Case, CaseStatus, ScreeningFlag
    from services.session import _save_case
    import uuid

    module = get_module(req.module_id)
    vitals = Vitals(**(req.vitals or {}))
    vitals.calculate_bmi()

    vitals_flags = interpret_vitals(vitals)
    flags = module.run_rules(req.symptom_answers, vitals)

    existing_codes = {f.code for f in flags}
    for vf in vitals_flags:
        code = vf.split(":")[0].strip()
        if code not in existing_codes:
            is_red = any(w in vf for w in ["CRITICAL", "SEVERE", "SHOCK", "CRISIS"])
            flags.append(ScreeningFlag(code=code, label=vf, is_red_flag=is_red))

    result = module.build_result(flags)
    referral_slip = generate_referral_slip(patient=patient, result=result, asha_id=patient.asha_id or "")

    case = Case(
        id=str(uuid.uuid4()),
        patient_id=patient.id,
        module=req.module_id,
        status=CaseStatus.REFERRED if result.referral_needed else CaseStatus.OPEN,
        emergency_level=result.emergency_level,
        vitals=vitals.model_dump(exclude_none=True),
        symptoms=[k for k, v in req.symptom_answers.items() if v is True],
        flags=flags,
        referral_needed=result.referral_needed,
        referral_slip=referral_slip,
        first_aid_given=result.first_aid_steps,
        transcript=req.transcript,
    )
    await _save_case(case)

    return {
        "case_id": case.id,
        "emergency_level": result.emergency_level,
        "referral_needed": result.referral_needed,
        "flags": [f.model_dump() for f in flags],
        "first_aid_steps": result.first_aid_steps,
        "referral_slip": referral_slip,
        "disclaimer": result.disclaimer,
    }
