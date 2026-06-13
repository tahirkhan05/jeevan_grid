"""
Health Agent — Terminal-based offline health triage system
Run: python main.py
Designed for Termux (Android) or any Python 3.7+ terminal
"""

import sys, os
sys.path.insert(0, os.path.dirname(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "modules"))

from db import init_db, register_patient, get_patient, search_patients, \
               save_visit, get_patient_history, get_pending_reminders, \
               mark_reminder_done, log_outbreak, get_outbreak_map
from alerts import print_result, danger_banner, reminder_banner
from engine import assess_vitals

# ── Input helpers ─────────────────────────────────────────────────────────────

def ask(prompt, default=None):
    val = input(f"  {prompt}: ").strip()
    if not val and default is not None:
        return default
    return val

def ask_float(prompt, default=None):
    while True:
        val = ask(prompt, default)
        try:
            return float(val)
        except (ValueError, TypeError):
            if default is not None:
                return default
            print("  Enter a number.")

def ask_int(prompt, default=None):
    while True:
        val = ask(prompt, default)
        try:
            return int(val)
        except (ValueError, TypeError):
            if default is not None:
                return default
            print("  Enter a whole number.")

def ask_yes(prompt):
    val = ask(f"{prompt} (y/n)", "n").lower()
    return val in ("y", "yes")

def ask_multi(prompt, options: dict):
    """Multi-select from numbered options. Returns list of selected keys."""
    print(f"\n  {prompt}")
    keys = list(options.keys())
    for i, k in enumerate(keys, 1):
        print(f"    {i}. {options[k]}")
    print("    (enter numbers separated by commas, or 0 for none)")
    raw = input("  > ").strip()
    if raw == "0" or not raw:
        return []
    selected = []
    for part in raw.split(","):
        try:
            idx = int(part.strip()) - 1
            if 0 <= idx < len(keys):
                selected.append(keys[idx])
        except ValueError:
            pass
    return selected

def clear():
    os.system("cls" if os.name == "nt" else "clear")

def pause():
    input("\n  [Press Enter to continue]")

# ── Patient management ────────────────────────────────────────────────────────

def register_new_patient():
    print("\n── Register New Patient ──")
    name    = ask("Full name")
    age     = ask_int("Age (years)")
    sex     = ask("Sex (M/F)", "M").upper()
    weight  = ask_float("Weight (kg)", 0)
    height  = ask_float("Height (cm)", 0)
    village = ask("Village/Area", "Unknown")
    phone   = ask("Phone number (optional)", "")
    pid = register_patient(name, age, sex, weight, height, village, phone)
    print(f"\n  ✓ Patient registered — ID: {pid}")
    return pid

def select_patient():
    query = ask("Search patient (name or village)")
    results = search_patients(query)
    if not results:
        print("  No patients found.")
        return None
    print("\n  ID  | Name                | Age | Sex | Village")
    print("  " + "-"*55)
    for row in results:
        print(f"  {row[0]:<4}| {row[1]:<20}| {row[2]:<4}| {row[3]:<4}| {row[4]}")
    pid = ask_int("Enter patient ID")
    patient = get_patient(pid)
    if not patient:
        print("  Patient not found.")
        return None
    return pid, patient

def show_history(pid):
    history = get_patient_history(pid)
    if not history:
        print("  No previous visits.")
        return
    print("\n  Date                | Module        | Risk     | Referral")
    print("  " + "-"*60)
    for row in history:
        module, result, risk, referral, created = row
        ref_str = "YES" if referral else "no"
        print(f"  {created[:16]:<20}| {module:<14}| {risk:<9}| {ref_str}")

# ── Vitals screen ─────────────────────────────────────────────────────────────

def run_vitals(pid, patient):
    print("\n── Vitals Check ──")
    print("  (Press Enter to skip any reading)")
    sbp  = ask_float("Systolic BP (mmHg)", None) or None
    dbp  = ask_float("Diastolic BP (mmHg)", None) or None
    hr   = ask_float("Heart rate (bpm)", None) or None
    temp = ask_float("Temperature (°C)", None) or None
    spo2 = ask_float("SpO2 (%)", None) or None
    rr   = ask_float("Respiratory rate (/min)", None) or None

    result = assess_vitals(sbp, dbp, hr, temp, spo2, rr)
    print_result(result, patient[1], "Vitals")
    save_visit(pid, "Vitals", {"sbp":sbp,"dbp":dbp,"hr":hr,"temp":temp,"spo2":spo2,"rr":rr},
               str(result["flags"]), result["risk"], result["referral"])

# ── Module runners ────────────────────────────────────────────────────────────

def run_maternal(pid, patient):
    from maternal import assess_pregnancy, assess_anemia, assess_postpartum

    print("\n── Maternal Health ──")
    print("  1. Pregnancy danger signs")
    print("  2. Anemia screening")
    print("  3. Postpartum assessment")
    ch = ask("Choice", "1")

    if ch == "1":
        weeks = ask_int("Weeks of gestation", 0)
        sbp   = ask_int("Systolic BP (mmHg)", 0)
        dbp   = ask_int("Diastolic BP (mmHg)", 0)
        prot  = ask_yes("Proteinuria present?")
        syms  = ask_multi("Select symptoms present:", {
            "heavy_bleeding":      "Heavy vaginal bleeding",
            "severe_headache":     "Severe headache",
            "visual_disturbance":  "Visual disturbance",
            "convulsion":          "Convulsion/seizure",
            "no_fetal_movement":   "No fetal movement >12h",
            "fever":               "Fever",
            "difficulty_breathing":"Difficulty breathing",
            "abdominal_pain":      "Severe abdominal pain",
            "swelling_face_hands": "Sudden swelling face/hands",
            "vomiting_unable_eat": "Persistent vomiting",
        })
        result = assess_pregnancy(weeks, sbp, dbp, syms, prot)
        print_result(result, patient[1], "Pregnancy")
        save_visit(pid, "Maternal-Pregnancy", locals(), str(result["flags"]), result["risk"], result["referral"])

        # auto-set ANC reminders
        if ask_yes("Set ANC visit reminders?"):
            from reminders import anc_reminders
            anc_reminders(pid, weeks)

    elif ch == "2":
        has_hb = ask_yes("Hemoglobin result available?")
        hb = ask_float("Hb (g/dL)", None) if has_hb else None
        syms = ask_multi("Select symptoms:", {
            "pallor":        "Pallor (conjunctiva/palms)",
            "fatigue":       "Fatigue",
            "palpitations":  "Palpitations",
            "breathlessness":"Breathlessness",
            "dizziness":     "Dizziness",
        })
        result = assess_anemia(hb, syms)
        print_result(result, patient[1], "Anemia")
        save_visit(pid, "Maternal-Anemia", {"hb": hb}, str(result["flags"]), result["risk"], result["referral"])

    elif ch == "3":
        days = ask_int("Days since delivery", 0)
        sbp  = ask_int("Systolic BP (mmHg)", 0) or None
        dbp  = ask_int("Diastolic BP (mmHg)", 0) or None
        syms = ask_multi("Select symptoms:", {
            "heavy_pph_bleeding": "Heavy postpartum bleeding",
            "foul_lochia":        "Foul-smelling lochia",
            "high_fever_pp":      "Fever >38°C",
            "severe_headache_pp": "Severe headache",
            "breast_pain":        "Breast pain/redness",
            "wound_discharge":    "Wound discharge",
            "sadness_2weeks":     "Persistent sadness >2 weeks",
        })
        result = assess_postpartum(days, syms, sbp, dbp)
        print_result(result, patient[1], "Postpartum")
        save_visit(pid, "Maternal-Postpartum", locals(), str(result["flags"]), result["risk"], result["referral"])


def run_menstrual(pid, patient):
    from menstrual import screen_pcos

    print("\n── Menstrual / PCOS Screening ──")
    print("  1. PCOS screening")
    print("  2. (Cycle log requires multiple visits — use history)")
    ch = ask("Choice", "1")

    if ch == "1":
        result = screen_pcos(
            irregular_cycles     = ask_yes("Irregular/absent periods?"),
            acne                 = ask_yes("Acne?"),
            excess_hair          = ask_yes("Excess facial/body hair?"),
            hair_loss            = ask_yes("Scalp hair thinning?"),
            weight_gain          = ask_yes("Weight gain / difficulty losing weight?"),
            skin_darkening       = ask_yes("Skin darkening (neck/armpits)?"),
            difficulty_conceiving= ask_yes("Difficulty conceiving?"),
            age                  = patient[2] or 0
        )
        print_result(result, patient[1], "PCOS Screen")
        save_visit(pid, "PCOS", {}, str(result["flags"]), result["risk"], result["referral"])


def run_cvd(pid, patient):
    from cvd import assess_cvd_risk

    print("\n── CVD / Hypertension Risk ──")
    sbp    = ask_int("Systolic BP (mmHg)", 120)
    dbp    = ask_int("Diastolic BP (mmHg)", 80)
    result = assess_cvd_risk(
        age                      = patient[2] or 0,
        sex                      = patient[3] or "M",
        sbp                      = sbp,
        dbp                      = dbp,
        smoker                   = ask_yes("Current smoker?"),
        diabetic                 = ask_yes("Known diabetic?"),
        weight_kg                = patient[4] or 0,
        height_cm                = patient[5] or 0,
        family_history_cvd       = ask_yes("Family history of heart attack/stroke?"),
        chest_pain               = ask_yes("Chest pain?"),
        breathlessness_on_exertion= ask_yes("Breathlessness on exertion?"),
        palpitations             = ask_yes("Palpitations?"),
        leg_swelling             = ask_yes("Leg swelling?"),
        known_htn                = ask_yes("Known hypertension?"),
    )
    print_result(result, patient[1], "CVD Risk")
    save_visit(pid, "CVD", {"sbp": sbp, "dbp": dbp}, str(result["flags"]), result["risk"], result["referral"])


def run_diabetes(pid, patient):
    from diabetes import assess_diabetes_risk, classify_glucose

    print("\n── Diabetes Risk ──")
    print("  1. Risk screening (no lab)")
    print("  2. Glucose result interpretation")
    ch = ask("Choice", "1")

    if ch == "1":
        result = assess_diabetes_risk(
            age                  = patient[2] or 0,
            weight_kg            = patient[4] or 0,
            height_cm            = patient[5] or 0,
            family_history       = ask_yes("Family history of diabetes?"),
            hypertensive         = ask_yes("Known hypertension?"),
            physically_inactive  = ask_yes("Physically inactive (< 30 min activity/day)?"),
            frequent_urination   = ask_yes("Frequent urination?"),
            excessive_thirst     = ask_yes("Excessive thirst?"),
            unexplained_weight_loss= ask_yes("Unexplained weight loss?"),
            blurred_vision       = ask_yes("Blurred vision?"),
            slow_wound_healing   = ask_yes("Slow wound healing?"),
            tingling_feet        = ask_yes("Tingling/numbness in feet?"),
            gestational_diabetes_hx= ask_yes("History of gestational diabetes?") if patient[3] == "F" else False
        )
    else:
        fasting = ask_float("Fasting glucose (mg/dL, Enter to skip)", None) or None
        random  = ask_float("Random glucose (mg/dL, Enter to skip)", None) or None
        hba1c   = ask_float("HbA1c (%, Enter to skip)", None) or None
        result  = classify_glucose(fasting, random, hba1c)

    print_result(result, patient[1], "Diabetes")
    save_visit(pid, "Diabetes", {}, str(result["flags"]), result["risk"], result["referral"])


def run_child(pid, patient):
    from child import assess_pneumonia, assess_muac, assess_growth

    print("\n── Child Health ──")
    print("  1. Pneumonia screening (IMCI)")
    print("  2. Malnutrition — MUAC")
    print("  3. Growth (weight-for-age)")
    ch = ask("Choice", "1")

    age_m = ask_int("Child's age (months)", 0)

    if ch == "1":
        rr = ask_int("Respiratory rate (breaths/min)", 0)
        result = assess_pneumonia(
            age_months       = age_m,
            rr               = rr,
            cough            = ask_yes("Cough?"),
            difficult_breathing = ask_yes("Difficult breathing?"),
            chest_indrawing  = ask_yes("Lower chest wall indrawing?"),
            stridor          = ask_yes("Stridor?"),
            cyanosis         = ask_yes("Cyanosis (blue lips/nails)?"),
            spo2             = ask_int("SpO2 % (0 to skip)", 0) or None,
            danger_signs     = ask_multi("General danger signs:", {
                "unable_to_drink":    "Unable to drink/breastfeed",
                "vomits_everything":  "Vomits everything",
                "convulsions":        "Convulsions",
                "lethargic_unconscious": "Lethargic / unconscious",
            })
        )
        print_result(result, patient[1], "Pneumonia (IMCI)")
        save_visit(pid, "Child-Pneumonia", {"age_m": age_m, "rr": rr}, str(result["flags"]), result["risk"], result["referral"])

    elif ch == "2":
        muac   = ask_float("MUAC (cm)", 0)
        oedema = ask_yes("Bilateral pitting oedema?")
        result = assess_muac(muac, age_m, oedema)
        print_result(result, patient[1], "MUAC")
        save_visit(pid, "Child-MUAC", {"muac": muac}, str(result["flags"]), result["risk"], result["referral"])

    elif ch == "3":
        wt = ask_float("Weight (kg)", 0)
        result = assess_growth(age_m, wt)
        print_result(result, patient[1], "Growth")
        save_visit(pid, "Child-Growth", {"weight": wt}, str(result["flags"]), result["risk"], result["referral"])


def run_fever(pid, patient):
    from fever import screen_malaria, screen_dengue

    print("\n── Fever Screening ──")
    print("  1. Malaria")
    print("  2. Dengue")
    ch = ask("Choice", "1")

    temp = ask_float("Temperature (°C)", 37.0)

    if ch == "1":
        result = screen_malaria(
            temp              = temp,
            chills_rigors     = ask_yes("Chills/rigors?"),
            headache          = ask_yes("Headache?"),
            vomiting          = ask_yes("Vomiting?"),
            sweating          = ask_yes("Sweating?"),
            travel_to_endemic = ask_yes("Travel to/from endemic area?"),
            tested_positive_rdt= ask_yes("RDT positive?"),
            altered_consciousness= ask_yes("Altered consciousness?"),
            convulsion        = ask_yes("Convulsion?"),
            prostration       = ask_yes("Unable to sit/stand (prostration)?"),
            severe_anaemia_sx = ask_yes("Signs of severe anaemia?"),
            jaundice          = ask_yes("Jaundice?"),
            respiratory_distress= ask_yes("Respiratory distress?"),
            dark_urine        = ask_yes("Dark/black urine?"),
            age_months        = patient[2] * 12 if patient[2] and patient[2] < 10 else None
        )
        print_result(result, patient[1], "Malaria")
        save_visit(pid, "Fever-Malaria", {"temp": temp}, str(result["flags"]), result["risk"], result["referral"])
        if result["risk"] in ["MODERATE", "HIGH", "DANGER"]:
            log_outbreak("malaria", patient[6] or "Unknown")

    elif ch == "2":
        result = screen_dengue(
            temp                = temp,
            days_of_fever       = ask_int("Days of fever", 1),
            headache            = ask_yes("Headache?"),
            retro_orbital_pain  = ask_yes("Pain behind eyes?"),
            myalgia             = ask_yes("Muscle pain?"),
            arthralgia          = ask_yes("Joint pain?"),
            rash                = ask_yes("Rash?"),
            nausea              = ask_yes("Nausea?"),
            positive_tourniquet = ask_yes("Positive tourniquet test?"),
            abdominal_pain      = ask_yes("Severe abdominal pain?"),
            persistent_vomiting = ask_yes("Persistent vomiting?"),
            mucosal_bleeding    = ask_yes("Mucosal bleeding (gums/nose)?"),
            lethargy            = ask_yes("Lethargy/restlessness?"),
            severe_bleeding     = ask_yes("Severe bleeding?"),
            shock               = ask_yes("Signs of shock (cold clammy skin, rapid weak pulse)?"),
        )
        print_result(result, patient[1], "Dengue")
        save_visit(pid, "Fever-Dengue", {"temp": temp}, str(result["flags"]), result["risk"], result["referral"])
        if result["risk"] in ["MODERATE", "HIGH", "DANGER"]:
            log_outbreak("dengue", patient[6] or "Unknown")


def run_diarrhea(pid, patient):
    from diarrhea import assess_dehydration

    print("\n── Diarrheal Disease ──")
    result = assess_dehydration(
        stools_per_day   = ask_int("Stools per day", 3),
        duration_hours   = ask_int("Duration (hours)", 24),
        blood_in_stool   = ask_yes("Blood in stool?"),
        sunken_eyes      = ask_yes("Sunken eyes?"),
        skin_pinch_slow  = ask_yes("Skin pinch goes back slowly (>2 sec)?"),
        unable_to_drink  = ask_yes("Unable to drink?"),
        drinks_eagerly   = ask_yes("Drinking eagerly / very thirsty?"),
        lethargic        = ask_yes("Lethargic?"),
        restless_irritable= ask_yes("Restless/irritable?"),
        sbp              = ask_int("Systolic BP (0 to skip)", 0) or None,
        hr               = ask_int("Heart rate (0 to skip)", 0) or None,
        age_months       = patient[2] * 12 if patient[2] and patient[2] < 10 else None
    )
    print_result(result, patient[1], "Diarrhea")
    save_visit(pid, "Diarrhea", {}, str(result["flags"]), result["risk"], result["referral"])
    if result["risk"] in ["HIGH", "DANGER"]:
        log_outbreak("diarrhea", patient[6] or "Unknown")


# ── Outbreak map ──────────────────────────────────────────────────────────────

def show_outbreak_map():
    from diarrhea import check_outbreak_threshold
    rows = get_outbreak_map()
    if not rows:
        print("\n  No outbreak data recorded.")
        return
    print("\n  OUTBREAK CLUSTER MAP (last 7 days)")
    print("  Disease       | Village              | Cases | Date")
    print("  " + "-"*60)
    for disease, village, count, lat, lon, logged_at in rows:
        print(f"  {disease:<14}| {village:<21}| {count:<6}| {logged_at[:10]}")
        alert = check_outbreak_threshold(disease, count, village)
        if alert["alert"]:
            danger_banner(alert["message"])


# ── Main menu ─────────────────────────────────────────────────────────────────

def patient_menu(pid, patient):
    name = patient[1]
    while True:
        # show pending reminders on entry
        reminders = get_pending_reminders(pid)
        reminder_banner(reminders)

        print(f"\n{'─'*45}")
        print(f"  Patient: {name} | Age: {patient[2]} | {patient[3]}")
        print(f"{'─'*45}")
        print("  1. Vitals check")
        print("  2. Maternal health (pregnancy/anemia/postpartum)")
        print("  3. Menstrual / PCOS")
        print("  4. CVD / Hypertension risk")
        print("  5. Diabetes risk")
        print("  6. Child health (pneumonia/MUAC/growth)")
        print("  7. Fever — malaria / dengue")
        print("  8. Diarrheal disease")
        print("  9. View visit history")
        print("  0. Back to main menu")
        ch = ask("Select", "0")

        if ch == "1": run_vitals(pid, patient)
        elif ch == "2": run_maternal(pid, patient)
        elif ch == "3": run_menstrual(pid, patient)
        elif ch == "4": run_cvd(pid, patient)
        elif ch == "5": run_diabetes(pid, patient)
        elif ch == "6": run_child(pid, patient)
        elif ch == "7": run_fever(pid, patient)
        elif ch == "8": run_diarrhea(pid, patient)
        elif ch == "9":
            show_history(pid)
            pause()
        elif ch == "0":
            break
        else:
            print("  Invalid choice.")


def main():
    init_db()
    while True:
        clear()
        print("\n" + "═"*45)
        print("   🏥  HEALTH AGENT  — Offline Triage System")
        print("═"*45)
        print("  1. New patient")
        print("  2. Existing patient")
        print("  3. Outbreak map")
        print("  0. Exit")
        ch = ask("Select", "0")

        if ch == "1":
            pid = register_new_patient()
            patient = get_patient(pid)
            patient_menu(pid, patient)

        elif ch == "2":
            result = select_patient()
            if result:
                pid, patient = result
                patient_menu(pid, patient)

        elif ch == "3":
            show_outbreak_map()
            pause()

        elif ch == "0":
            print("\n  Goodbye.\n")
            break


if __name__ == "__main__":
    main()
