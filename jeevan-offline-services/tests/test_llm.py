"""
Test MedGemma GGUF loads and produces a medical screening response.
"""
import sys, os
sys.path.insert(0, 'jeevan-offline-services')
os.environ['MEDGEMMA_MODEL_PATH'] = './jeevan-offline-services/models/medgemma-1.5-4b-it-Q4_K_M.gguf'

from services.medgemma import get_llm, analyse_vitals_and_symptoms, query

print("[TEST] Loading MedGemma GGUF...")
llm = get_llm()
print("[TEST] Model loaded.\n")

# Test 1: basic query
print("[TEST 1] Basic safety check...")
resp = query("What should a person with very high blood pressure do?", max_tokens=100)
print(f"Response: {resp}\n")
assert len(resp) > 10, "Empty response"
assert any(w in resp.lower() for w in ["doctor","hospital","medical","health","refer","visit"]), \
    f"Response should mention medical care: {resp}"
print("PASS\n")

# Test 2: full vitals+symptoms analysis
print("[TEST 2] Hypertension CVD analysis...")
resp2 = analyse_vitals_and_symptoms(
    module="hypertension_cvd",
    vitals={"systolic_bp": 178, "diastolic_bp": 112, "pulse_rate": 108},
    symptoms=["chest_pain", "severe_headache", "breathless_walk"],
    patient_info={"age": 52, "gender": "M"},
    flags_from_rules=["HTN_CRISIS", "CVD_CHEST_PAIN"]
)
print(f"Response: {resp2}\n")
assert len(resp2) > 20, "Empty LLM analysis"
print("PASS\n")

# Test 3: pregnancy danger signs
print("[TEST 3] Pregnancy danger analysis...")
resp3 = analyse_vitals_and_symptoms(
    module="pregnancy",
    vitals={"systolic_bp": 162, "diastolic_bp": 106, "pulse_rate": 95},
    symptoms=["severe_headache", "blurred_vision", "severe_swelling"],
    patient_info={"age": 28, "gender": "F"},
    flags_from_rules=["PREG_SEVERE_HTN", "PREG_HEADACHE", "PREG_VISION"]
)
print(f"Response: {resp3}\n")
assert len(resp3) > 20
print("PASS\n")

# Test 4: newborn danger
print("[TEST 4] Newborn danger analysis...")
resp4 = analyse_vitals_and_symptoms(
    module="newborn_danger",
    vitals={"temperature": 35.1, "respiratory_rate": 68, "spo2": 87.0},
    symptoms=["not_feeding", "cyanosis", "very_lethargic"],
    patient_info={"age": 0, "gender": "M"},
    flags_from_rules=["NB_CYANOSIS", "NB_NOT_FEEDING", "NB_HYPOTHERMIA"]
)
print(f"Response: {resp4}\n")
assert len(resp4) > 20
print("PASS\n")

print("=" * 50)
print("ALL LLM TESTS PASSED")
print("=" * 50)
