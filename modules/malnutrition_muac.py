"""
Module: Malnutrition / MUAC + Growth Tracking (Children)
DISCLAIMER: Screening only.
"""

from modules.base import BaseModule
from models.case import ScreeningFlag
from models.patient import Vitals

class MalnutritionMUACModule(BaseModule):
    module_id = "malnutrition_muac"
    module_name = "Malnutrition / MUAC Screening"

    symptom_questions = [
        ("age_months",          "Age of child in months?", int),
        ("bilateral_edema",     "Pitting oedema (swelling) of both feet?", bool),
        ("visible_wasting",     "Can clearly see ribs / very thin ('skin and bones')?", bool),
        ("hair_changes",        "Hair becoming thin, sparse, or reddish-brown?", bool),
        ("skin_changes",        "Skin peeling or dark patches?", bool),
        ("apathetic",           "Child appears dull, not playing, not interested?", bool),
        ("poor_appetite",       "Refusing food most of the time?", bool),
        ("breastfed",           "Still breastfeeding? (if <24 months)", bool),
        ("recent_illness",      "Illness in the last 2 weeks (diarrhea/fever/cough)?", bool),
        ("immunised",           "Up to date on immunisations?", bool),
    ]

    red_flag_keys = ["bilateral_edema", "visible_wasting", "apathetic"]

    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        flags = []

        # MUAC classification (WHO)
        if vitals.muac_cm is not None:
            if vitals.muac_cm < 11.5:
                flags.append(ScreeningFlag(
                    code="SAM_MUAC",
                    label=f"SAM: MUAC {vitals.muac_cm} cm (< 11.5 cm) — Severe Acute Malnutrition",
                    value=str(vitals.muac_cm),
                    is_red_flag=True,
                ))
            elif vitals.muac_cm < 12.5:
                flags.append(ScreeningFlag(
                    code="MAM_MUAC",
                    label=f"MAM: MUAC {vitals.muac_cm} cm (11.5–12.5 cm) — Moderate Acute Malnutrition",
                    value=str(vitals.muac_cm),
                    is_red_flag=False,
                ))
            else:
                flags.append(ScreeningFlag(
                    code="NORMAL_MUAC",
                    label=f"MUAC {vitals.muac_cm} cm — within normal range",
                    value=str(vitals.muac_cm),
                    is_red_flag=False,
                ))

        # Clinical features of SAM
        if answers.get("bilateral_edema"):
            flags.append(ScreeningFlag(code="SAM_EDEMA", label="Bilateral pitting oedema — Kwashiorkor indicator", is_red_flag=True))
        if answers.get("visible_wasting"):
            flags.append(ScreeningFlag(code="SAM_WASTING", label="Visible severe wasting", is_red_flag=True))
        if answers.get("apathetic"):
            flags.append(ScreeningFlag(code="SAM_APATHY", label="Child apathetic — severe malnutrition sign", is_red_flag=True))

        # MAM signs
        if answers.get("hair_changes"):
            flags.append(ScreeningFlag(code="MAM_HAIR", label="Hair changes — moderate malnutrition sign", is_red_flag=False))
        if answers.get("skin_changes"):
            flags.append(ScreeningFlag(code="MAM_SKIN", label="Skin changes — nutritional deficiency sign", is_red_flag=False))

        # Contributing factors
        if answers.get("poor_appetite") and (answers.get("bilateral_edema") or vitals.muac_cm and vitals.muac_cm < 12.5):
            flags.append(ScreeningFlag(code="MAL_NO_APPETITE", label="Poor appetite with malnutrition signs — therapeutic feeding needed", is_red_flag=False))
        if answers.get("recent_illness"):
            flags.append(ScreeningFlag(code="MAL_SICK", label="Recent illness worsens malnutrition — treat illness and nutrition together", is_red_flag=False))
        if not answers.get("immunised"):
            flags.append(ScreeningFlag(code="MAL_UNIMMUNISED", label="Not fully immunised — refer for immunisation", is_red_flag=False))

        # BMI for children check
        if vitals.bmi and vitals.bmi < 14 and (answers.get("age_months") or 0) >= 60:
            flags.append(ScreeningFlag(code="MAL_LOW_BMI", label=f"Very low BMI {vitals.bmi} — refer for nutritional assessment", is_red_flag=False))

        return flags

    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        codes = [f.code for f in flags]
        steps = []
        if "SAM_MUAC" in codes or "SAM_EDEMA" in codes or "SAM_WASTING" in codes:
            steps.append("REFER TO NRC (Nutrition Rehabilitation Centre) immediately — SAM requires inpatient care.")
            steps.append("Continue breastfeeding if mother is present.")
            steps.append("Do not force-feed — risk of aspiration.")
        elif "MAM_MUAC" in codes:
            steps.append("Enrol in ICDS/Anganwadi supplementary nutrition program.")
            steps.append("Provide RUTF (Ready-to-Use Therapeutic Food) if available.")
            steps.append("Follow up in 2 weeks with MUAC measurement.")
        else:
            steps.append("Encourage diverse diet: eggs, lentils, vegetables, milk.")
            steps.append("Continue breastfeeding up to 2 years.")
        steps.append("Record weight and MUAC monthly. Refer if trend is downward.")
        return steps
