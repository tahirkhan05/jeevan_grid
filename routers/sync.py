"""
Sync router — push unsynced cases to central server via HTTP or SMS.
Also receives incoming SMS payloads parsed from Twilio webhooks.
"""

from fastapi import APIRouter, HTTPException, Request
from database import get_db
from services.sms_sync import sync_case, parse_sms_payload, build_sms_payload
import json
from datetime import datetime

router = APIRouter(prefix="/sync", tags=["sync"])

@router.post("/push")
async def push_unsynced_cases(sms_receiver: str = None):
    """
    Push all unsynced cases to the central server.
    Tries HTTP first, falls back to SMS if sms_receiver is provided.
    """
    db = await get_db()
    async with db.execute(
        "SELECT c.*, p.name, p.village, p.phone FROM cases c "
        "JOIN patients p ON c.patient_id = p.id "
        "WHERE c.synced=0 ORDER BY c.created_at ASC"
    ) as cur:
        rows = await cur.fetchall()

    if not rows:
        return {"message": "No unsynced cases.", "count": 0}

    results = []
    for row in rows:
        case_dict = dict(row)
        case_dict["flags"] = json.loads(case_dict.get("flags_json") or "[]")
        patient_dict = {
            "id": case_dict["patient_id"],
            "name": case_dict.pop("name", ""),
            "village": case_dict.pop("village", ""),
            "phone": case_dict.pop("phone", ""),
        }

        method = await sync_case(case_dict, patient_dict, sms_receiver)

        if method != "failed":
            await db.execute(
                "UPDATE cases SET synced=1, sync_attempts=sync_attempts+1 WHERE id=?",
                (case_dict["id"],)
            )
            await db.execute(
                "INSERT INTO sync_log (case_id, method, payload, status, attempted_at) VALUES (?,?,?,?,?)",
                (case_dict["id"], method, build_sms_payload(case_dict, patient_dict), "success", datetime.utcnow().isoformat())
            )
        else:
            await db.execute(
                "UPDATE cases SET sync_attempts=sync_attempts+1 WHERE id=?",
                (case_dict["id"],)
            )
            await db.execute(
                "INSERT INTO sync_log (case_id, method, payload, status, attempted_at) VALUES (?,?,?,?,?)",
                (case_dict["id"], "failed", "", "failed", datetime.utcnow().isoformat())
            )

        results.append({"case_id": case_dict["id"], "sync_method": method})

    await db.commit()
    return {"synced": len([r for r in results if r["sync_method"] != "failed"]), "results": results}

@router.post("/receive")
async def receive_synced_case(request: Request):
    """
    Endpoint for receiving synced case data from field devices.
    The central server (jeevan-grid or standalone) calls this.
    """
    body = await request.json()
    # Just acknowledge — central server does its own processing
    case_id = body.get("case", {}).get("id", "unknown")
    print(f"[SYNC] Received case: {case_id}")
    return {"status": "received", "case_id": case_id}

@router.post("/sms-inbound")
async def receive_sms_inbound(request: Request):
    """
    Twilio webhook for inbound SMS.
    Parses JV1 payload and stores in sync_log for processing.
    """
    form = await request.form()
    body = form.get("Body", "")
    from_number = form.get("From", "")

    if not body.startswith("JV1|"):
        return {"status": "ignored"}

    try:
        parsed = parse_sms_payload(body)
        db = await get_db()
        await db.execute(
            "INSERT INTO sync_log (case_id, method, payload, status, attempted_at) VALUES (?,?,?,?,?)",
            (parsed["case_id_short"], "sms_inbound", body, "received", datetime.utcnow().isoformat())
        )
        await db.commit()
        return {"status": "parsed", "data": parsed}
    except ValueError as e:
        raise HTTPException(400, str(e))

@router.get("/log")
async def get_sync_log(limit: int = 50):
    db = await get_db()
    async with db.execute(
        "SELECT * FROM sync_log ORDER BY attempted_at DESC LIMIT ?", (limit,)
    ) as cur:
        rows = await cur.fetchall()
    return [dict(r) for r in rows]
