"""
Acute diarrheal disease / waterborne illness module
- Dehydration assessment (WHO plan A/B/C)
- Dysentery detection
- Outbreak cluster trigger
- Cholera / severe watery diarrhea flags
"""

from engine import _result, max_risk

# ── Dehydration assessment ────────────────────────────────────────────────────

def assess_dehydration(
    stools_per_day: int,
    duration_hours: int,
    blood_in_stool: bool,
    # WHO dehydration signs
    sunken_eyes: bool,
    skin_pinch_slow: bool,      # skin goes back slowly >2s
    unable_to_drink: bool,
    drinks_eagerly: bool,       # very thirsty, drinking eagerly
    lethargic: bool,
    restless_irritable: bool,
    # vitals
    sbp: int = None,
    hr: int = None,
    age_months: int = None      # if child
):
    flags, advice = [], []
    risk = "LOW"

    # WHO Plan C — severe dehydration
    severe_signs = [unable_to_drink, lethargic, skin_pinch_slow and (sunken_eyes or unable_to_drink)]
    if sum([unable_to_drink, lethargic, skin_pinch_slow]) >= 2:
        flags.append("SEVERE DEHYDRATION (WHO Plan C criteria)")
        advice.append("REFER IMMEDIATELY — IV/ORS rehydration needed")
        advice.append("Give ORS sips during transport if conscious")
        risk = "DANGER"
        return _result(risk, flags, advice, referral=True)

    # WHO Plan B — some dehydration
    some_signs = sum([sunken_eyes, skin_pinch_slow, drinks_eagerly, restless_irritable])
    if some_signs >= 2:
        flags.append("SOME DEHYDRATION (WHO Plan B)")
        advice.append("ORS 75ml/kg over 4 hours, reassess")
        advice.append("Zinc supplementation for children under 5")
        risk = "HIGH"
    elif some_signs == 1:
        flags.append("Possible early dehydration")
        advice.append("Increase ORS intake, monitor every 2 hours")
        risk = "MODERATE"

    # shock from dehydration
    if sbp and sbp < 90:
        flags.append(f"Hypotension: {sbp} mmHg — dehydration shock")
        advice.append("REFER IMMEDIATELY — IV fluids needed")
        risk = "DANGER"

    if hr and hr > 110:
        flags.append(f"Tachycardia: {hr} bpm — possible dehydration")
        risk = max_risk(risk, "HIGH")

    # dysentery
    if blood_in_stool:
        flags.append("BLOOD IN STOOL — Dysentery")
        advice.append("Antibiotic therapy needed (ciprofloxacin/azithromycin per protocol)")
        advice.append("Do NOT give anti-motility drugs (loperamide)")
        risk = max_risk(risk, "HIGH")

    # cholera risk
    if stools_per_day >= 10 and duration_hours <= 24:
        flags.append(f"Profuse watery diarrhea: {stools_per_day} stools in <24h — Cholera risk")
        advice.append("REFER — aggressive ORS/IV rehydration, notify outbreak surveillance")
        risk = max_risk(risk, "HIGH")

    # child-specific
    if age_months is not None and age_months < 60:
        advice.append("Child <5: continue breastfeeding, avoid anti-diarrheal drugs")
        if stools_per_day >= 5:
            advice.append("Zinc 20mg daily x 10 days")

    if risk == "LOW":
        advice.append("Mild diarrhea — WHO Plan A: continue normal diet + ORS after each loose stool")
        advice.append("Return if: blood in stool, unable to drink, >6 stools/day, fever develops")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Outbreak cluster detection ────────────────────────────────────────────────

OUTBREAK_THRESHOLDS = {
    "cholera": 3,       # 3 cases in 7 days triggers alert
    "diarrhea": 5,
    "dengue": 5,
    "malaria": 7,
}

def check_outbreak_threshold(disease: str, case_count: int, village: str):
    """Returns outbreak alert if threshold crossed."""
    threshold = OUTBREAK_THRESHOLDS.get(disease.lower(), 5)
    if case_count >= threshold:
        return {
            "alert": True,
            "message": f"OUTBREAK ALERT: {case_count} {disease} cases in {village} within 7 days. NOTIFY DISTRICT HEALTH OFFICE.",
            "threshold": threshold,
            "cases": case_count
        }
    return {"alert": False, "cases": case_count, "threshold": threshold}
