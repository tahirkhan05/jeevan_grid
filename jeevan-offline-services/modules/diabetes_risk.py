"""
Module: Diabetes Risk Screening (Men)
DISCLAIMER: Screening only. Lab confirmation required.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class DiabetesRiskModule(BaseModule):
    module_id = "diabetes_risk"
    module_name = "Diabetes Risk Screening"

    symptom_questions = [
        ("frequent_urination",  "Do you urinate very frequently, especially at night?", bool),
        ("excessive_thirst",    "Do you feel excessively thirsty all the time?", bool),
        ("sudden_weight_loss",  "Have you had unexplained weight loss?", bool),
        ("blurred_vision",      "Do you have blurred vision?", bool),
        ("slow_healing",        "Do your wounds or cuts heal very slowly?", bool),
        ("tingling_feet",       "Do you have tingling or numbness in your feet or hands?", bool),
        ("fatigue",             "Do you feel extreme tiredness most of the time?", bool),
        ("known_diabetes",      "Have you already been diagnosed with diabetes?", bool),
        ("family_diabetes",     "Does your family have a history of diabetes (parent or sibling)?", bool),
        ("age",                 "What is your age?", int),
        ("physical_activity",   "Are you physically active — exercise or farm work daily?", bool),
    ]

    red_flag_keys = ["sudden_weight_loss", "blurred_vision"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # Classic diabetes symptoms
        classic = sum([
            bool(answers.get("frequent_urination")),
            bool(answers.get("excessive_thirst")),
            bool(answers.get("sudden_weight_loss")),
        ])
        if classic >= 2:
            flags.append(ScreeningFlag(code="DM_CLASSIC_SYMPTOMS", label="Classic diabetes symptoms present — lab test needed", is_red_flag=False))

        if answers.get("blurred_vision") and answers.get("known_diabetes"):
            flags.append(ScreeningFlag(code="DM_RETINOPATHY_RISK", label="Blurred vision in known diabetic — possible retinopathy", is_red_flag=True))
        if answers.get("slow_healing"):
            flags.append(ScreeningFlag(code="DM_WOUND", label="Slow wound healing — diabetes complication risk", is_red_flag=False))
        if answers.get("tingling_feet"):
            flags.append(ScreeningFlag(code="DM_NEUROPATHY", label="Tingling in feet — possible diabetic neuropathy", is_red_flag=False))

        # Risk score
        risk = 0
        if answers.get("family_diabetes"):
            risk += 1
        if answers.get("known_diabetes"):
            risk += 3
        if (answers.get("age") or 0) >= 45:
            risk += 1
        if not answers.get("physical_activity"):
            risk += 1
        if vitals.bmi and vitals.bmi >= 25:
            risk += 1

        if risk >= 4 and not answers.get("known_diabetes"):
            flags.append(ScreeningFlag(code="DM_HIGH_RISK", label=f"High diabetes risk score ({risk}) — fasting glucose test recommended", is_red_flag=False))

        # Glucose vitals
        if vitals.blood_glucose_fasting is not None:
            if vitals.blood_glucose_fasting >= 126:
                flags.append(ScreeningFlag(
                    code="DM_HIGH_FBG",
                    label=f"Fasting glucose {vitals.blood_glucose_fasting} mg/dL — above screening threshold",
                    value=str(vitals.blood_glucose_fasting),
                    is_red_flag=False,
                ))
            elif vitals.blood_glucose_fasting < 70:
                flags.append(ScreeningFlag(
                    code="DM_HYPOGLYCEMIA",
                    label=f"Low blood sugar {vitals.blood_glucose_fasting} mg/dL — hypoglycemia risk",
                    value=str(vitals.blood_glucose_fasting),
                    is_red_flag=True,
                ))
        if vitals.blood_glucose_random is not None:
            if vitals.blood_glucose_random >= 200:
                flags.append(ScreeningFlag(
                    code="DM_HIGH_RBG",
                    label=f"Random glucose {vitals.blood_glucose_random} mg/dL — refer for HbA1c test",
                    value=str(vitals.blood_glucose_random),
                    is_red_flag=False,
                ))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        steps = []
        codes = [f.code for f in flags]
        if "DM_HYPOGLYCEMIA" in codes:
            steps.append("LOW SUGAR — If conscious: give sugar water, juice, or 2 tsp sugar immediately.")
            steps.append("If unconscious: do NOT give food/water. Refer to PHC immediately.")
        else:
            steps.append("Avoid sugary foods and drinks, white rice in large quantities, maida.")
            steps.append("Walk 30 minutes daily — physical activity is essential.")
            steps.append("Refer for fasting blood glucose test at PHC — do not self-treat.")
        steps.append("Do not stop prescribed diabetes medicines without doctor's advice.")
        return steps
