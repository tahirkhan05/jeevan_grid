from fastapi import APIRouter, HTTPException
from models.patient import Patient, PatientCreate
from database import get_db
import uuid, json
from datetime import datetime

router = APIRouter(prefix="/patients", tags=["patients"])

@router.post("/", response_model=Patient)
async def create_patient(data: PatientCreate):
    patient = Patient(**data.model_dump(), id=str(uuid.uuid4()))
    db = await get_db()
    await db.execute(
        """INSERT INTO patients (id, name, age, gender, village, asha_id, phone, language, created_at)
           VALUES (?,?,?,?,?,?,?,?,?)""",
        (patient.id, patient.name, patient.age, patient.gender,
         patient.village, patient.asha_id, patient.phone, patient.language,
         datetime.utcnow().isoformat()),
    )
    await db.commit()
    return patient

@router.get("/{patient_id}", response_model=Patient)
async def get_patient(patient_id: str):
    db = await get_db()
    async with db.execute("SELECT * FROM patients WHERE id=?", (patient_id,)) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Patient not found")
    return Patient(**dict(row))

@router.get("/")
async def list_patients(village: str = None, limit: int = 50):
    db = await get_db()
    if village:
        async with db.execute(
            "SELECT * FROM patients WHERE village LIKE ? LIMIT ?",
            (f"%{village}%", limit)
        ) as cur:
            rows = await cur.fetchall()
    else:
        async with db.execute("SELECT * FROM patients LIMIT ?", (limit,)) as cur:
            rows = await cur.fetchall()
    return [dict(r) for r in rows]
