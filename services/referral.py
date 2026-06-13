"""
Referral slip / screening summary generator.
Produces a plain-text note the user can show at a PHC/CHC or keep for records.
"""

from datetime import datetime
from models.case import ModuleResult
from models.patient import Patient

DISCLAIMER = (
    "\n[IMPORTANT] This is an automated screening tool output — NOT a clinical diagnosis.\n"
    "The findings above are screening flags only. Final assessment must be made by a\n"
    "qualified medical professional. This tool must be validated by doctors before\n"
    "real deployment in healthcare settings.\n"
)

def generate_referral_slip(
    patient: Patient,
    result: ModuleResult,
    asha_id: str = "",
    village: str = "",
) -> str:
    now = datetime.now().strftime("%d %B %Y, %I:%M %p")
    flags_text = "\n".join(
        f"  {'[RED FLAG] ' if f.is_red_flag else '  '}{f.label}"
        + (f" [{f.value}]" if f.value else "")
        for f in result.flags
    )
    if not flags_text:
        flags_text = "  No flags detected."

    first_aid_text = "\n".join(f"  {i+1}. {step}" for i, step in enumerate(result.first_aid_steps))

    slip = f"""
╔══════════════════════════════════════════════════════════════════╗
║            JEEVAN OFFLINE — HEALTH SCREENING SUMMARY            ║
╚══════════════════════════════════════════════════════════════════╝

Date/Time   : {now}
Village     : {village or patient.village}

YOUR DETAILS
  Name      : {patient.name}
  Age       : {patient.age} years
  Gender    : {patient.gender}
  Phone     : {patient.phone or 'Not recorded'}

SCREENING MODULE  : {result.module.upper().replace('_', ' ')}
SCREENING LEVEL   : {result.emergency_level.value}
VISIT HEALTH FACILITY: {'YES — PLEASE GO NOW' if result.referral_needed else 'No urgent visit needed'}

SCREENING FLAGS DETECTED
{flags_text}

REASON TO VISIT A DOCTOR
  {result.referral_reason or 'No urgent concerns detected at this time. Follow up if symptoms worsen.'}

WHAT YOU CAN DO RIGHT NOW
{first_aid_text}

SCREENING ANALYSIS
  {result.llm_summary or 'Analysis not available.'}
{DISCLAIMER}
"""
    return slip
