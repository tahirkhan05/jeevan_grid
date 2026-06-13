"""
Agent B: Hospital Discovery Agent
- Queries MongoDB for hospitals
- Ranks by distance using Google Maps Distance Matrix
- Filters by specialist availability
"""

from database import get_db
from models.case import AgentBResult, HospitalRecommendation
from services.geocoding import get_distance_and_time
import asyncio

async def run(
    patient_lat: float,
    patient_lng: float,
    specialist_needed: str = None,
    emergency_level: str = "LOW"
) -> AgentBResult:
    """Main entry point for Agent B."""
    db = get_db()
    query = {"active": True}

    # For critical cases, prioritize hospitals with emergency/ICU
    if emergency_level in ("CRITICAL", "URGENT"):
        query["has_emergency"] = True

    hospitals = await db.hospitals.find(query).to_list(length=50)

    if not hospitals:
        return AgentBResult()

    # Calculate distances in parallel
    tasks = [
        get_distance_and_time(
            (patient_lat, patient_lng),
            (h["location"]["lat"], h["location"]["lng"])
        )
        for h in hospitals
    ]
    distances = await asyncio.gather(*tasks)

    ranked = []
    for hospital, (dist_km, travel_min) in zip(hospitals, distances):
        ranked.append({
            "hospital": hospital,
            "dist_km": dist_km,
            "travel_min": travel_min
        })

    # Sort by distance
    ranked.sort(key=lambda x: x["dist_km"])

    # Prefer specialist match in top results
    if specialist_needed:
        specialist_match = [
            r for r in ranked
            if specialist_needed.lower() in [s.lower() for s in r["hospital"].get("specialties", [])]
        ]
        if specialist_match:
            ranked = specialist_match + [r for r in ranked if r not in specialist_match]

    recommendations = []
    for r in ranked[:5]:  # top 5
        h = r["hospital"]
        recommendations.append(HospitalRecommendation(
            hospital_id=str(h["_id"]),
            name=h["name"],
            distance_km=r["dist_km"],
            travel_time_minutes=r["travel_min"],
            specialties=h.get("specialties", []),
            has_ambulance=h.get("has_ambulance", False),
            phone=h.get("phone", ""),
            address=h.get("address", ""),
        ))

    return AgentBResult(
        recommended_hospitals=recommendations,
        primary_hospital=recommendations[0] if recommendations else None,
    )
