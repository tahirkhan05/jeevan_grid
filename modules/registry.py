"""
Module registry — maps module_id strings to module instances.
Import this to get any module by name.
"""

from modules.pregnancy import PregnancyModule
from modules.maternal_emergency import MaternalEmergencyModule
from modules.anemia import AnemiaModule
from modules.menstrual_pcos import MenstrualPCOSModule
from modules.hypertension_cvd import HypertensionCVDModule
from modules.diabetes_risk import DiabetesRiskModule
from modules.tobacco_copd import TobaccoCOPDModule
from modules.childhood_pneumonia import ChildhoodPneumoniaModule
from modules.newborn_danger import NewbornDangerModule
from modules.malnutrition_muac import MalnutritionMUACModule
from modules.dengue_malaria import DengueMalariaModule
from modules.diarrheal_disease import DiarrhealDiseaseModule
from modules.respiratory_ili import RespiratoryILIModule

MODULES = {
    "pregnancy":            PregnancyModule(),
    "maternal_emergency":   MaternalEmergencyModule(),
    "anemia":               AnemiaModule(),
    "menstrual_pcos":       MenstrualPCOSModule(),
    "hypertension_cvd":     HypertensionCVDModule(),
    "diabetes_risk":        DiabetesRiskModule(),
    "tobacco_copd":         TobaccoCOPDModule(),
    "childhood_pneumonia":  ChildhoodPneumoniaModule(),
    "newborn_danger":       NewbornDangerModule(),
    "malnutrition_muac":    MalnutritionMUACModule(),
    "dengue_malaria":       DengueMalariaModule(),
    "diarrheal_disease":    DiarrhealDiseaseModule(),
    "respiratory_ili":      RespiratoryILIModule(),
}

MODULE_MENU = {
    # Women
    "1":  ("pregnancy",           "Pregnancy Danger Signs"),
    "2":  ("maternal_emergency",  "Maternal Emergency"),
    "3":  ("anemia",              "Anemia Screening"),
    "4":  ("menstrual_pcos",      "Menstrual / PCOS Tracker"),
    # Men
    "5":  ("hypertension_cvd",    "Hypertension / CVD Risk"),
    "6":  ("diabetes_risk",       "Diabetes Risk"),
    "7":  ("tobacco_copd",        "Tobacco / COPD Support"),
    # Children
    "8":  ("childhood_pneumonia", "Childhood Pneumonia"),
    "9":  ("newborn_danger",      "Newborn Danger Signs"),
    "10": ("malnutrition_muac",   "Malnutrition / MUAC Tracking"),
    # Outbreak
    "11": ("dengue_malaria",      "Dengue / Malaria Fever Cluster"),
    "12": ("diarrheal_disease",   "Acute Diarrheal Disease / Outbreak"),
    "13": ("respiratory_ili",     "Respiratory / ILI Cluster"),
}

def get_module(module_id: str):
    mod = MODULES.get(module_id)
    if not mod:
        raise ValueError(f"Unknown module: {module_id}")
    return mod
