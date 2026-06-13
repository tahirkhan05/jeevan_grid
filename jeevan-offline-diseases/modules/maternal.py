"""
Maternal health module:
- Pregnancy danger signs
- Preeclampsia / hypertensive emergency
- Anemia screening
- ANC visit reminders
- Postpartum danger signs
"""

from engine import _result, max_risk

# ── Pregnancy danger signs ────────────────────────────────────────────────────

DANGER_SIGNS = {
    "heavy_bleeding":       ("Severe vaginal bleeding", "DANGER", "REFER IMMEDIATELY — possible placenta previa/abruption"),
    "severe_headache":      ("Severe headache with visual disturbance", "DANGER", "REFER — possible eclampsia"),
    "visual_disturbance":   ("Blurred vision / seeing spots", "DANGER", "REFER — possible eclampsia"),
    "convulsion":           ("Convulsion/seizure", "DANGER", "REFER IMMEDIATELY — eclampsia"),
    "no_fetal_movement":    ("No fetal movement >12h", "HIGH",   "Go to facility for fetal assessment"),
    "fever":                ("Fever in pregnancy", "HIGH",       "Screen for infection, malaria"),
    "difficulty_breathing": ("Difficulty breathing", "HIGH",     "Assess for cardiac/pulmonary cause, REFER"),
    "abdominal_pain":       ("Severe abdominal pain", "HIGH",    "Rule out ectopic, abruption"),
    "swelling_face_hands":  ("Sudden swelling face/hands", "HIGH","Check BP — possible preeclampsia"),
    "foul_discharge":       ("Foul-smelling vaginal discharge", "MODERATE", "Assess for infection/STI"),
    "burning_urination":    ("Burning urination", "MODERATE",   "Screen for UTI"),
    "vomiting_unable_eat":  ("Persistent vomiting, unable to eat", "MODERATE", "Assess hydration"),
}

def assess_pregnancy(weeks_gestation, sbp, dbp, symptoms: list, proteinuria=False):
    flags, advice = [], []
    risk = "LOW"

    # check symptoms
    for sym in symptoms:
        if sym in DANGER_SIGNS:
            label, lvl, adv = DANGER_SIGNS[sym]
            flags.append(label)
            advice.append(adv)
            risk = max_risk(risk, lvl)

    # preeclampsia rule
    if sbp >= 140 or dbp >= 90:
        flags.append(f"Hypertension in pregnancy: {sbp}/{dbp} mmHg")
        if proteinuria:
            flags.append("Proteinuria present")
            advice.append("REFER — Preeclampsia criteria met")
            risk = "DANGER"
        else:
            advice.append("Monitor BP every 4h, check urine protein")
            risk = max_risk(risk, "HIGH")

    # severe hypertension
    if sbp >= 160 or dbp >= 110:
        flags.append("SEVERE hypertension")
        advice.append("REFER IMMEDIATELY — give antihypertensive before transfer if available")
        risk = "DANGER"

    # trimester-specific
    if weeks_gestation < 12 and "heavy_bleeding" in symptoms:
        advice.append("Early bleeding — rule out miscarriage or ectopic pregnancy urgently")
    if weeks_gestation >= 28 and "no_fetal_movement" not in symptoms:
        advice.append("Counsel: kick count — 10 movements in 2 hours expected")

    if not flags:
        advice.append("No danger signs detected. Continue routine ANC.")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Anemia screening ──────────────────────────────────────────────────────────

def assess_anemia(hb=None, symptoms: list = None):
    """
    hb in g/dL. symptoms: ['pallor','fatigue','palpitations','breathlessness','dizziness']
    Pallor (conjunctival / palm) used as proxy when Hb not available.
    """
    flags, advice = [], []
    risk = "LOW"
    symptoms = symptoms or []

    clinical_score = sum([
        "pallor" in symptoms,
        "fatigue" in symptoms,
        "palpitations" in symptoms,
        "breathlessness" in symptoms,
        "dizziness" in symptoms,
    ])

    if hb is not None:
        if hb < 7.0:
            flags.append(f"Severe anemia: Hb {hb} g/dL")
            advice.append("REFER — transfusion may be needed")
            risk = "DANGER"
        elif hb < 10.0:
            flags.append(f"Moderate anemia: Hb {hb} g/dL")
            advice.append("Daily iron-folate supplement, dietary counseling, follow up in 4 weeks")
            risk = "HIGH"
        elif hb < 11.0:
            flags.append(f"Mild anemia: Hb {hb} g/dL")
            advice.append("Iron supplementation, increase iron-rich foods")
            risk = "MODERATE"
        else:
            advice.append(f"Hb {hb} g/dL — normal")
    else:
        # clinical proxy
        if clinical_score >= 3:
            flags.append("Multiple anemia signs present (clinical screening)")
            advice.append("Refer for Hb test. Start iron-folate empirically.")
            risk = "MODERATE"
        elif clinical_score >= 1:
            flags.append("Possible anemia signs — pallor/fatigue noted")
            advice.append("Recommend Hb test at next facility visit")
            risk = "MODERATE"

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Postpartum danger signs ───────────────────────────────────────────────────

POSTPARTUM_DANGER = {
    "heavy_pph_bleeding":   ("Heavy postpartum bleeding (soaking >1 pad/hour)", "DANGER", "REFER IMMEDIATELY — PPH"),
    "foul_lochia":          ("Foul-smelling lochia", "HIGH",    "Assess for puerperal sepsis"),
    "high_fever_pp":        ("Fever >38°C postpartum", "HIGH",  "Rule out sepsis, mastitis, UTI"),
    "severe_headache_pp":   ("Severe headache postpartum", "HIGH", "Rule out postpartum eclampsia — check BP"),
    "breast_pain":          ("Breast pain / redness", "MODERATE", "Assess for mastitis, support breastfeeding"),
    "wound_discharge":      ("Wound discharge / swelling", "MODERATE", "Wound care, assess for infection"),
    "suicidal_thoughts":    ("Thoughts of self-harm", "DANGER", "REFER — postpartum mental health emergency"),
    "sadness_2weeks":       ("Persistent sadness >2 weeks", "MODERATE", "Screen for postpartum depression"),
}

def assess_postpartum(days_postpartum, symptoms: list, sbp=None, dbp=None):
    flags, advice = [], []
    risk = "LOW"

    for sym in symptoms:
        if sym in POSTPARTUM_DANGER:
            label, lvl, adv = POSTPARTUM_DANGER[sym]
            flags.append(label)
            advice.append(adv)
            risk = max_risk(risk, lvl)

    if sbp and (sbp >= 140) or dbp and (dbp >= 90):
        flags.append(f"Hypertension postpartum: {sbp}/{dbp}")
        advice.append("Postpartum eclampsia risk — REFER if severe")
        risk = max_risk(risk, "HIGH")

    if days_postpartum <= 42:
        advice.append("Within 6-week postpartum period — schedule postnatal check")

    if not flags:
        advice.append("No danger signs. Continue postnatal care.")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))
