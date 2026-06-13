"""
Child health module
- Pneumonia screening (WHO IMCI rules)
- Malnutrition: MUAC + weight-for-age
- Growth tracking
- General danger signs
"""

from engine import _result, max_risk

# ── WHO IMCI general danger signs ────────────────────────────────────────────

GENERAL_DANGER_SIGNS = [
    "unable_to_drink",
    "vomits_everything",
    "convulsions",
    "lethargic_unconscious",
]

# ── Pneumonia (WHO IMCI) ──────────────────────────────────────────────────────

def assess_pneumonia(
    age_months: int,
    rr: int,                    # respiratory rate per minute
    cough: bool,
    difficult_breathing: bool,
    chest_indrawing: bool,      # lower chest wall indrawing
    stridor: bool,              # harsh noise on breathing in
    cyanosis: bool,
    spo2: int = None,
    danger_signs: list = None
):
    flags, advice = [], []
    risk = "LOW"
    danger_signs = danger_signs or []

    # general danger signs override
    for ds in danger_signs:
        if ds in GENERAL_DANGER_SIGNS:
            flags.append(f"GENERAL DANGER SIGN: {ds.replace('_', ' ')}")
            risk = "DANGER"

    if cyanosis:
        flags.append("Cyanosis present")
        advice.append("REFER IMMEDIATELY — severe hypoxia")
        risk = "DANGER"

    if spo2 is not None and spo2 < 90:
        flags.append(f"Critical SpO2: {spo2}%")
        advice.append("Oxygen needed — REFER IMMEDIATELY")
        risk = "DANGER"

    if stridor and not (cough or difficult_breathing):
        flags.append("Stridor at rest — severe respiratory distress")
        risk = "DANGER"

    if chest_indrawing:
        flags.append("Lower chest wall indrawing — severe pneumonia")
        advice.append("REFER — severe pneumonia, give first dose amoxicillin if available")
        risk = max_risk(risk, "HIGH")

    # fast breathing thresholds by age
    fast_breathing = False
    if age_months < 2 and rr >= 60:
        flags.append(f"Fast breathing: {rr}/min (≥60 for <2 months)")
        fast_breathing = True
    elif 2 <= age_months < 12 and rr >= 50:
        flags.append(f"Fast breathing: {rr}/min (≥50 for 2–12 months)")
        fast_breathing = True
    elif 12 <= age_months < 60 and rr >= 40:
        flags.append(f"Fast breathing: {rr}/min (≥40 for 1–5 years)")
        fast_breathing = True
    elif age_months >= 60 and rr >= 30:
        flags.append(f"Fast breathing: {rr}/min (≥30 for ≥5 years)")
        fast_breathing = True

    if fast_breathing and not chest_indrawing and risk not in ["DANGER", "HIGH"]:
        flags.append("Pneumonia (non-severe)")
        advice.append("Oral amoxicillin for 5 days, return if worsens")
        risk = max_risk(risk, "MODERATE")

    if (cough or difficult_breathing) and not fast_breathing and not chest_indrawing:
        flags.append("Respiratory symptoms without fast breathing")
        advice.append("No pneumonia criteria met. Monitor. Return if worsens.")
        risk = max_risk(risk, "LOW")

    if not flags:
        advice.append("No pneumonia signs detected")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Malnutrition — MUAC + weight ──────────────────────────────────────────────

def assess_muac(muac_cm: float, age_months: int, oedema: bool = False):
    """
    MUAC mid-upper arm circumference in cm.
    For children 6–59 months.
    """
    flags, advice = [], []
    risk = "LOW"

    if age_months < 6 or age_months > 59:
        return _result("LOW", ["MUAC assessment valid for 6–59 months only"], [], False)

    if oedema:
        flags.append("Bilateral pitting oedema — Kwashiorkor")
        advice.append("REFER — severe acute malnutrition (SAM)")
        risk = "DANGER"
    elif muac_cm < 11.5:
        flags.append(f"MUAC {muac_cm} cm — RED: Severe Acute Malnutrition")
        advice.append("REFER for therapeutic feeding (RUTF/CMAM program)")
        risk = "DANGER"
    elif muac_cm < 12.5:
        flags.append(f"MUAC {muac_cm} cm — YELLOW: Moderate Acute Malnutrition")
        advice.append("Enroll in supplementary feeding. Follow up in 2 weeks.")
        risk = "HIGH"
    else:
        advice.append(f"MUAC {muac_cm} cm — GREEN: Well-nourished")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Growth tracking (weight-for-age) ─────────────────────────────────────────

# WHO median weight-for-age (rough reference, boys/girls averaged for field use)
WEIGHT_FOR_AGE_MEDIAN = {
    0: 3.3, 1: 4.5, 2: 5.6, 3: 6.4, 4: 7.0, 5: 7.5, 6: 7.9,
    9: 9.2, 12: 10.0, 18: 11.5, 24: 12.5, 36: 14.3, 48: 16.3, 60: 18.3
}

def assess_growth(age_months: int, weight_kg: float):
    flags, advice = [], []
    risk = "LOW"

    # find nearest reference age
    ages = sorted(WEIGHT_FOR_AGE_MEDIAN.keys())
    nearest = min(ages, key=lambda a: abs(a - age_months))
    median = WEIGHT_FOR_AGE_MEDIAN[nearest]

    pct = (weight_kg / median) * 100

    if pct < 60:
        flags.append(f"Weight {weight_kg}kg — severely underweight ({pct:.0f}% of median)")
        advice.append("REFER — assess for SAM, possible underlying illness")
        risk = "DANGER"
    elif pct < 70:
        flags.append(f"Weight {weight_kg}kg — moderately underweight ({pct:.0f}% of median)")
        advice.append("Increase feeding frequency, follow up in 2 weeks")
        risk = "HIGH"
    elif pct < 80:
        flags.append(f"Weight {weight_kg}kg — mildly underweight ({pct:.0f}% of median)")
        advice.append("Dietary counseling, monthly weight monitoring")
        risk = "MODERATE"
    else:
        advice.append(f"Weight {weight_kg}kg — appropriate for age ({pct:.0f}% of median)")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))
