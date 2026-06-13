"""
SMS sync service using Twilio.
Primary sync: HTTP POST to central server (free, unlimited).
Fallback sync: Compact SMS payload via Twilio (when only cellular is available).

SMS payload format (fits in 1-2 SMS segments):
  JV1|<case_id[:8]>|<patient_id[:8]>|<module>|<level>|<referral>|<village[:12]>|<YYMMDD>|<flags>
"""

import json
import base64
import httpx
from datetime import datetime
from twilio.rest import Client
from config import settings

# Short module codes to save SMS characters
MODULE_SHORT = {
    "pregnancy":            "PRG",
    "maternal_emergency":   "MAT",
    "anemia":               "ANM",
    "menstrual_pcos":       "MPC",
    "hypertension_cvd":     "HCV",
    "diabetes_risk":        "DMR",
    "tobacco_copd":         "TBC",
    "childhood_pneumonia":  "PNE",
    "newborn_danger":       "NBD",
    "malnutrition_muac":    "MUC",
    "dengue_malaria":       "DNG",
    "diarrheal_disease":    "DRH",
    "respiratory_ili":      "ILI",
}

LEVEL_SHORT = {"CRITICAL": "C", "HIGH": "H", "MODERATE": "M", "LOW": "L"}

def build_sms_payload(case: dict, patient: dict) -> str:
    """
    Build a compact SMS payload string.
    Example: JV1|a1b2c3d4|e5f6g7h8|PRG|C|1|Rampur|240615|PREG_HTN|PREG_HEMORRHAGE
    """
    cid = case.get("id", "")[:8]
    pid = patient.get("id", "")[:8]
    mod = MODULE_SHORT.get(case.get("module", ""), "UNK")
    level = LEVEL_SHORT.get(case.get("emergency_level", "LOW"), "L")
    ref = "1" if case.get("referral_needed") else "0"
    village = (patient.get("village") or "Unknown")[:12].replace("|", "-")
    dt = datetime.utcnow().strftime("%y%m%d")

    flags_list = []
    for f in case.get("flags", []):
        if isinstance(f, dict):
            flags_list.append(f.get("code", ""))
        else:
            flags_list.append(str(f))
    flags = ",".join(flags_list[:5])  # cap at 5 flags to stay under 160 chars

    return f"JV1|{cid}|{pid}|{mod}|{level}|{ref}|{village}|{dt}|{flags}"

def parse_sms_payload(payload: str) -> dict:
    """Parse a JV1 SMS payload back into structured dict."""
    if not payload.startswith("JV1|"):
        raise ValueError("Not a valid Jeevan SMS payload")
    parts = payload.split("|")
    if len(parts) < 9:
        raise ValueError("Malformed payload")
    return {
        "version": parts[0],
        "case_id_short": parts[1],
        "patient_id_short": parts[2],
        "module_short": parts[3],
        "emergency_level_short": parts[4],
        "referral_needed": parts[5] == "1",
        "village": parts[6],
        "date": parts[7],
        "flags": parts[8].split(",") if parts[8] else [],
    }

async def sync_via_http(case: dict, patient: dict) -> bool:
    """
    Try HTTP sync to central server. Returns True if successful.
    This is the primary sync method — free and unlimited.
    """
    payload = {
        "case": case,
        "patient": patient,
        "synced_at": datetime.utcnow().isoformat(),
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(settings.sync_endpoint, json=payload)
            return resp.status_code in (200, 201)
    except Exception as e:
        print(f"[SYNC] HTTP sync failed: {e}")
        return False

def sync_via_sms(case: dict, patient: dict, to_number: str) -> bool:
    """
    Send compact SMS payload via Twilio to a receiver number.
    Fallback when no internet. Returns True if sent.
    """
    if not all([settings.twilio_account_sid, settings.twilio_auth_token, settings.twilio_from_number]):
        print("[SYNC] Twilio credentials not configured. Skipping SMS sync.")
        return False

    payload = build_sms_payload(case, patient)
    try:
        client = Client(settings.twilio_account_sid, settings.twilio_auth_token)
        message = client.messages.create(
            body=payload,
            from_=settings.twilio_from_number,
            to=to_number,
        )
        print(f"[SYNC] SMS sent: SID={message.sid}")
        return True
    except Exception as e:
        print(f"[SYNC] Twilio SMS failed: {e}")
        return False

async def sync_case(case: dict, patient: dict, sms_receiver: str | None = None) -> str:
    """
    Try HTTP first, fall back to SMS if HTTP fails.
    Returns: 'http', 'sms', or 'failed'
    """
    if await sync_via_http(case, patient):
        return "http"
    if sms_receiver:
        if sync_via_sms(case, patient, sms_receiver):
            return "sms"
    return "failed"
