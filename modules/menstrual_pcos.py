"""
Module: Menstrual / PCOS Tracker (Women)
DISCLAIMER: Screening only. Not a diagnostic tool.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class MenstrualPCOSModule(BaseModule):
    module_id = "menstrual_pcos"
    module_name = "Menstrual / PCOS Screening"

    symptom_questions = [
        ("cycle_regular",       "Is your menstrual cycle regular (every 21-35 days)?", bool),
        ("missed_periods",      "Have you missed 3 or more periods (and you are not pregnant)?", bool),
        ("heavy_bleeding",      "Do you have very heavy bleeding (soaking more than 1 pad per hour)?", bool),
        ("bleeding_days",       "How many days of bleeding per cycle?", int),
        ("severe_pain",         "Do you have severe pain that stops your daily activities?", bool),
        ("facial_hair",         "Do you have excess hair on your face, chest, or back?", bool),
        ("hair_loss",           "Is your hair thinning or falling?", bool),
        ("weight_gain",         "Have you had unexplained weight gain recently?", bool),
        ("acne_severe",         "Do you have severe acne?", bool),
        ("skin_darkening",      "Is there darkening of skin around your neck or armpits?", bool),
        ("difficulty_conceiving","Have you had difficulty getting pregnant for more than 1 year?", bool),
    ]

    red_flag_keys = ["heavy_bleeding", "missed_periods"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        if answers.get("heavy_bleeding"):
            flags.append(ScreeningFlag(code="MENS_HEAVY", label="Heavy menstrual bleeding — refer for evaluation", is_red_flag=True))
        if answers.get("missed_periods"):
            flags.append(ScreeningFlag(code="MENS_IRREGULAR", label="3+ missed periods (non-pregnancy) — needs evaluation", is_red_flag=False))
        if answers.get("severe_pain"):
            flags.append(ScreeningFlag(code="MENS_DYSMENORRHEA", label="Severe menstrual pain — possible dysmenorrhea", is_red_flag=False))
        if answers.get("bleeding_days") and answers["bleeding_days"] > 7:
            flags.append(ScreeningFlag(code="MENS_PROLONGED", label=f"Prolonged bleeding: {answers['bleeding_days']} days", is_red_flag=False))

        # PCOS indicators — check for cluster of 2+ signs
        pcos_signs = sum([
            bool(answers.get("facial_hair")),
            bool(answers.get("hair_loss")),
            bool(answers.get("acne_severe")),
            bool(answers.get("weight_gain")),
            bool(answers.get("skin_darkening")),
            not bool(answers.get("cycle_regular")),
        ])
        if pcos_signs >= 3:
            flags.append(ScreeningFlag(code="PCOS_RISK", label=f"Multiple PCOS-associated signs ({pcos_signs}) — refer for evaluation", is_red_flag=False))
        if answers.get("difficulty_conceiving") and pcos_signs >= 1:
            flags.append(ScreeningFlag(code="PCOS_INFERTILITY", label="Possible fertility concern with PCOS signs", is_red_flag=False))

        # BMI as risk factor
        if vitals.bmi and vitals.bmi >= 25:
            flags.append(ScreeningFlag(code="PCOS_OVERWEIGHT", label=f"Overweight (BMI {vitals.bmi}) — worsens PCOS risk", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = ["Track menstrual dates — date of start, duration, and heaviness."]
        codes = [f.code for f in flags]
        if "MENS_HEAVY" in codes:
            steps.append("For heavy bleeding: rest, use multiple pads, refer to PHC same day.")
        if "PCOS_RISK" in codes:
            steps.append("Healthy weight and regular physical activity help manage PCOS symptoms.")
        steps.append("Refer to doctor — do not self-medicate with hormonal supplements.")
        return steps
