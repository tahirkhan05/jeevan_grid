"""
Orchestrator: receives a parsed case, runs all 4 agents in parallel,
saves results back to MongoDB, pushes live update via WebSocket.
"""

import asyncio
from datetime import datetime
from bson import ObjectId
from database import get_db
from models.case import CaseStatus, EmergencyLevel
from services.geocoding import geocode_village
from services.language import resolve_language
from services.cell_tower import get_best_location
from services.location_sms import send_location_sms
from config import settings
import agents.case_agent as agent_a
import agents.hospital_agent as agent_b
import agents.medicine_agent as agent_c
import agents.ambulance_agent as agent_d

# Set this to your public URL (ngrok or deployed domain)
BASE_URL = settings.base_url

# WebSocket manager reference (set by main.py at startup)
ws_manager = None

async def process_case(case_id: str, transcript: str, patient_info: dict):
    """
    Full pipeline for one healthcare case.
    Runs Agent A first (need results to feed B/C/D), then B/C/D in parallel.
    """
    db = get_db()

    await db.cases.update_one(
        {"_id": ObjectId(case_id)},
        {"$set": {"status": CaseStatus.PROCESSING, "updated_at": datetime.utcnow()}}
    )

    # Detect language
    village = patient_info.get("village", "")
    lang = resolve_language(transcript, village)
    await db.cases.update_one(
        {"_id": ObjectId(case_id)},
        {"$set": {"patient.language_detected": lang}}
    )

    # Location: run village geocode + cell tower lookup in parallel
    phone_number = patient_info.get("phone_number", "")
    mnc = patient_info.get("mnc")
    lac = patient_info.get("lac")
    cell_id = patient_info.get("cell_id")

    geo_task = geocode_village(village)
    tower_task = get_best_location(phone_number, mnc, lac, cell_id)
    (village_lat, village_lng), (tower_lat, tower_lng, location_method) = await asyncio.gather(geo_task, tower_task)

    # Cell tower / phone prefix is more specific than village center — prefer it
    # but only if it differs meaningfully from the village geocode
    import math
    def _dist(a1, o1, a2, o2):
        return math.sqrt((a1 - a2)**2 + (o1 - o2)**2)

    if location_method == "cell_tower":
        lat, lng = tower_lat, tower_lng
        location_source = "cell_tower"
    elif location_method == "phone_prefix" and _dist(tower_lat, tower_lng, village_lat, village_lng) < 1.0:
        # Phone prefix and village agree — use village geocode (more reliable label)
        lat, lng = village_lat, village_lng
        location_source = "village_geocode"
    else:
        lat, lng = village_lat, village_lng
        location_source = "village_geocode"

    await db.cases.update_one(
        {"_id": ObjectId(case_id)},
        {"$set": {
            "patient_lat": lat,
            "patient_lng": lng,
            "location_source": location_source,
        }}
    )
    print(f"[Orchestrator] Location for case {case_id}: {lat},{lng} via {location_source}")

    # For CRITICAL/URGENT: fire SMS location link in background (non-blocking)
    # Keypad phone users won't open it — cell tower already handled them above
    if phone_number:
        import asyncio as _asyncio
        _asyncio.create_task(_try_send_location_sms(phone_number, case_id))

    # ── Agent A (must run first) ──────────────────────────────────────────
    result_a = await agent_a.run(transcript, patient_info)

    await db.cases.update_one(
        {"_id": ObjectId(case_id)},
        {"$set": {"agent_a": result_a.model_dump(), "updated_at": datetime.utcnow()}}
    )
    await _push_update(case_id, "agent_a_complete", result_a.model_dump())

    # ── Agents B / C / D in parallel ─────────────────────────────────────
    b_task = agent_b.run(lat, lng, result_a.specialist_needed, result_a.emergency_level)
    c_task = agent_c.run(result_a.suspected_conditions, lat, lng)
    d_task = agent_d.run(result_a.emergency_level, lat, lng, case_id)

    result_b, result_c, result_d_partial = await asyncio.gather(b_task, c_task, d_task)

    # Re-run Agent D with hospital info now available
    result_d = await agent_d.run(
        result_a.emergency_level, lat, lng, case_id,
        primary_hospital=result_b.primary_hospital
    )

    final_status = (
        CaseStatus.DISPATCHED
        if result_d.ambulance_dispatched
        else CaseStatus.COMPLETED
    )

    await db.cases.update_one(
        {"_id": ObjectId(case_id)},
        {"$set": {
            "agent_b": result_b.model_dump(),
            "agent_c": result_c.model_dump(),
            "agent_d": result_d.model_dump(),
            "status": final_status,
            "updated_at": datetime.utcnow(),
        }}
    )

    await _push_update(case_id, "case_complete", {
        "status": final_status,
        "emergency_level": result_a.emergency_level,
        "ambulance_dispatched": result_d.ambulance_dispatched,
        "primary_hospital": result_b.primary_hospital.model_dump() if result_b.primary_hospital else None,
    })

    print(f"[Orchestrator] Case {case_id} complete — {final_status}")


async def _push_update(case_id: str, event: str, data: dict):
    """Push a WebSocket update to the dashboard."""
    if ws_manager:
        await ws_manager.broadcast({
            "case_id": case_id,
            "event": event,
            "data": data
        })

async def _try_send_location_sms(phone_number: str, case_id: str):
    """Fire SMS in background — failure is non-fatal."""
    try:
        import asyncio
        loop = asyncio.get_event_loop()
        await loop.run_in_executor(None, send_location_sms, phone_number, case_id, BASE_URL)
    except Exception as e:
        print(f"[LocationSMS] Background send error: {e}")
