"""
Module: Maternal Emergency
Danger signs + immediate referral for active obstetric emergencies.
DISCLAIMER: Screening only. Not a diagnostic tool.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag, EmergencyLevel
from models.patient import Vitals

class MaternalEmergencyModule(BaseModule):
    module_id = "maternal_emergency"
    module_name = "Maternal Emergency"

    symptom_questions = [
        ("postpartum",          "Is this after your delivery (postpartum)?", bool),
        ("heavy_bleeding",      "Are you having heavy bleeding — soaking a pad in under 15 minutes?", bool),
        ("retained_placenta",   "Was the placenta not delivered more than 30 minutes after the baby?", bool),
        ("convulsions",         "Have you had convulsions or fits?", bool),
        ("unconscious",         "Have you lost consciousness or been unresponsive?", bool),
        ("high_fever_chills",   "Do you have high fever with chills (possible infection)?", bool),
        ("severe_abd_pain",     "Do you have severe lower abdominal pain?", bool),
        ("foul_discharge",      "Do you have foul-smelling vaginal discharge?", bool),
        ("no_urine",            "Have you not passed urine in more than 8 hours?", bool),
        ("breast_engorgement",  "Do you have severe breast pain or a hard swollen breast?", bool),
    ]

    red_flag_keys = [
        "heavy_bleeding", "retained_placenta", "convulsions",
        "unconscious", "high_fever_chills", "severe_abd_pain",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        if answers.get("heavy_bleeding"):
            flags.append(ScreeningFlag(code="MAT_PPH", label="Possible postpartum hemorrhage — heavy bleeding", is_red_flag=True))
        if answers.get("retained_placenta"):
            flags.append(ScreeningFlag(code="MAT_RETAINED_PLACENTA", label="Retained placenta", is_red_flag=True))
        if answers.get("convulsions"):
            flags.append(ScreeningFlag(code="MAT_ECLAMPSIA", label="Convulsions — eclampsia risk", is_red_flag=True))
        if answers.get("unconscious"):
            flags.append(ScreeningFlag(code="MAT_UNCONS", label="Unconscious patient", is_red_flag=True))
        if answers.get("high_fever_chills"):
            flags.append(ScreeningFlag(code="MAT_SEPSIS", label="High fever — possible puerperal sepsis", is_red_flag=True))
        if answers.get("severe_abd_pain"):
            flags.append(ScreeningFlag(code="MAT_ABD", label="Severe abdominal pain", is_red_flag=True))
        if answers.get("foul_discharge"):
            flags.append(ScreeningFlag(code="MAT_DISCHARGE", label="Foul vaginal discharge — possible infection", is_red_flag=False))
        if answers.get("no_urine"):
            flags.append(ScreeningFlag(code="MAT_URINE", label="No urine output >8h — possible complication", is_red_flag=False))
        if answers.get("breast_engorgement"):
            flags.append(ScreeningFlag(code="MAT_BREAST", label="Breast engorgement — possible mastitis", is_red_flag=False))

        # Vital flags
        if vitals.systolic_bp and vitals.diastolic_bp:
            if vitals.systolic_bp >= 160 or vitals.diastolic_bp >= 110:
                flags.append(ScreeningFlag(
                    code="MAT_SEVERE_HTN",
                    label=f"Severe hypertension: {vitals.systolic_bp}/{vitals.diastolic_bp}",
                    value=f"{vitals.systolic_bp}/{vitals.diastolic_bp}",
                    is_red_flag=True,
                ))
        if vitals.pulse_rate and vitals.pulse_rate > 110:
            flags.append(ScreeningFlag(
                code="MAT_TACHY",
                label=f"Rapid pulse {vitals.pulse_rate} bpm — possible shock",
                value=str(vitals.pulse_rate),
                is_red_flag=True,
            ))
        if vitals.systolic_bp and vitals.systolic_bp < 90:
            flags.append(ScreeningFlag(
                code="MAT_SHOCK_BP",
                label=f"Low BP {vitals.systolic_bp} mmHg — shock risk",
                value=str(vitals.systolic_bp),
                is_red_flag=True,
            ))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = ["REFER IMMEDIATELY to nearest FRU/CHC with delivery facilities."]
        codes = [f.code for f in flags]
        if "MAT_PPH" in codes:
            steps.append("Massage uterus gently. Keep mother warm. Do not delay transport.")
        if "MAT_ECLAMPSIA" in codes:
            steps.append("Place on left side. Protect from injury. Do not put anything in mouth.")
        if "MAT_UNCONS" in codes:
            steps.append("Check breathing. Recovery position. Shout for help immediately.")
        if "MAT_SEPSIS" in codes:
            steps.append("Keep mother cool with wet cloth. Do not delay referral.")
        steps.append("Do not give any medicines without a doctor's instruction.")
        return steps
