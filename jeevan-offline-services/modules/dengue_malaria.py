"""
Module: Dengue / Malaria Fever Cluster (Outbreak Heat-map)
DISCLAIMER: Screening only. Lab test (RDT) required for confirmation.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class DengueMalariaModule(BaseModule):
    module_id = "dengue_malaria"
    module_name = "Dengue / Malaria Fever Screening"

    symptom_questions = [
        ("fever_days",          "How many days has the fever lasted?", int),
        ("high_fever",          "Did the fever start suddenly and feel very high?", bool),
        ("chills_rigors",       "Are there chills or shivering attacks?", bool),
        ("severe_headache",     "Do you have a severe headache?", bool),
        ("pain_behind_eyes",    "Do you have pain behind your eyes?", bool),
        ("joint_bone_pain",     "Do you have severe joint or bone pain?", bool),
        ("rash",                "Do you have a red rash on your body?", bool),
        ("bleeding_skin",       "Do you have red spots or bleeding under the skin?", bool),
        ("bleeding_gums",       "Are your gums or nose bleeding?", bool),
        ("vomiting",            "Are you vomiting?", bool),
        ("abd_pain",            "Do you have severe abdominal pain?", bool),
        ("unconscious",         "Are you feeling confused or have you lost consciousness?", bool),
        ("recent_travel",       "Have you recently travelled to a forested or high-malaria area?", bool),
        ("mosquito_exposure",   "Is there heavy mosquito exposure or stagnant water nearby?", bool),
    ]

    red_flag_keys = [
        "bleeding_skin", "bleeding_gums", "unconscious", "abd_pain",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Warning signs — dengue
        dengue_warning = sum([
            bool(answers.get("abd_pain")),
            bool(answers.get("vomiting")),
            bool(answers.get("bleeding_skin")),
            bool(answers.get("bleeding_gums")),
        ])
        if dengue_warning >= 2:
            flags.append(ScreeningFlag(code="DENGUE_WARNING", label="Dengue warning signs — refer urgently for NS1/CBC", is_red_flag=True))

        if answers.get("bleeding_skin"):
            flags.append(ScreeningFlag(code="DENGUE_PETECHIAE", label="Skin bleeding — thrombocytopenia risk", is_red_flag=True))
        if answers.get("bleeding_gums"):
            flags.append(ScreeningFlag(code="DENGUE_BLEED", label="Mucosal bleeding — severe dengue risk", is_red_flag=True))
        if answers.get("unconscious"):
            flags.append(ScreeningFlag(code="FEBRILE_UNCONS", label="Unconsciousness with fever — refer immediately", is_red_flag=True))

        # Dengue classic pattern
        dengue_classic = sum([
            bool(answers.get("pain_behind_eyes")),
            bool(answers.get("joint_bone_pain")),
            bool(answers.get("rash")),
            bool(answers.get("high_fever")),
            bool(answers.get("severe_headache")),
        ])
        if dengue_classic >= 3:
            flags.append(ScreeningFlag(code="DENGUE_SUSPECTED", label=f"Dengue-like pattern ({dengue_classic} signs) — RDT test recommended", is_red_flag=False))

        # Malaria pattern
        if answers.get("chills_rigors") and answers.get("high_fever"):
            flags.append(ScreeningFlag(code="MALARIA_SUSPECTED", label="Cyclical fever with chills — malaria RDT test recommended", is_red_flag=False))
        if answers.get("recent_travel") and answers.get("high_fever"):
            flags.append(ScreeningFlag(code="MALARIA_TRAVEL", label="Fever after travel to endemic area — malaria screening needed", is_red_flag=False))

        # Vital flags
        if vitals.temperature and vitals.temperature >= 39.5:
            flags.append(ScreeningFlag(
                code="HIGH_FEVER_VITAL",
                label=f"Temperature {vitals.temperature}°C — high fever",
                value=str(vitals.temperature),
                is_red_flag=False,
            ))
        if vitals.pulse_rate and vitals.pulse_rate > 110:
            flags.append(ScreeningFlag(
                code="FEBRILE_TACHY",
                label=f"Rapid pulse {vitals.pulse_rate} bpm",
                is_red_flag=False,
            ))

        # Fever duration
        if (answers.get("fever_days") or 0) >= 5:
            flags.append(ScreeningFlag(code="PROLONGED_FEVER", label=f"Fever for {answers['fever_days']} days — needs blood test", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = []
        if "DENGUE_WARNING" in codes or "DENGUE_BLEED" in codes:
            steps.append("Refer to PHC/hospital today. Watch for bleeding and sudden drop in alertness.")
        steps.append("Give ORS or fluids — keep patient well hydrated.")
        steps.append("Sponge with lukewarm water to reduce fever. Do NOT give aspirin or ibuprofen.")
        steps.append("Use RDT (Rapid Diagnostic Test) at PHC for malaria confirmation.")
        steps.append("Destroy mosquito breeding sites — cover water containers, drain stagnant water.")
        steps.append("Sleep under insecticide-treated bed nets.")
        return steps
