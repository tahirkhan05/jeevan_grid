"""
Module: Newborn Danger Signs (0-28 days)
Early referral — newborns deteriorate rapidly.
DISCLAIMER: Screening only. IMNCI-based rules.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class NewbornDangerModule(BaseModule):
    module_id = "newborn_danger"
    module_name = "Newborn Danger Signs (0-28 days)"

    symptom_questions = [
        ("age_days",            "Age of newborn in days (0-28)?", int),
        ("not_feeding",         "Not feeding well or refusing breast?", bool),
        ("convulsions",         "Convulsions or abnormal movements?", bool),
        ("fast_breathing",      "Fast breathing (>60/min) or very slow breathing?", bool),
        ("chest_indrawing",     "Severe chest indrawing?", bool),
        ("grunting",            "Grunting or moaning sound?", bool),
        ("cyanosis",            "Blue colour around lips or body?", bool),
        ("very_cold",           "Feels very cold to touch (hypothermia)?", bool),
        ("jaundice_1day",       "Yellow colour of skin within first 24 hours?", bool),
        ("jaundice_feet",       "Yellow colour reaching palms and soles?", bool),
        ("umbilical_red",       "Redness or pus at umbilicus (navel)?", bool),
        ("skin_pustules",       "More than 10 skin pustules or large blisters?", bool),
        ("bulging_fontanelle",  "Bulging soft spot on head when not crying?", bool),
        ("very_lethargic",      "Very sleepy — cannot be woken?", bool),
        ("weight_grams",        "Birth weight in grams (if known)?", int),
    ]

    red_flag_keys = [
        "convulsions", "cyanosis", "not_feeding", "very_lethargic",
        "chest_indrawing", "jaundice_1day", "jaundice_feet", "bulging_fontanelle",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Critical danger signs
        if answers.get("convulsions"):
            flags.append(ScreeningFlag(code="NB_CONVULSION", label="Convulsions — serious newborn danger sign", is_red_flag=True))
        if answers.get("cyanosis"):
            flags.append(ScreeningFlag(code="NB_CYANOSIS", label="Cyanosis — critically low oxygen", is_red_flag=True))
        if answers.get("not_feeding"):
            flags.append(ScreeningFlag(code="NB_NOT_FEEDING", label="Not feeding well — urgent assessment needed", is_red_flag=True))
        if answers.get("very_lethargic"):
            flags.append(ScreeningFlag(code="NB_LETHARGIC", label="Cannot be woken — danger sign", is_red_flag=True))
        if answers.get("chest_indrawing"):
            flags.append(ScreeningFlag(code="NB_CHEST_INDRAW", label="Severe chest indrawing — respiratory distress", is_red_flag=True))
        if answers.get("bulging_fontanelle"):
            flags.append(ScreeningFlag(code="NB_BULGE_FONT", label="Bulging fontanelle — possible meningitis", is_red_flag=True))

        # Jaundice
        if answers.get("jaundice_1day"):
            flags.append(ScreeningFlag(code="NB_JAUNDICE_EARLY", label="Jaundice within 24h — pathological jaundice risk", is_red_flag=True))
        if answers.get("jaundice_feet"):
            flags.append(ScreeningFlag(code="NB_JAUNDICE_SEVERE", label="Jaundice reaching palms/soles — severe jaundice", is_red_flag=True))

        # Infection signs
        if answers.get("umbilical_red"):
            flags.append(ScreeningFlag(code="NB_UMBILICAL_INF", label="Umbilical infection signs", is_red_flag=False))
        if answers.get("skin_pustules"):
            flags.append(ScreeningFlag(code="NB_SKIN_INFECTION", label="Skin pustules — possible skin infection", is_red_flag=False))

        # Hypothermia
        if answers.get("very_cold") or (vitals.temperature and vitals.temperature < 36.0):
            flags.append(ScreeningFlag(code="NB_HYPOTHERMIA", label="Hypothermia — newborn is cold", is_red_flag=True))

        # Breathing
        if answers.get("fast_breathing"):
            flags.append(ScreeningFlag(code="NB_FAST_BREATHING", label="Abnormal breathing rate", is_red_flag=True))
        if vitals.respiratory_rate and vitals.respiratory_rate > 60:
            flags.append(ScreeningFlag(code="NB_TACHY_RR", label=f"RR {vitals.respiratory_rate}/min — above 60/min threshold", is_red_flag=True))

        # Low birth weight
        weight = answers.get("weight_grams") or 0
        if 0 < weight < 1500:
            flags.append(ScreeningFlag(code="NB_VLBW", label=f"Very low birth weight: {weight}g — needs NICU", is_red_flag=True))
        elif 1500 <= weight < 2500:
            flags.append(ScreeningFlag(code="NB_LBW", label=f"Low birth weight: {weight}g — close monitoring needed", is_red_flag=False))

        # SpO2 in newborn
        if vitals.spo2 and vitals.spo2 < 90:
            flags.append(ScreeningFlag(code="NB_LOW_SPO2", label=f"SpO₂ {vitals.spo2}% — critically low in newborn", is_red_flag=True))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = ["ALL danger signs in newborns require immediate referral to FRU/hospital."]
        if "NB_HYPOTHERMIA" in codes:
            steps.append("Skin-to-skin contact with mother (Kangaroo Care). Cover with warm cloth.")
        if "NB_JAUNDICE_EARLY" in codes or "NB_JAUNDICE_SEVERE" in codes:
            steps.append("Do NOT expose to direct sunlight as first-aid — refer for phototherapy immediately.")
        if "NB_NOT_FEEDING" in codes:
            steps.append("Try to breastfeed. If not able, refer without delay.")
        if "NB_CONVULSION" in codes:
            steps.append("Place flat, turn head to side, clear airway. Refer immediately.")
        steps.append("Do not apply anything to umbilicus except clean water unless instructed by health worker.")
        return steps
