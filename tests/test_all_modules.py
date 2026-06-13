"""
Full end-to-end test for all 13 disease modules.
Tests: rule engine, vitals interpretation, level escalation, referral slip.
No LLM, no audio — pure offline logic.
"""
import sys, os
sys.path.insert(0, 'jeevan-offline-services')
os.environ['SQLITE_PATH'] = './data/test_jeevan.db'

from modules.registry import MODULES, MODULE_MENU
from models.patient import Vitals, Patient
from services.vitals import interpret_vitals
from services.referral import generate_referral_slip

PASS = 0
FAIL = 0

def check(name, condition, detail=""):
    global PASS, FAIL
    if condition:
        PASS += 1
    else:
        FAIL += 1
        print(f"  FAIL [{name}] {detail}")

# ---------------------------------------------------------------------------
# Shared fixtures
# ---------------------------------------------------------------------------
CRITICAL_VITALS = Vitals(
    systolic_bp=182, diastolic_bp=122, pulse_rate=115,
    spo2=88.0, temperature=39.8,
    blood_glucose_random=240, blood_glucose_fasting=140,
    weight_kg=88, height_cm=160, muac_cm=10.5, respiratory_rate=36
)
CRITICAL_VITALS.calculate_bmi()

NORMAL_VITALS = Vitals(
    systolic_bp=118, diastolic_bp=74, pulse_rate=70,
    spo2=98.5, temperature=36.6,
    blood_glucose_fasting=88,
    weight_kg=58, height_cm=165, muac_cm=15.0, respiratory_rate=16
)
NORMAL_VITALS.calculate_bmi()

PATIENT = Patient(
    id='test-p1', name='Test User', age=35,
    gender='M', village='TestVillage', language='hi'
)

# ---------------------------------------------------------------------------
# 1. Vitals interpreter
# ---------------------------------------------------------------------------
print("\n[1] Vitals Interpreter")
vflags = interpret_vitals(CRITICAL_VITALS)
check("critical vitals produce flags", len(vflags) > 0, f"got {len(vflags)} flags")
check("severe HTN flagged", any("SEVERE_HYPERTENSION" in f or "HTN" in f for f in vflags))
check("low spo2 flagged", any("SPO2" in f for f in vflags))
check("high fever flagged", any("FEVER" in f for f in vflags))
check("SAM MUAC flagged", any("SAM" in f for f in vflags))

nflags = interpret_vitals(NORMAL_VITALS)
check("normal vitals produce no flags", len(nflags) == 0, f"got {len(nflags)}: {nflags}")
print(f"  Critical vitals: {len(vflags)} flags | Normal vitals: {len(nflags)} flags")

# ---------------------------------------------------------------------------
# 2. All 13 modules — critical path
# ---------------------------------------------------------------------------
print("\n[2] All Modules — Critical Input")
for mod_id, module in MODULES.items():
    answers = {}
    for k, q, t in module.symptom_questions:
        if t == bool:   answers[k] = True
        elif t == int:  answers[k] = 40 if k == 'age' else 20
        else:           answers[k] = 1.0

    flags = module.run_rules(answers, CRITICAL_VITALS)
    result = module.build_result(flags, "test llm summary")

    check(f"{mod_id} has flags", len(flags) > 0, f"0 flags")
    check(f"{mod_id} is CRITICAL or HIGH",
          result.emergency_level.value in ("CRITICAL", "HIGH"),
          f"got {result.emergency_level.value}")
    check(f"{mod_id} referral=True", result.referral_needed, "referral_needed=False")
    check(f"{mod_id} has first_aid", len(result.first_aid_steps) > 0)
    check(f"{mod_id} has disclaimer", len(result.disclaimer) > 0)
    red_flags = [f for f in flags if f.is_red_flag]
    print(f"  {mod_id:25s}  {result.emergency_level.value:8s}  {len(flags)} flags ({len(red_flags)} red)  referral={result.referral_needed}")

# ---------------------------------------------------------------------------
# 3. All 13 modules — normal path (should not over-flag)
# ---------------------------------------------------------------------------
print("\n[3] All Modules — Normal Input")
for mod_id, module in MODULES.items():
    answers = {}
    for k, q, t in module.symptom_questions:
        if t == bool:   answers[k] = False
        elif t == int:  answers[k] = 25 if k == 'age' else 0
        else:           answers[k] = 0.0
    # Mark immunised=True so malnutrition doesn't over-flag
    if 'immunised' in answers: answers['immunised'] = True
    if 'cycle_regular' in answers: answers['cycle_regular'] = True
    if 'physical_activity' in answers: answers['physical_activity'] = True

    flags = module.run_rules(answers, NORMAL_VITALS)
    result = module.build_result(flags)
    red = [f for f in flags if f.is_red_flag]
    check(f"{mod_id} no red flags on normal input", len(red) == 0,
          f"got red flags: {[f.code for f in red]}")
    check(f"{mod_id} level not CRITICAL on normal", result.emergency_level.value != "CRITICAL",
          f"got CRITICAL on normal input")
    print(f"  {mod_id:25s}  {result.emergency_level.value:8s}  {len(flags)} flags  referral={result.referral_needed}")

# ---------------------------------------------------------------------------
# 4. Specific module edge cases
# ---------------------------------------------------------------------------
print("\n[4] Edge Cases")

# Pregnancy: pre-eclampsia pattern (HTN + headache + swelling, no bleeding)
v = Vitals(systolic_bp=148, diastolic_bp=95, pulse_rate=88)
answers_preg = {k: False for k, q, t in MODULES['pregnancy'].symptom_questions}
answers_preg['weeks_pregnant'] = 32
answers_preg['severe_headache'] = True
answers_preg['blurred_vision'] = True
answers_preg['severe_swelling'] = True
flags = MODULES['pregnancy'].run_rules(answers_preg, v)
codes = [f.code for f in flags]
check("pregnancy preeclampsia: PREG_HTN present", "PREG_HTN" in codes, str(codes))
check("pregnancy preeclampsia: headache flagged", "PREG_HEADACHE" in codes, str(codes))
print(f"  Pregnancy pre-eclampsia: {codes}")

# Newborn: LBW flagged
v2 = Vitals(respiratory_rate=65, temperature=35.2, spo2=88.0)
answers_nb = {k: False for k, q, t in MODULES['newborn_danger'].symptom_questions}
answers_nb['age_days'] = 1
answers_nb['weight_grams'] = 1200
flags_nb = MODULES['newborn_danger'].run_rules(answers_nb, v2)
codes_nb = [f.code for f in flags_nb]
check("newborn VLBW flagged", "NB_VLBW" in codes_nb, str(codes_nb))
check("newborn hypothermia flagged", "NB_HYPOTHERMIA" in codes_nb, str(codes_nb))
check("newborn critical spo2", "NB_LOW_SPO2" in codes_nb, str(codes_nb))
print(f"  Newborn LBW+cold+low spo2: {codes_nb}")

# Malnutrition: SAM by MUAC
v3 = Vitals(muac_cm=10.8, weight_kg=8, height_cm=80)
v3.calculate_bmi()
answers_mal = {k: False for k, q, t in MODULES['malnutrition_muac'].symptom_questions}
answers_mal['age_months'] = 18
answers_mal['bilateral_edema'] = True
flags_mal = MODULES['malnutrition_muac'].run_rules(answers_mal, v3)
codes_mal = [f.code for f in flags_mal]
check("SAM by MUAC flagged", "SAM_MUAC" in codes_mal, str(codes_mal))
check("SAM edema flagged", "SAM_EDEMA" in codes_mal, str(codes_mal))
print(f"  Malnutrition SAM: {codes_mal}")

# COPD: acute exacerbation (SpO2 drop + breathless at rest)
v4 = Vitals(spo2=87.0, respiratory_rate=32, pulse_rate=110)
answers_copd = {k: False for k, q, t in MODULES['tobacco_copd'].symptom_questions}
answers_copd['smoker'] = True
answers_copd['years_smoking'] = 20
answers_copd['packs_per_day'] = 1
answers_copd['breathless_rest'] = True
answers_copd['recent_worsening'] = True
flags_copd = MODULES['tobacco_copd'].run_rules(answers_copd, v4)
codes_copd = [f.code for f in flags_copd]
check("COPD acute exacerbation flagged", "COPD_ACUTE_EXACERBATION" in codes_copd, str(codes_copd))
check("COPD critical spo2", "COPD_CRITICAL_SPO2" in codes_copd, str(codes_copd))
print(f"  COPD exacerbation: {codes_copd}")

# Dengue: warning signs cluster
v5 = Vitals(temperature=39.5, pulse_rate=108)
answers_dng = {k: False for k, q, t in MODULES['dengue_malaria'].symptom_questions}
answers_dng['fever_days'] = 4
answers_dng['high_fever'] = True
answers_dng['abd_pain'] = True
answers_dng['vomiting'] = True
answers_dng['bleeding_skin'] = True
flags_dng = MODULES['dengue_malaria'].run_rules(answers_dng, v5)
codes_dng = [f.code for f in flags_dng]
check("dengue warning signs flagged", "DENGUE_WARNING" in codes_dng, str(codes_dng))
check("dengue petechiae flagged", "DENGUE_PETECHIAE" in codes_dng, str(codes_dng))
print(f"  Dengue warning: {codes_dng}")

# Diarrhea: outbreak cluster
v6 = Vitals(temperature=38.6, pulse_rate=112)
answers_diarr = {k: False for k, q, t in MODULES['diarrheal_disease'].symptom_questions}
answers_diarr['loose_stools_day'] = 12
answers_diarr['sunken_eyes'] = True
answers_diarr['dry_mouth'] = True
answers_diarr['skin_pinch'] = True
answers_diarr['multiple_cases'] = True
answers_diarr['common_water_source'] = True
flags_diarr = MODULES['diarrheal_disease'].run_rules(answers_diarr, v6)
codes_diarr = [f.code for f in flags_diarr]
check("diarrhea severe dehydration", "DIARR_SEVERE_DEHYDR" in codes_diarr, str(codes_diarr))
check("diarrhea outbreak cluster", "DIARR_CLUSTER" in codes_diarr, str(codes_diarr))
check("diarrhea water source", "DIARR_WATER_SOURCE" in codes_diarr, str(codes_diarr))
print(f"  Diarrhea outbreak: {codes_diarr}")

# ---------------------------------------------------------------------------
# 5. Referral slip generation for all modules
# ---------------------------------------------------------------------------
print("\n[5] Referral Slip Generation")
for mod_id, module in MODULES.items():
    answers = {k: True if t == bool else 30 for k, q, t in module.symptom_questions}
    flags = module.run_rules(answers, CRITICAL_VITALS)
    result = module.build_result(flags, "LLM summary placeholder")
    slip = generate_referral_slip(PATIENT, result, village='TestVillage')
    check(f"{mod_id} slip has header", "JEEVAN OFFLINE" in slip)
    check(f"{mod_id} slip has disclaimer", "IMPORTANT" in slip)
    check(f"{mod_id} slip has patient name", "Test User" in slip)
    check(f"{mod_id} slip has level", result.emergency_level.value in slip)
print(f"  All referral slips generated OK")

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
print(f"\n{'='*55}")
print(f"  RESULTS:  {PASS} passed  |  {FAIL} failed")
print(f"  STATUS:   {'ALL PASS' if FAIL == 0 else 'FAILURES DETECTED'}")
print(f"{'='*55}")
