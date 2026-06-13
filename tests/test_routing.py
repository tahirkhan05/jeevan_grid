"""Test LLM-based module routing from emergency descriptions."""
import sys, os
sys.path.insert(0, 'jeevan-offline-services')
os.environ['MEDGEMMA_MODEL_PATH'] = './jeevan-offline-services/models/medgemma-1.5-4b-it-Q4_K_M.gguf'

# Pre-load once
from services.medgemma import get_llm
get_llm()

from services.conversation import route_module_from_emergency

cases = [
    ("I am 7 months pregnant and having heavy bleeding",          {'age':26,'gender':'F'}, "pregnancy"),
    ("My newborn baby 3 days old is not feeding, skin is yellow", {'age':0, 'gender':'M'}, "newborn_danger"),
    ("I have chest pain and blood pressure 180/110",              {'age':52,'gender':'M'}, "hypertension_cvd"),
    ("Loose stools 10 times today and vomiting, very weak",       {'age':35,'gender':'M'}, "diarrheal_disease"),
    ("My child has fast breathing and chest pulling in",          {'age':4, 'gender':'M'}, "childhood_pneumonia"),
    ("Fever for 4 days, joint pain and rash on body",             {'age':28,'gender':'F'}, "dengue_malaria"),
    ("Very tired, pale eyelids, craving to eat mud",              {'age':24,'gender':'F'}, "anemia"),
    ("Smoking 20 years, now breathless even at rest",             {'age':45,'gender':'M'}, "tobacco_copd"),
    ("Irregular periods, excess facial hair and acne",            {'age':22,'gender':'F'}, "menstrual_pcos"),
    ("18 month child very thin, arm small, swollen feet",         {'age':2, 'gender':'M'}, "malnutrition_muac"),
]

print("=== MODULE ROUTING TEST ===")
passed = 0
for desc, info, expected in cases:
    got = route_module_from_emergency(desc, info)
    ok  = got == expected
    if ok: passed += 1
    status = "PASS" if ok else f"FAIL (expected {expected})"
    print(f"  {status:30s}  {got:25s}  <- {desc[:55]}")

print(f"\n{passed}/{len(cases)} correct")
