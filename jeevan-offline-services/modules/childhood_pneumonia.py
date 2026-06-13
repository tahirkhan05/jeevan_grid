"""
Module: Childhood Pneumonia Screening
DISCLAIMER: Screening only. WHO IMCI-based rules. Must be validated by doctors.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class ChildhoodPneumoniaModule(BaseModule):
    module_id = "childhood_pneumonia"
    module_name = "Childhood Pneumonia Screening"

    symptom_questions = [
        ("age_months",          "Age of child in months?", int),
        ("cough_days",          "How many days has child had cough?", int),
        ("fast_breathing",      "Is the child breathing fast (you can see it clearly)?", bool),
        ("chest_indrawing",     "Chest pulling in with each breath?", bool),
        ("grunting",            "Grunting sound while breathing?", bool),
        ("nostrils_flaring",    "Nostrils flaring with each breath?", bool),
        ("unable_to_feed",      "Too weak to breastfeed or drink?", bool),
        ("convulsions",         "Convulsions or fits now or in last 24h?", bool),
        ("unusually_sleepy",    "Unusually sleepy / hard to wake?", bool),
        ("stridor",             "Noisy breathing or crowing sound?", bool),
        ("fever",               "Fever?", bool),
        ("cyanosis",            "Blue or dark colour around lips or fingertips?", bool),
    ]

    red_flag_keys = [
        "chest_indrawing", "convulsions", "unable_to_feed",
        "unusually_sleepy", "cyanosis", "grunting",
    ]

    # WHO IMCI fast breathing thresholds by age
    FAST_BREATHING_THRESHOLDS = {
        (0, 2): 60,    # <2 months: ≥60/min
        (2, 12): 50,   # 2-11 months: ≥50/min
        (12, 60): 40,  # 1-4 years: ≥40/min
    }

    def _fast_breathing_threshold(self, age_months: int) -> int:
        for (lo, hi), threshold in self.FAST_BREATHING_THRESHOLDS.items():
            if lo <= age_months < hi:
                return threshold
        return 40  # default for older child

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []
        age = answers.get("age_months") or 0

        # General danger signs (IMCI)
        if answers.get("convulsions"):
            flags.append(ScreeningFlag(code="PNEU_CONVULSION", label="Convulsions — general danger sign", is_red_flag=True))
        if answers.get("unable_to_feed"):
            flags.append(ScreeningFlag(code="PNEU_UNABLE_FEED", label="Unable to feed — general danger sign", is_red_flag=True))
        if answers.get("unusually_sleepy"):
            flags.append(ScreeningFlag(code="PNEU_LETHARGIC", label="Lethargic or unconscious — general danger sign", is_red_flag=True))
        if answers.get("cyanosis"):
            flags.append(ScreeningFlag(code="PNEU_CYANOSIS", label="Cyanosis — critically low oxygen", is_red_flag=True))

        # Severe pneumonia signs
        if answers.get("chest_indrawing"):
            flags.append(ScreeningFlag(code="PNEU_CHEST_INDRAW", label="Chest indrawing — severe pneumonia sign", is_red_flag=True))
        if answers.get("grunting"):
            flags.append(ScreeningFlag(code="PNEU_GRUNTING", label="Grunting breathing — respiratory distress", is_red_flag=True))
        if answers.get("stridor"):
            flags.append(ScreeningFlag(code="PNEU_STRIDOR", label="Stridor — airway obstruction concern", is_red_flag=True))
        if answers.get("nostrils_flaring"):
            flags.append(ScreeningFlag(code="PNEU_NASAL_FLARE", label="Nasal flaring — breathing difficulty", is_red_flag=False))

        # Fast breathing by WHO threshold
        threshold = self._fast_breathing_threshold(age)
        if vitals.respiratory_rate and vitals.respiratory_rate >= threshold:
            flags.append(ScreeningFlag(
                code="PNEU_FAST_BREATHING",
                label=f"Fast breathing {vitals.respiratory_rate}/min (threshold for age: {threshold}/min)",
                value=str(vitals.respiratory_rate),
                is_red_flag=False,
            ))

        # SpO2
        if vitals.spo2 is not None:
            if vitals.spo2 < 90:
                flags.append(ScreeningFlag(code="PNEU_CRITICAL_SPO2", label=f"SpO₂ {vitals.spo2}% — critically low", is_red_flag=True))
            elif vitals.spo2 < 94:
                flags.append(ScreeningFlag(code="PNEU_LOW_SPO2", label=f"SpO₂ {vitals.spo2}% — below normal", is_red_flag=False))

        # Fever
        if vitals.temperature and vitals.temperature >= 38.5:
            flags.append(ScreeningFlag(code="PNEU_FEVER", label=f"Fever {vitals.temperature}°C", is_red_flag=False))

        # Cough >14 days
        if (answers.get("cough_days") or 0) > 14:
            flags.append(ScreeningFlag(code="PNEU_CHRONIC_COUGH", label="Cough >14 days — TB screening needed", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = []
        critical = {"PNEU_CYANOSIS", "PNEU_CHEST_INDRAW", "PNEU_CONVULSION", "PNEU_LETHARGIC", "PNEU_CRITICAL_SPO2"}
        if critical & set(codes):
            steps.append("REFER TO HOSPITAL IMMEDIATELY. Do not wait.")
            steps.append("Keep child upright or in mother's lap. Ensure airway is clear.")
            steps.append("Do not give food or water if unconscious or having fits.")
        else:
            steps.append("Keep child warm. Continue breastfeeding if able.")
            steps.append("Sponge with lukewarm water if fever is high.")
            steps.append("Refer to PHC — do not give antibiotics without prescription.")
        if "PNEU_CHRONIC_COUGH" in codes:
            steps.append("Cough >14 days: refer for TB sputum test at PHC.")
        return steps
