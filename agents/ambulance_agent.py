"""
Agent D: Ambulance Coordination Agent
- Triggered only for CRITICAL / URGENT cases
- Finds nearest available ambulance
- Marks it as dispatched in DB
- Alerts the receiving hospital
"""

from database import get_db
from models.case import AgentDResult, AmbulanceInfo, EmergencyLevel
from services.geocoding import get_distance_and_time
from datetime import datetime

async def run(
    emergency_level: str,
    patient_lat: float,
    patient_lng: float,
    case_id: str,
    primary_hospital=None,
) -> AgentDResult:
    """Main entry point for Agent D."""

    # Only dispatch for critical/urgent
    if emergency_level not in (EmergencyLevel.CRITICAL, EmergencyLevel.URGENT,
                                "CRITICAL", "URGENT"):
        return AgentDResult(ambulance_dispatched=False)

    db = get_db()

    # Find available ambulances
    ambulances = await db.ambulances.find({"status": "available"}).to_list(length=20)

    if not ambulances:
        return AgentDResult(ambulance_dispatched=False)

    # Find nearest
    nearest = None
    min_dist = float("inf")
    best_eta = None

    for amb in ambulances:
        dist, eta = await get_distance_and_time(
            (amb["location"]["lat"], amb["location"]["lng"]),
            (patient_lat, patient_lng)
        )
        if dist < min_dist:
            min_dist = dist
            best_eta = eta
            nearest = amb

    if not nearest:
        return AgentDResult(ambulance_dispatched=False)

    # Mark ambulance as dispatched
    await db.ambulances.update_one(
        {"_id": nearest["_id"]},
        {"$set": {
            "status": "dispatched",
            "current_case_id": case_id,
            "dispatched_at": datetime.utcnow()
        }}
    )

    # Alert hospital if we have one
    hospital_alerted = False
    if primary_hospital:
        await db.hospital_alerts.insert_one({
            "hospital_id": primary_hospital.hospital_id,
            "hospital_name": primary_hospital.name,
            "case_id": case_id,
            "ambulance_id": str(nearest["_id"]),
            "eta_minutes": best_eta,
            "alerted_at": datetime.utcnow(),
            "emergency_level": emergency_level,
        })
        hospital_alerted = True

    ambulance_info = AmbulanceInfo(
        ambulance_id=str(nearest["_id"]),
        vehicle_number=nearest.get("vehicle_number", ""),
        driver_name=nearest.get("driver_name", ""),
        driver_phone=nearest.get("driver_phone", ""),
        current_location=nearest.get("current_location_name", ""),
        distance_km=round(min_dist, 1),
        eta_minutes=best_eta,
        type=nearest.get("type", "Basic"),
    )

    return AgentDResult(
        ambulance_dispatched=True,
        ambulance=ambulance_info,
        hospital_alerted=hospital_alerted,
        eta_to_patient_minutes=best_eta,
    )
