"""
Diabetes risk screening
Rules: ADA / WHO guidelines
- Risk scoring without lab
- If glucose available: diagnostic classification
- Foot / eye / kidney complication flags
"""

from engine import _result, max_risk, bmi

# ── Glucose classification ────────────────────────────────────────────────────

def classify_glucose(fasting=None, random=None, hba1c=None):
    flags, advice = [], []
    risk = "LOW"

    if fasting is not None:
        if fasting >= 126:
            flags.append(f"Fasting glucose {fasting} mg/dL — Diabetes range")
            advice.append("Confirm with repeat fasting glucose or HbA1c — REFER")
            risk = "HIGH"
        elif fasting >= 100:
            flags.append(f"Fasting glucose {fasting} mg/dL — Prediabetes range")
            advice.append("Lifestyle intervention now — prevent progression to diabetes")
            risk = "MODERATE"
        else:
            advice.append(f"Fasting glucose {fasting} mg/dL — Normal")

    if random is not None:
        if random >= 200:
            flags.append(f"Random glucose {random} mg/dL — Diabetes criteria met")
            advice.append("Confirm diagnosis, start management — REFER")
            risk = max_risk(risk, "HIGH")
        elif random >= 140:
            flags.append(f"Random glucose {random} mg/dL — Impaired glucose tolerance")
            risk = max_risk(risk, "MODERATE")

    if hba1c is not None:
        if hba1c >= 6.5:
            flags.append(f"HbA1c {hba1c}% — Diabetes")
            advice.append("Start lifestyle + medication management")
            risk = max_risk(risk, "HIGH")
        elif hba1c >= 5.7:
            flags.append(f"HbA1c {hba1c}% — Prediabetes")
            risk = max_risk(risk, "MODERATE")
        else:
            advice.append(f"HbA1c {hba1c}% — Normal")

    return _result(risk, flags, advice, referral=(risk == "HIGH"))


# ── Risk scoring (no lab) ─────────────────────────────────────────────────────

def assess_diabetes_risk(
    age: int,
    weight_kg: float,
    height_cm: float,
    family_history: bool,
    hypertensive: bool,
    physically_inactive: bool,
    frequent_urination: bool,
    excessive_thirst: bool,
    unexplained_weight_loss: bool,
    blurred_vision: bool,
    slow_wound_healing: bool,
    tingling_feet: bool,
    gestational_diabetes_hx: bool = False
):
    flags, advice = [], []
    risk = "LOW"
    score = 0

    b = bmi(weight_kg, height_cm)
    if b:
        if b >= 30:
            score += 3
            flags.append(f"Obese: BMI {b}")
        elif b >= 25:
            score += 2
            flags.append(f"Overweight: BMI {b}")

    if age >= 45:
        score += 2
        flags.append(f"Age {age} — risk increases after 45")
    elif age >= 35:
        score += 1

    if family_history:
        score += 2
        flags.append("Family history of diabetes")

    if hypertensive:
        score += 1
        flags.append("Hypertension — associated with insulin resistance")

    if physically_inactive:
        score += 1
        flags.append("Physically inactive")
        advice.append("150 min moderate activity per week recommended")

    if gestational_diabetes_hx:
        score += 3
        flags.append("History of gestational diabetes — high lifetime risk")

    # symptoms (RED FLAGS regardless of score)
    symptoms = {
        "Frequent urination (polyuria)": frequent_urination,
        "Excessive thirst (polydipsia)": excessive_thirst,
        "Unexplained weight loss": unexplained_weight_loss,
        "Blurred vision": blurred_vision,
        "Slow wound healing": slow_wound_healing,
        "Tingling/numbness in feet (neuropathy)": tingling_feet,
    }

    symptom_count = 0
    for label, present in symptoms.items():
        if present:
            flags.append(label)
            symptom_count += 1

    if symptom_count >= 2:
        risk = "HIGH"
        advice.append("Multiple diabetes symptoms — REFER for glucose test urgently")
    elif symptom_count == 1:
        risk = max_risk(risk, "MODERATE")
        advice.append("Symptom present — test fasting glucose")

    # risk from score
    if risk != "HIGH":
        if score >= 6:
            risk = max_risk(risk, "HIGH")
            advice.append("High diabetes risk score — refer for screening")
        elif score >= 3:
            risk = max_risk(risk, "MODERATE")
            advice.append("Moderate risk — annual fasting glucose check recommended")

    if tingling_feet or slow_wound_healing:
        advice.append("Possible diabetic complications — foot care education essential")

    if not flags:
        advice.append("Low diabetes risk. Reassess in 3 years or if symptoms develop.")

    return _result(risk, flags, advice, referral=(risk == "HIGH"))
