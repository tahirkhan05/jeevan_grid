"""
Module: Pregnancy Danger Signs
Screens for warning signs during pregnancy.
DISCLAIMER: Screening only. Not a diagnostic tool.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag, EmergencyLevel
from models.patient import Vitals

class PregnancyModule(BaseModule):
    module_id = "pregnancy"
    module_name = "Pregnancy Danger Signs"

    symptom_questions = [
        ("weeks_pregnant",  "How many weeks pregnant are you?", int),
        ("heavy_bleeding",  "Are you having heavy vaginal bleeding?", bool),
        ("severe_headache", "Do you have a severe headache that won't go away?", bool),
        ("blurred_vision",  "Is your vision blurred or are you seeing spots?", bool),
        ("severe_swelling", "Do you have severe swelling of your face, hands, or feet?", bool),
        ("convulsions",     "Have you had convulsions or fits?", bool),
        ("no_fetal_movement","No fetal movement felt in last 12 hours (if >28 weeks)?", bool),
        ("fever",           "Do you have fever or chills?", bool),
        ("severe_abd_pain", "Do you have severe abdominal pain?", bool),
        ("loss_of_consciousness", "Have you lost consciousness recently?", bool),
        ("pale_conjunctiva", "Are your inner eyelids pale (possible anemia sign)?", bool),
        ("leaking_fluid",   "Is fluid leaking from your vagina before labor?", bool),
    ]

    red_flag_keys = [
        "heavy_bleeding", "convulsions", "loss_of_consciousness",
        "no_fetal_movement", "severe_abd_pain",
    ]

    moderate_flag_keys = [
        "severe_headache", "blurred_vision", "severe_swelling",
        "fever", "pale_conjunctiva", "leaking_fluid",
    ]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Red flags
        if answers.get("heavy_bleeding"):
            flags.append(ScreeningFlag(code="PREG_HEMORRHAGE", label="Heavy vaginal bleeding", is_red_flag=True))
        if answers.get("convulsions"):
            flags.append(ScreeningFlag(code="PREG_CONVULSION", label="Convulsions — eclampsia risk", is_red_flag=True))
        if answers.get("loss_of_consciousness"):
            flags.append(ScreeningFlag(code="PREG_UNCONS", label="Loss of consciousness", is_red_flag=True))
        if answers.get("no_fetal_movement") and (answers.get("weeks_pregnant") or 0) >= 28:
            flags.append(ScreeningFlag(code="PREG_NO_FM", label="No fetal movement ≥28 weeks", is_red_flag=True))
        if answers.get("severe_abd_pain"):
            flags.append(ScreeningFlag(code="PREG_ABD_PAIN", label="Severe abdominal pain", is_red_flag=True))

        # Moderate flags
        if answers.get("severe_headache"):
            flags.append(ScreeningFlag(code="PREG_HEADACHE", label="Severe headache", is_red_flag=False))
        if answers.get("blurred_vision"):
            flags.append(ScreeningFlag(code="PREG_VISION", label="Blurred vision", is_red_flag=False))
        if answers.get("severe_swelling"):
            flags.append(ScreeningFlag(code="PREG_SWELLING", label="Severe swelling — pre-eclampsia sign", is_red_flag=False))
        if answers.get("fever"):
            flags.append(ScreeningFlag(code="PREG_FEVER", label="Fever during pregnancy", is_red_flag=False))
        if answers.get("pale_conjunctiva"):
            flags.append(ScreeningFlag(code="PREG_ANEMIA", label="Pale conjunctiva — possible anemia", is_red_flag=False))
        if answers.get("leaking_fluid"):
            flags.append(ScreeningFlag(code="PREG_ROM", label="Possible rupture of membranes", is_red_flag=False))

        # Vital-based flags
        if vitals.systolic_bp and vitals.diastolic_bp:
            if vitals.systolic_bp >= 160 or vitals.diastolic_bp >= 110:
                flags.append(ScreeningFlag(
                    code="PREG_SEVERE_HTN",
                    label=f"Severe hypertension in pregnancy: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg",
                    value=f"{vitals.systolic_bp}/{vitals.diastolic_bp}",
                    is_red_flag=True,
                ))
            elif vitals.systolic_bp >= 140 or vitals.diastolic_bp >= 90:
                flags.append(ScreeningFlag(
                    code="PREG_HTN",
                    label=f"Elevated BP in pregnancy: {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg",
                    value=f"{vitals.systolic_bp}/{vitals.diastolic_bp}",
                    is_red_flag=False,
                ))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = ["Keep patient calm and lying on her left side."]
        codes = [f.code for f in flags]
        if "PREG_HEMORRHAGE" in codes:
            steps.append("Do not insert anything vaginally. Refer immediately.")
        if "PREG_CONVULSION" in codes:
            steps.append("Protect from injury. Do not restrain. Refer immediately.")
        if "PREG_UNCONS" in codes:
            steps.append("Check breathing. Recovery position. Call for help now.")
        if "PREG_HTN" in codes or "PREG_SEVERE_HTN" in codes:
            steps.append("Keep patient calm, avoid exertion, refer to PHC.")
        steps.append("Do not give any medicines without doctor's advice.")
        steps.append("Accompany patient to nearest health facility.")
        return steps
