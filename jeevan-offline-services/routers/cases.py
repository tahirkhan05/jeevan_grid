from fastapi import APIRouter, HTTPException
from database import get_db
import json

router = APIRouter(prefix="/cases", tags=["cases"])

@router.get("/")
async def list_cases(
    module: str = None,
    emergency_level: str = None,
    referral_needed: bool = None,
    synced: bool = None,
    limit: int = 50,
):
    db = await get_db()
    conditions = []
    params = []

    if module:
        conditions.append("module=?")
        params.append(module)
    if emergency_level:
        conditions.append("emergency_level=?")
        params.append(emergency_level.upper())
    if referral_needed is not None:
        conditions.append("referral_needed=?")
        params.append(int(referral_needed))
    if synced is not None:
        conditions.append("synced=?")
        params.append(int(synced))

    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    params.append(limit)

    async with db.execute(
        f"SELECT * FROM cases {where} ORDER BY created_at DESC LIMIT ?", params
    ) as cur:
        rows = await cur.fetchall()

    result = []
    for r in rows:
        d = dict(r)
        d["flags"] = json.loads(d.get("flags_json") or "[]")
        d["symptoms"] = json.loads(d.get("symptoms_json") or "[]")
        d["vitals"] = json.loads(d.get("vitals_json") or "{}")
        result.append(d)
    return result

@router.get("/{case_id}")
async def get_case(case_id: str):
    db = await get_db()
    async with db.execute("SELECT * FROM cases WHERE id=?", (case_id,)) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Case not found")
    d = dict(row)
    d["flags"] = json.loads(d.get("flags_json") or "[]")
    d["symptoms"] = json.loads(d.get("symptoms_json") or "[]")
    d["vitals"] = json.loads(d.get("vitals_json") or "{}")
    return d

@router.get("/{case_id}/referral")
async def get_referral_slip(case_id: str):
    db = await get_db()
    async with db.execute("SELECT referral_slip FROM cases WHERE id=?", (case_id,)) as cur:
        row = await cur.fetchone()
    if not row:
        raise HTTPException(404, "Case not found")
    return {"referral_slip": row["referral_slip"]}

@router.get("/stats/summary")
async def get_stats():
    db = await get_db()
    async with db.execute("""
        SELECT
            COUNT(*) as total,
            SUM(referral_needed) as referrals,
            SUM(CASE WHEN emergency_level='CRITICAL' THEN 1 ELSE 0 END) as critical,
            SUM(CASE WHEN synced=0 THEN 1 ELSE 0 END) as unsynced
        FROM cases
    """) as cur:
        row = await cur.fetchone()
    return dict(row)
