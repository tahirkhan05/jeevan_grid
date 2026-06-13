from fastapi import APIRouter
from database import get_db

router = APIRouter(prefix="/ambulances", tags=["ambulances"])

@router.get("/available")
async def available_ambulances():
    db = get_db()
    ambs = await db.ambulances.find({"status": "available"}).to_list(length=50)
    for a in ambs:
        a["_id"] = str(a["_id"])
    return ambs

@router.get("/")
async def list_ambulances():
    db = get_db()
    ambs = await db.ambulances.find().to_list(length=100)
    for a in ambs:
        a["_id"] = str(a["_id"])
    return ambs
