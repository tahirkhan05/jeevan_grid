"""
Rule-based decision engine.
Every scoring function returns:
  { "risk": "LOW"|"MODERATE"|"HIGH"|"DANGER", "flags": [...], "advice": [...], "referral": bool }
"""

import json, os

_threshold_path = os.path.join(os.path.dirname(__file__), "data", "thresholds.json")
with open(_threshold_path) as f:
    T = json.load(f)

V = T["vitals"]
C = T["child"]
M = T["maternal"]

# ── helpers ──────────────────────────────────────────────────────────────────

def _result(risk, flags, advice, referral=False):
    return {"risk": risk, "flags": flags, "advice": advice, "referral": referral}

def bmi(weight_kg, height_cm):
    if height_cm <= 0:
        return None
    return round(weight_kg / ((height_cm / 100) ** 2), 1)

# ── vitals check (universal) ──────────────────────────────────────────────────

def assess_vitals(sbp=None, dbp=None, hr=None, temp=None, spo2=None, rr=None):
    flags, advice = [], []
    risk = "LOW"

    if sbp:
        if sbp >= V["bp_systolic_crisis"]:
            flags.append(f"BP CRISIS: {sbp} mmHg systolic")
            advice.append("REFER IMMEDIATELY — hypertensive crisis")
            risk = "DANGER"
        elif sbp >= V["bp_systolic_high"]:
            flags.append(f"High systolic BP: {sbp} mmHg")
            advice.append("Monitor BP, reduce salt, refer if persistent")
            risk = max_risk(risk, "HIGH")

    if dbp:
        if dbp >= V["bp_diastolic_crisis"]:
            flags.append(f"DBP CRISIS: {dbp} mmHg")
            risk = "DANGER"
        elif dbp >= V["bp_diastolic_high"]:
            flags.append(f"High diastolic BP: {dbp} mmHg")
            risk = max_risk(risk, "HIGH")

    if hr:
        if hr >= V["heart_rate_crisis"]:
            flags.append(f"Tachycardia: HR {hr} bpm")
            advice.append("Check for fever, dehydration, blood loss")
            risk = max_risk(risk, "HIGH")
        elif hr < V["heart_rate_low"]:
            flags.append(f"Bradycardia: HR {hr} bpm")
            risk = max_risk(risk, "MODERATE")

    if temp:
        if temp >= V["temp_crisis"]:
            flags.append(f"HYPERPYREXIA: {temp}°C")
            advice.append("Cool patient immediately, REFER")
            risk = "DANGER"
        elif temp >= V["temp_high_fever"]:
            flags.append(f"High fever: {temp}°C")
            advice.append("Antipyretic, fluids, screen for malaria/dengue")
            risk = max_risk(risk, "HIGH")
        elif temp >= V["temp_fever"]:
            flags.append(f"Fever: {temp}°C")
            risk = max_risk(risk, "MODERATE")
        elif temp < V["temp_low"]:
            flags.append(f"Hypothermia: {temp}°C")
            risk = max_risk(risk, "HIGH")

    if spo2:
        if spo2 < V["spo2_crisis"]:
            flags.append(f"CRITICAL SpO2: {spo2}%")
            advice.append("Oxygen support needed, REFER IMMEDIATELY")
            risk = "DANGER"
        elif spo2 < V["spo2_low"]:
            flags.append(f"Low SpO2: {spo2}%")
            advice.append("Monitor breathing, consider referral")
            risk = max_risk(risk, "HIGH")

    if rr:
        if rr > V["rr_high_adult"]:
            flags.append(f"Rapid breathing: {rr}/min")
            risk = max_risk(risk, "HIGH")

    if not flags:
        advice.append("Vitals within normal range")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


RISK_ORDER = ["LOW", "MODERATE", "HIGH", "DANGER"]

def max_risk(a, b):
    return a if RISK_ORDER.index(a) >= RISK_ORDER.index(b) else b
