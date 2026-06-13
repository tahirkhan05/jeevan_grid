"""
Cardiovascular / Hypertension risk module (primary: adult men, applies to all)
Rules based on WHO CVD risk charts + JNC-8 hypertension guidelines
"""

from engine import _result, max_risk, bmi

# ── Hypertension staging ──────────────────────────────────────────────────────

def stage_hypertension(sbp, dbp):
    if sbp >= 180 or dbp >= 120:
        return "HYPERTENSIVE_CRISIS"
    elif sbp >= 160 or dbp >= 100:
        return "STAGE_2"
    elif sbp >= 140 or dbp >= 90:
        return "STAGE_1"
    elif sbp >= 130 or dbp >= 80:
        return "ELEVATED"
    else:
        return "NORMAL"


# ── CVD risk scoring ──────────────────────────────────────────────────────────

def assess_cvd_risk(
    age: int,
    sex: str,
    sbp: int,
    dbp: int,
    smoker: bool,
    diabetic: bool,
    weight_kg: float,
    height_cm: float,
    family_history_cvd: bool,
    chest_pain: bool,
    breathlessness_on_exertion: bool,
    palpitations: bool,
    leg_swelling: bool,
    known_htn: bool
):
    flags, advice = [], []
    risk = "LOW"
    score = 0

    # BP staging
    stage = stage_hypertension(sbp, dbp)
    if stage == "HYPERTENSIVE_CRISIS":
        flags.append(f"HYPERTENSIVE CRISIS: {sbp}/{dbp} mmHg")
        advice.append("REFER IMMEDIATELY — risk of stroke/heart attack")
        return _result("DANGER", flags, advice, referral=True)
    elif stage == "STAGE_2":
        flags.append(f"Stage 2 Hypertension: {sbp}/{dbp} mmHg")
        advice.append("Start antihypertensive medication, REFER to physician")
        risk = "HIGH"
        score += 3
    elif stage == "STAGE_1":
        flags.append(f"Stage 1 Hypertension: {sbp}/{dbp} mmHg")
        advice.append("Lifestyle modification + 1-month BP monitoring")
        risk = max_risk(risk, "MODERATE")
        score += 2
    elif stage == "ELEVATED":
        flags.append(f"Elevated BP: {sbp}/{dbp} mmHg")
        advice.append("Reduce salt, increase activity, recheck in 3 months")
        score += 1

    # risk factors
    if age >= 55 and sex.lower() == "m":
        score += 2
        flags.append("Age ≥55 male — increased CVD risk")
    elif age >= 65:
        score += 2
        flags.append("Age ≥65 — increased CVD risk")

    if smoker:
        score += 2
        flags.append("Current smoker")
        advice.append("Smoking cessation counseling")

    if diabetic:
        score += 2
        flags.append("Diabetes — significant CVD risk multiplier")
        advice.append("Strict glucose and BP control essential")

    b = bmi(weight_kg, height_cm)
    if b and b >= 30:
        score += 1
        flags.append(f"Obese: BMI {b}")
        advice.append("Weight reduction — target 5-10% loss")
    elif b and b >= 25:
        score += 1
        flags.append(f"Overweight: BMI {b}")

    if family_history_cvd:
        score += 1
        flags.append("Family history of CVD/heart attack")

    # symptoms
    if chest_pain:
        flags.append("Chest pain reported")
        advice.append("URGENT — rule out angina/ACS, REFER")
        risk = "DANGER"
    if breathlessness_on_exertion:
        flags.append("Breathlessness on exertion")
        advice.append("Assess for heart failure / coronary disease")
        risk = max_risk(risk, "HIGH")
    if palpitations:
        flags.append("Palpitations — screen for arrhythmia")
    if leg_swelling:
        flags.append("Leg swelling — possible heart failure or venous disease")
        risk = max_risk(risk, "MODERATE")

    # final risk
    if risk != "DANGER":
        if score >= 6:
            risk = "HIGH"
        elif score >= 3:
            risk = max_risk(risk, "MODERATE")

    if not flags:
        advice.append("No significant CVD risk factors identified")
    else:
        if risk == "LOW":
            advice.append("Lifestyle: low salt, exercise 30min/day, no smoking")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))
