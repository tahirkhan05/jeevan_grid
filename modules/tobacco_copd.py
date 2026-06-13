"""
Module: Tobacco / COPD Support (Men)
DISCLAIMER: Screening only.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class TobaccoCOPDModule(BaseModule):
    module_id = "tobacco_copd"
    module_name = "Tobacco / COPD Support"

    symptom_questions = [
        ("smoker",              "Do you currently smoke or use tobacco?", bool),
        ("years_smoking",       "How many years have you been smoking or using tobacco?", int),
        ("packs_per_day",       "Approximately how many cigarettes per day?", int),
        ("morning_cough",       "Do you cough every morning for months?", bool),
        ("chronic_phlegm",      "Do you produce phlegm daily for 3 or more months?", bool),
        ("breathless_stairs",   "Do you feel breathless climbing one flight of stairs?", bool),
        ("breathless_rest",     "Do you feel breathless at rest?", bool),
        ("wheezing",            "Do you hear a wheezing sound when you breathe?", bool),
        ("chest_tightness",     "Do you have chest tightness most mornings?", bool),
        ("recent_worsening",    "Has your breathing worsened in the last 2 weeks?", bool),
        ("oral_lesion",         "Do you have any white patches or sores in your mouth?", bool),
    ]

    red_flag_keys = ["breathless_rest", "recent_worsening"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Pack-year calculation
        pack_years = (answers.get("packs_per_day") or 0) * (answers.get("years_smoking") or 0) / 20
        if pack_years >= 20:
            flags.append(ScreeningFlag(code="COPD_HIGH_PACK_YEARS", label=f"High tobacco exposure: ~{pack_years:.0f} pack-years — COPD risk", is_red_flag=False))

        # COPD symptom cluster
        copd_signs = sum([
            bool(answers.get("morning_cough")),
            bool(answers.get("chronic_phlegm")),
            bool(answers.get("breathless_stairs")),
            bool(answers.get("wheezing")),
            bool(answers.get("chest_tightness")),
        ])
        if copd_signs >= 3:
            flags.append(ScreeningFlag(code="COPD_SYMPTOMS", label=f"Multiple COPD-type symptoms ({copd_signs}) — spirometry needed", is_red_flag=False))

        # Acute exacerbation flags
        if answers.get("breathless_rest"):
            flags.append(ScreeningFlag(code="COPD_ACUTE_EXACERBATION", label="Breathlessness at rest — possible COPD exacerbation", is_red_flag=True))
        if answers.get("recent_worsening"):
            flags.append(ScreeningFlag(code="COPD_WORSENING", label="Worsening breathing — needs urgent evaluation", is_red_flag=True))

        # Oral cancer screening
        if answers.get("oral_lesion") and answers.get("smoker"):
            flags.append(ScreeningFlag(code="ORAL_LESION_RISK", label="Oral white patches in tobacco user — needs examination", is_red_flag=False))

        # SpO2
        if vitals.spo2 is not None:
            if vitals.spo2 < 90:
                flags.append(ScreeningFlag(
                    code="COPD_CRITICAL_SPO2",
                    label=f"SpO₂ {vitals.spo2}% — critically low oxygen",
                    value=str(vitals.spo2),
                    is_red_flag=True,
                ))
            elif vitals.spo2 < 94:
                flags.append(ScreeningFlag(
                    code="COPD_LOW_SPO2",
                    label=f"SpO₂ {vitals.spo2}% — low oxygen saturation",
                    value=str(vitals.spo2),
                    is_red_flag=False,
                ))

        if vitals.respiratory_rate and vitals.respiratory_rate > 25:
            flags.append(ScreeningFlag(
                code="COPD_FAST_BREATHING",
                label=f"Fast breathing {vitals.respiratory_rate}/min — respiratory distress",
                value=str(vitals.respiratory_rate),
                is_red_flag=True,
            ))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = []
        codes = [f.code for f in flags]
        if "COPD_ACUTE_EXACERBATION" in codes or "COPD_CRITICAL_SPO2" in codes:
            steps.append("Sit patient upright. Refer to PHC/hospital immediately.")
            steps.append("Do not lay patient flat. Keep calm and ensure fresh air.")
        else:
            steps.append("Encourage quitting tobacco — refer to nearest cessation centre.")
            steps.append("Avoid indoor smoke: use smokeless chulha / LPG if possible.")
            steps.append("Refer to PHC for breathing assessment (spirometry) and NCD screening.")
        if "ORAL_LESION_RISK" in codes:
            steps.append("Refer for oral examination — do not ignore mouth sores or patches.")
        return steps
