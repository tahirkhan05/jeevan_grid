"""
Module: Acute Respiratory Infection / Influenza-like Illness (ILI) Cluster
DISCLAIMER: Screening only.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class RespiratoryILIModule(BaseModule):
    module_id = "respiratory_ili"
    module_name = "Acute Respiratory Infection / ILI"

    symptom_questions = [
        ("fever",               "Do you have fever?", bool),
        ("cough",               "Do you have a cough?", bool),
        ("cough_days",          "How many days have you had the cough?", int),
        ("sore_throat",         "Do you have a sore throat?", bool),
        ("runny_nose",          "Do you have a runny nose?", bool),
        ("body_ache",           "Do you have body aches?", bool),
        ("breathless",          "Do you feel breathless or have difficulty breathing?", bool),
        ("breathless_rest",     "Are you breathless even when sitting still?", bool),
        ("chest_pain_breathing","Do you have chest pain when you breathe?", bool),
        ("haemoptysis",         "Are you coughing up blood?", bool),
        ("high_risk_person",    "Are you elderly, pregnant, or a young child (high-risk)?", bool),
        ("multiple_cases",      "Are there 3 or more people nearby with the same symptoms?", bool),
        ("recent_travel",       "Have you travelled outside your district in the last 14 days?", bool),
    ]

    red_flag_keys = [
        "breathless_rest", "haemoptysis", "chest_pain_breathing",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Severe ARI
        if answers.get("breathless_rest"):
            flags.append(ScreeningFlag(code="ARI_SEVERE", label="Breathlessness at rest — severe ARI", is_red_flag=True))
        if answers.get("haemoptysis"):
            flags.append(ScreeningFlag(code="ARI_HAEMOPTYSIS", label="Coughing blood — urgent evaluation needed", is_red_flag=True))
        if answers.get("chest_pain_breathing"):
            flags.append(ScreeningFlag(code="ARI_PLEURITIS", label="Chest pain on breathing — possible pneumonia or pleuritis", is_red_flag=True))

        # ILI case definition (WHO): fever + cough OR sore throat
        is_ili = answers.get("fever") and (answers.get("cough") or answers.get("sore_throat"))
        if is_ili:
            flags.append(ScreeningFlag(code="ILI_CASE", label="ILI case definition met (fever + cough/sore throat)", is_red_flag=False))

        if answers.get("cough_days") and answers["cough_days"] > 14:
            flags.append(ScreeningFlag(code="ARI_CHRONIC_COUGH", label="Cough >14 days — TB screening recommended", is_red_flag=False))

        if answers.get("high_risk_person") and is_ili:
            flags.append(ScreeningFlag(code="ILI_HIGH_RISK", label="ILI in high-risk person — closer monitoring needed", is_red_flag=False))

        # Vital flags
        if vitals.temperature and vitals.temperature >= 38.5:
            flags.append(ScreeningFlag(code="ILI_HIGH_TEMP", label=f"Temperature {vitals.temperature}°C", is_red_flag=False))
        if vitals.spo2 is not None:
            if vitals.spo2 < 90:
                flags.append(ScreeningFlag(code="ARI_CRITICAL_SPO2", label=f"SpO₂ {vitals.spo2}% — critically low", is_red_flag=True))
            elif vitals.spo2 < 94:
                flags.append(ScreeningFlag(code="ARI_LOW_SPO2", label=f"SpO₂ {vitals.spo2}% — below normal", is_red_flag=False))
        if vitals.respiratory_rate and vitals.respiratory_rate > 30:
            flags.append(ScreeningFlag(code="ARI_FAST_RR", label=f"RR {vitals.respiratory_rate}/min — fast breathing", is_red_flag=True))

        # Outbreak cluster
        if answers.get("multiple_cases"):
            flags.append(ScreeningFlag(code="ILI_CLUSTER", label="ILI cluster detected — report to PHC for outbreak investigation", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = []
        if "ARI_SEVERE" in codes or "ARI_CRITICAL_SPO2" in codes:
            steps.append("Refer to hospital immediately — patient needs oxygen assessment.")
        else:
            steps.append("Rest, fluids, and nutritious food.")
            steps.append("Paracetamol for fever (only as directed by health worker).")
        if "ARI_CHRONIC_COUGH" in codes:
            steps.append("Cough >14 days: refer for sputum TB test at PHC.")
        if "ILI_CLUSTER" in codes:
            steps.append("Report cluster to PHC/ASHA supervisor. Advise hand hygiene and masking.")
        steps.append("Cover mouth when coughing. Wash hands frequently.")
        steps.append("Do not self-prescribe antibiotics — they do not work on viral infections.")
        return steps
