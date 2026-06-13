"""
Module: Hypertension / CVD Risk (Men)
DISCLAIMER: Screening only. Not a diagnostic tool.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class HypertensionCVDModule(BaseModule):
    module_id = "hypertension_cvd"
    module_name = "Hypertension / CVD Risk Screening"

    symptom_questions = [
        ("chest_pain",        "Do you have chest pain or tightness?", bool),
        ("chest_pain_exertion","Do you get chest pain when walking or doing physical activity?", bool),
        ("breathless_walk",   "Do you feel breathless when walking even a short distance?", bool),
        ("palpitations",      "Do you feel your heart pounding or beating irregularly?", bool),
        ("severe_headache",   "Do you have a severe headache at the back of your head?", bool),
        ("vision_change",     "Have you had a sudden change in vision?", bool),
        ("slurred_speech",    "Is your speech slurred or is your face drooping (stroke signs)?", bool),
        ("arm_weakness",      "Do you have sudden weakness in one arm or leg?", bool),
        ("known_bp",          "Have you been diagnosed with high blood pressure before?", bool),
        ("family_heart",      "Does your family have a history of heart disease or stroke?", bool),
        ("smoker",            "Do you currently smoke or use tobacco?", bool),
        ("alcohol_daily",     "Do you drink alcohol daily?", bool),
        ("diabetes",          "Have you been diagnosed with diabetes?", bool),
        ("age",               "What is your age?", int),
    ]

    red_flag_keys = ["chest_pain", "slurred_speech", "arm_weakness"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Acute red flags — possible cardiac/stroke emergency
        if answers.get("chest_pain") or answers.get("chest_pain_exertion"):
            flags.append(ScreeningFlag(code="CVD_CHEST_PAIN", label="Chest pain — possible cardiac event", is_red_flag=True))
        if answers.get("slurred_speech") or answers.get("arm_weakness"):
            flags.append(ScreeningFlag(code="CVD_STROKE_SIGNS", label="Stroke warning signs — FAST (Face/Arm/Speech/Time)", is_red_flag=True))
        if answers.get("breathless_walk"):
            flags.append(ScreeningFlag(code="CVD_BREATHLESS", label="Breathlessness on exertion — cardiac concern", is_red_flag=False))
        if answers.get("palpitations"):
            flags.append(ScreeningFlag(code="CVD_PALPITATIONS", label="Palpitations — needs evaluation", is_red_flag=False))
        if answers.get("vision_change"):
            flags.append(ScreeningFlag(code="CVD_VISION", label="Sudden vision change — possible hypertensive event", is_red_flag=False))

        # Risk factor scoring
        risk_score = 0
        if answers.get("known_bp"):
            risk_score += 2
            flags.append(ScreeningFlag(code="CVD_KNOWN_HTN", label="Known hypertension — ensure BP medication adherence"))
        if answers.get("smoker"):
            risk_score += 2
            flags.append(ScreeningFlag(code="CVD_SMOKER", label="Current smoker — major CVD risk factor"))
        if answers.get("diabetes"):
            risk_score += 2
        if answers.get("family_heart"):
            risk_score += 1
        if answers.get("alcohol_daily"):
            risk_score += 1
        age = answers.get("age") or 0
        if age >= 45:
            risk_score += 1

        if risk_score >= 4:
            flags.append(ScreeningFlag(code="CVD_HIGH_RISK", label=f"High CVD risk score ({risk_score}) — refer for full evaluation", is_red_flag=False))
        elif risk_score >= 2:
            flags.append(ScreeningFlag(code="CVD_MODERATE_RISK", label=f"Moderate CVD risk ({risk_score}) — lifestyle counselling needed"))

        # Vital-based BP flags
        if vitals.systolic_bp is not None and vitals.diastolic_bp is not None:
            if vitals.systolic_bp >= 180 or vitals.diastolic_bp >= 120:
                flags.append(ScreeningFlag(
                    code="HTN_CRISIS",
                    label=f"Hypertensive crisis: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg",
                    value=f"{vitals.systolic_bp}/{vitals.diastolic_bp}",
                    is_red_flag=True,
                ))
            elif vitals.systolic_bp >= 140 or vitals.diastolic_bp >= 90:
                flags.append(ScreeningFlag(
                    code="HTN_STAGE2",
                    label=f"Stage 2 hypertension: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg",
                    value=f"{vitals.systolic_bp}/{vitals.diastolic_bp}",
                    is_red_flag=False,
                ))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = []
        codes = [f.code for f in flags]
        if "CVD_CHEST_PAIN" in codes:
            steps.append("Sit patient upright. Keep calm. Refer to hospital IMMEDIATELY.")
            steps.append("Do not give food or water. Do not leave patient alone.")
        if "CVD_STROKE_SIGNS" in codes:
            steps.append("Note time symptoms started. Refer to hospital IMMEDIATELY — brain damage worsens every minute.")
        if "HTN_CRISIS" in codes:
            steps.append("Patient to rest quietly. Avoid exertion. Refer to PHC immediately.")
        if not steps:
            steps.append("Encourage daily BP monitoring if device available.")
            steps.append("Reduce salt intake, quit smoking, walk 30 min daily.")
            steps.append("Refer to PHC for BP medicine review.")
        steps.append("Do not stop prescribed blood pressure medicines without doctor's advice.")
        return steps
