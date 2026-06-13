from fastapi import APIRouter, HTTPException
from database import get_db
from bson import ObjectId

router = APIRouter(prefix="/cases", tags=["cases"])

def _serialize(doc: dict) -> dict:
    doc["_id"] = str(doc["_id"])
    return doc

@router.get("/")
async def list_cases(limit: int = 20, skip: int = 0):
    db = get_db()
    cases = await db.cases.find().sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
    return [_serialize(c) for c in cases]

@router.get("/{case_id}")
async def get_case(case_id: str):
    db = get_db()
    try:
        doc = await db.cases.find_one({"_id": ObjectId(case_id)})
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid case ID")
    if not doc:
        raise HTTPException(status_code=404, detail="Case not found")
    return _serialize(doc)
