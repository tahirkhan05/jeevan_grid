"""
Vital signs — terminal input collection and interpretation.
Asks for each vital numerically. Returns a Vitals object.
"""

from models.patient import Vitals

def _ask_float(prompt: str, unit: str = "", required: bool = False) -> float | None:
    while True:
        suffix = f" ({unit})" if unit else ""
        val = input(f"  {prompt}{suffix} [Enter to skip]: ").strip()
        if val == "":
            if required:
                print("  This field is required.")
                continue
            return None
        try:
            return float(val)
        except ValueError:
            print("  Please enter a number.")

def _ask_int(prompt: str, unit: str = "", required: bool = False) -> int | None:
    val = _ask_float(prompt, unit, required)
    return int(val) if val is not None else None

def collect_vitals(module: str) -> Vitals:
    """
    Interactively collect vital signs relevant to the given module.
    Only asks for vitals relevant to the current module.
    """
    vitals = Vitals()
    print("\n--- Your Vital Signs ---")
    print("Enter your readings if available. Press Enter to skip any.")

    # BP and Pulse — for most adult modules
    if module in ("hypertension_cvd", "pregnancy", "maternal_emergency",
                  "diabetes_risk", "anemia", "menstrual_pcos"):
        bp_sys = _ask_int("Systolic BP", "mmHg")
        bp_dia = _ask_int("Diastolic BP", "mmHg")
        vitals.systolic_bp = bp_sys
        vitals.diastolic_bp = bp_dia

    # Pulse for all except newborn (done separately)
    if module not in ("newborn_danger",):
        vitals.pulse_rate = _ask_int("Pulse rate", "bpm")

    # SpO2 — for respiratory, pregnancy emergencies, newborn
    if module in ("childhood_pneumonia", "tobacco_copd", "maternal_emergency",
                  "newborn_danger", "respiratory_ili"):
        vitals.spo2 = _ask_float("SpO₂ (oxygen saturation)", "%")

    # Temperature — fever modules
    if module in ("dengue_malaria", "childhood_pneumonia", "respiratory_ili",
                  "newborn_danger", "diarrheal_disease"):
        vitals.temperature = _ask_float("Temperature", "°C")

    # Glucose — diabetes and maternal
    if module in ("diabetes_risk", "pregnancy", "maternal_emergency"):
        choice = input("  Do you have a glucometer? (y/n): ").strip().lower()
        if choice == "y":
            g_type = input("  Reading type — fasting (f) or random (r)? ").strip().lower()
            glucose = _ask_float("Blood glucose", "mg/dL")
            if g_type == "f":
                vitals.blood_glucose_fasting = glucose
            else:
                vitals.blood_glucose_random = glucose

    # Weight & Height — for BMI (diabetes, HTN, malnutrition)
    if module in ("hypertension_cvd", "diabetes_risk", "malnutrition_muac",
                  "anemia", "menstrual_pcos"):
        vitals.weight_kg = _ask_float("Weight", "kg")
        vitals.height_cm = _ask_float("Height", "cm")
        vitals.calculate_bmi()

    # MUAC — children only
    if module == "malnutrition_muac":
        vitals.muac_cm = _ask_float("MUAC (Mid-Upper Arm Circumference)", "cm")

    # Respiratory rate
    if module in ("childhood_pneumonia", "newborn_danger", "respiratory_ili",
                  "tobacco_copd"):
        vitals.respiratory_rate = _ask_int("Respiratory rate", "breaths/min")

    print("--- Vitals recorded ---\n")
    return vitals


def interpret_vitals(vitals: Vitals) -> list[str]:
    """
    Rule-based vital interpretation. Returns list of plain-text flag strings.
    This runs fully offline — no LLM needed.
    """
    flags = []

    # BP
    if vitals.systolic_bp is not None and vitals.diastolic_bp is not None:
        if vitals.systolic_bp >= 180 or vitals.diastolic_bp >= 120:
            flags.append(f"SEVERE_HYPERTENSION: BP {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg — hypertensive crisis range")
        elif vitals.systolic_bp >= 140 or vitals.diastolic_bp >= 90:
            flags.append(f"HIGH_BP: BP {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg — above normal range")
        elif vitals.systolic_bp < 90 or vitals.diastolic_bp < 60:
            flags.append(f"LOW_BP: BP {vitals.systolic_bp}/{vitals.diastolic_bp} mmHg — below normal range")

    # Pulse
    if vitals.pulse_rate is not None:
        if vitals.pulse_rate > 100:
            flags.append(f"TACHYCARDIA: Pulse {vitals.pulse_rate} bpm — elevated")
        elif vitals.pulse_rate < 60:
            flags.append(f"BRADYCARDIA: Pulse {vitals.pulse_rate} bpm — low")

    # SpO2
    if vitals.spo2 is not None:
        if vitals.spo2 < 90:
            flags.append(f"CRITICAL_LOW_SPO2: SpO₂ {vitals.spo2}% — severely low oxygen")
        elif vitals.spo2 < 94:
            flags.append(f"LOW_SPO2: SpO₂ {vitals.spo2}% — below normal")

    # Temperature
    if vitals.temperature is not None:
        if vitals.temperature >= 39.0:
            flags.append(f"HIGH_FEVER: Temp {vitals.temperature}°C — high fever")
        elif vitals.temperature >= 37.5:
            flags.append(f"FEVER: Temp {vitals.temperature}°C — fever")
        elif vitals.temperature < 36.0:
            flags.append(f"HYPOTHERMIA: Temp {vitals.temperature}°C — low body temperature")

    # Glucose
    if vitals.blood_glucose_fasting is not None:
        if vitals.blood_glucose_fasting >= 126:
            flags.append(f"HIGH_FASTING_GLUCOSE: {vitals.blood_glucose_fasting} mg/dL — above normal fasting range")
        elif vitals.blood_glucose_fasting < 70:
            flags.append(f"LOW_GLUCOSE: {vitals.blood_glucose_fasting} mg/dL — low blood sugar")
    if vitals.blood_glucose_random is not None:
        if vitals.blood_glucose_random >= 200:
            flags.append(f"HIGH_RANDOM_GLUCOSE: {vitals.blood_glucose_random} mg/dL — above normal")
        elif vitals.blood_glucose_random < 70:
            flags.append(f"LOW_GLUCOSE: {vitals.blood_glucose_random} mg/dL — low blood sugar")

    # BMI
    if vitals.bmi is not None:
        if vitals.bmi >= 30:
            flags.append(f"OBESE: BMI {vitals.bmi}")
        elif vitals.bmi >= 25:
            flags.append(f"OVERWEIGHT: BMI {vitals.bmi}")
        elif vitals.bmi < 18.5:
            flags.append(f"UNDERWEIGHT: BMI {vitals.bmi}")

    # MUAC (children)
    if vitals.muac_cm is not None:
        if vitals.muac_cm < 11.5:
            flags.append(f"SAM: MUAC {vitals.muac_cm} cm — severe acute malnutrition range")
        elif vitals.muac_cm < 12.5:
            flags.append(f"MAM: MUAC {vitals.muac_cm} cm — moderate acute malnutrition range")

    # Respiratory rate
    if vitals.respiratory_rate is not None:
        if vitals.respiratory_rate > 60:
            flags.append(f"TACHYPNEA_SEVERE: RR {vitals.respiratory_rate}/min — very fast breathing")
        elif vitals.respiratory_rate > 40:
            flags.append(f"TACHYPNEA: RR {vitals.respiratory_rate}/min — fast breathing")

    return flags
