"""
Module: Anemia Support (Women)
DISCLAIMER: Screening only. Clinical confirmation needed.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class AnemiaModule(BaseModule):
    module_id = "anemia"
    module_name = "Anemia Screening"

    symptom_questions = [
        ("pale_conjunctiva",  "Are your inner eyelids pale?", bool),
        ("pale_nails",        "Are your fingernail beds pale or white?", bool),
        ("pale_tongue",       "Is your tongue or lips pale?", bool),
        ("fatigue",           "Do you feel extreme tiredness / fatigue?", bool),
        ("breathless_rest",   "Do you feel breathless even when at rest?", bool),
        ("dizziness",         "Do you feel dizzy or faint?", bool),
        ("pica",              "Do you crave eating mud, chalk, ice, or clay?", bool),
        ("pregnant",          "Are you currently pregnant?", bool),
        ("months_pregnant",   "If pregnant, how many months?", int),
        ("worm_treatment",    "Have you had deworming done in the last 6 months?", bool),
    ]

    red_flag_keys = ["breathless_rest", "dizziness"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        clinical_signs = sum([
            bool(answers.get("pale_conjunctiva")),
            bool(answers.get("pale_nails")),
            bool(answers.get("pale_tongue")),
        ])

        if clinical_signs >= 2:
            flags.append(ScreeningFlag(code="ANEMIA_CLINICAL_SIGNS", label="Multiple pallor signs — possible anemia", is_red_flag=False))
        if answers.get("breathless_rest"):
            flags.append(ScreeningFlag(code="ANEMIA_SEVERE", label="Breathlessness at rest — possible severe anemia", is_red_flag=True))
        if answers.get("dizziness"):
            flags.append(ScreeningFlag(code="ANEMIA_DIZZINESS", label="Dizziness — possible anemia symptom", is_red_flag=False))
        if answers.get("pica"):
            flags.append(ScreeningFlag(code="ANEMIA_PICA", label="Pica behaviour — strong anemia indicator", is_red_flag=False))
        if answers.get("pregnant") and clinical_signs >= 1:
            flags.append(ScreeningFlag(code="ANEMIA_PREGNANT", label="Anemia signs in pregnant woman — refer for Hb test", is_red_flag=False))

        # Vital-based
        if vitals.pulse_rate and vitals.pulse_rate > 100:
            flags.append(ScreeningFlag(code="ANEMIA_TACHY", label=f"Rapid pulse {vitals.pulse_rate} bpm — may indicate anemia", is_red_flag=False))
        if vitals.spo2 and vitals.spo2 < 94:
            flags.append(ScreeningFlag(code="ANEMIA_LOW_SPO2", label=f"SpO₂ {vitals.spo2}% — low oxygen", is_red_flag=True))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = [
            "Encourage iron-rich foods: green leafy vegetables, lentils, jaggery, meat.",
            "Take IFA (Iron-Folic Acid) tablets as prescribed — do not stop even if stool turns dark.",
            "Do not drink tea/coffee with meals as it reduces iron absorption.",
        ]
        codes = [f.code for f in flags]
        if "ANEMIA_SEVERE" in codes or "ANEMIA_LOW_SPO2" in codes:
            steps.insert(0, "Refer to PHC immediately for Hb test and treatment.")
        return steps
