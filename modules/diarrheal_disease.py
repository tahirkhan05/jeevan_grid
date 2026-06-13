"""
Module: Acute Diarrheal Disease / Water-borne Outbreak
DISCLAIMER: Screening only.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class DiarrhealDiseaseModule(BaseModule):
    module_id = "diarrheal_disease"
    module_name = "Acute Diarrheal Disease / Water-borne Outbreak"

    symptom_questions = [
        ("loose_stools_day",    "How many loose stools have you had in the last 24 hours?", int),
        ("blood_in_stool",      "Is there blood in your stool?", bool),
        ("vomiting",            "Are you vomiting?", bool),
        ("unable_to_drink",     "Are you unable to drink or keep fluids down?", bool),
        ("sunken_eyes",         "Do your eyes appear sunken?", bool),
        ("dry_mouth",           "Do you have a very dry mouth and lips?", bool),
        ("skin_pinch",          "Does pinched skin on your hand go back slowly (more than 2 seconds)?", bool),
        ("no_urine_8h",         "Have you not passed urine in the last 8 hours?", bool),
        ("unconscious",         "Are you feeling very weak or have you lost consciousness?", bool),
        ("age_months",          "If this is for a child, their age in months?", int),
        ("multiple_cases",      "Are there multiple people in your area with the same symptoms?", bool),
        ("common_water_source", "Do the affected people share a water source?", bool),
    ]

    red_flag_keys = [
        "blood_in_stool", "unable_to_drink", "unconscious", "no_urine_8h",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Dehydration assessment
        dehydration_signs = sum([
            bool(answers.get("sunken_eyes")),
            bool(answers.get("dry_mouth")),
            bool(answers.get("skin_pinch")),
            bool(answers.get("no_urine_8h")),
        ])
        if dehydration_signs >= 2:
            flags.append(ScreeningFlag(code="DIARR_SEVERE_DEHYDR", label=f"Severe dehydration signs ({dehydration_signs}) — IV fluids may be needed", is_red_flag=True))
        elif dehydration_signs == 1:
            flags.append(ScreeningFlag(code="DIARR_SOME_DEHYDR", label="Some dehydration — ORS urgently needed", is_red_flag=False))

        if answers.get("unable_to_drink"):
            flags.append(ScreeningFlag(code="DIARR_UNABLE_DRINK", label="Cannot drink — cannot use ORS at home", is_red_flag=True))
        if answers.get("unconscious"):
            flags.append(ScreeningFlag(code="DIARR_UNCONS", label="Unconscious — severe dehydration or shock", is_red_flag=True))
        if answers.get("blood_in_stool"):
            flags.append(ScreeningFlag(code="DIARR_DYSENTERY", label="Blood in stool — possible dysentery", is_red_flag=True))
        if (answers.get("loose_stools_day") or 0) >= 10:
            flags.append(ScreeningFlag(code="DIARR_FREQUENT", label=f"Very frequent stools ({answers['loose_stools_day']}/day) — high dehydration risk", is_red_flag=False))

        # Vital flags
        if vitals.temperature and vitals.temperature >= 38.5:
            flags.append(ScreeningFlag(code="DIARR_FEVER", label=f"Fever {vitals.temperature}°C with diarrhea", is_red_flag=False))
        if vitals.pulse_rate and vitals.pulse_rate > 110:
            flags.append(ScreeningFlag(code="DIARR_SHOCK_TACHY", label=f"Rapid pulse {vitals.pulse_rate} bpm — possible dehydration shock", is_red_flag=True))

        # Outbreak cluster detection
        if answers.get("multiple_cases"):
            flags.append(ScreeningFlag(code="DIARR_CLUSTER", label="Multiple cases in area — possible outbreak, report to PHC", is_red_flag=False))
        if answers.get("common_water_source") and answers.get("multiple_cases"):
            flags.append(ScreeningFlag(code="DIARR_WATER_SOURCE", label="Common water source involved — water-borne outbreak possible", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = []
        if "DIARR_SEVERE_DEHYDR" in codes or "DIARR_UNABLE_DRINK" in codes or "DIARR_UNCONS" in codes:
            steps.append("REFER TO PHC IMMEDIATELY — IV fluid rehydration likely needed.")
        else:
            steps.append("Start ORS immediately — 1 packet in 1 litre of clean boiled water.")
            steps.append("Give small sips of ORS frequently — do not give plain water alone.")
            steps.append("Continue breastfeeding infants.")
        if "DIARR_CLUSTER" in codes or "DIARR_WATER_SOURCE" in codes:
            steps.append("Report outbreak cluster to PHC/health officer immediately.")
            steps.append("Advise community: boil or chlorinate water. Use covered containers.")
        steps.append("Zinc tablets for children (10-20 mg/day for 14 days) — from PHC.")
        steps.append("Wash hands with soap before food and after toilet.")
        return steps
