from fastapi import APIRouter, Query
from database import get_db
from services.geocoding import get_distance_and_time
import asyncio

router = APIRouter(prefix="/hospitals", tags=["hospitals"])

@router.get("/nearby")
async def nearby_hospitals(
    lat: float = Query(...),
    lng: float = Query(...),
    radius_km: float = Query(50.0),
    specialty: str = Query(None),
):
    db = get_db()
    query = {"active": True}
    if specialty:
        query["specialties"] = {"$in": [specialty]}

    hospitals = await db.hospitals.find(query).to_list(length=100)

    tasks = [
        get_distance_and_time((lat, lng), (h["location"]["lat"], h["location"]["lng"]))
        for h in hospitals
    ]
    distances = await asyncio.gather(*tasks)

    results = []
    for h, (dist, eta) in zip(hospitals, distances):
        if dist <= radius_km:
            results.append({
                "id": str(h["_id"]),
                "name": h["name"],
                "distance_km": dist,
                "travel_time_minutes": eta,
                "specialties": h.get("specialties", []),
                "has_ambulance": h.get("has_ambulance", False),
                "phone": h.get("phone", ""),
                "address": h.get("address", ""),
            })

    results.sort(key=lambda x: x["distance_km"])
    return results

@router.get("/")
async def list_hospitals():
    db = get_db()
    hospitals = await db.hospitals.find({"active": True}).to_list(length=100)
    for h in hospitals:
        h["_id"] = str(h["_id"])
    return hospitals
