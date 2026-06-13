"""
Fever module — Dengue & Malaria screening
Rule-based on WHO clinical criteria
Also logs cases to outbreak cluster map
"""

from engine import _result, max_risk

# ── Malaria screening (WHO clinical criteria) ─────────────────────────────────

def screen_malaria(
    temp: float,
    chills_rigors: bool,
    headache: bool,
    vomiting: bool,
    sweating: bool,
    travel_to_endemic: bool,
    tested_positive_rdt: bool = False,
    # danger signs
    altered_consciousness: bool = False,
    convulsion: bool = False,
    prostration: bool = False,       # inability to sit/stand
    severe_anaemia_sx: bool = False, # pallor, severe fatigue
    jaundice: bool = False,
    respiratory_distress: bool = False,
    dark_urine: bool = False,        # haemoglobinuria
    age_months: int = None
):
    flags, advice = [], []
    risk = "LOW"

    # severe malaria danger signs
    severe = [
        ("Altered consciousness", altered_consciousness),
        ("Convulsion", convulsion),
        ("Prostration (unable to sit/stand)", prostration),
        ("Signs of severe anaemia", severe_anaemia_sx),
        ("Jaundice", jaundice),
        ("Respiratory distress", respiratory_distress),
        ("Dark/black urine (haemoglobinuria)", dark_urine),
    ]

    for label, present in severe:
        if present:
            flags.append(label)
            risk = "DANGER"

    if risk == "DANGER":
        advice.append("REFER IMMEDIATELY — Severe Malaria. Give pre-referral rectal artesunate if available.")
        return _result(risk, flags, advice, referral=True)

    if tested_positive_rdt:
        flags.append("RDT Positive for Malaria")
        advice.append("Treat with ACT (artemisinin-based combination therapy) per national protocol")
        risk = "HIGH"
    else:
        # clinical suspicion score
        score = sum([
            temp >= 37.5,
            chills_rigors,
            headache,
            sweating,
            vomiting,
            travel_to_endemic,
        ])
        if score >= 4:
            flags.append("High clinical suspicion for malaria")
            advice.append("Test with RDT if available. If not, treat presumptively in endemic area.")
            risk = "HIGH"
        elif score >= 2:
            flags.append("Moderate clinical suspicion for malaria")
            advice.append("Test with RDT. Monitor fever pattern (tertian/quartan).")
            risk = "MODERATE"

    if age_months is not None and age_months < 60 and risk in ["MODERATE", "HIGH"]:
        advice.append("Child under 5 — malaria in young children can deteriorate rapidly. Prioritize RDT.")

    if not flags:
        advice.append("Malaria unlikely based on symptoms. Consider other fever causes.")
        risk = "LOW"

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))


# ── Dengue screening (WHO 2009 criteria) ─────────────────────────────────────

def screen_dengue(
    temp: float,
    days_of_fever: int,
    headache: bool,
    retro_orbital_pain: bool,    # pain behind eyes
    myalgia: bool,               # muscle pain
    arthralgia: bool,            # joint pain
    rash: bool,
    nausea: bool,
    positive_tourniquet: bool,
    # warning signs (WHO)
    abdominal_pain: bool = False,
    persistent_vomiting: bool = False,
    fluid_accumulation: bool = False,  # ascites/pleural effusion
    mucosal_bleeding: bool = False,
    lethargy: bool = False,
    liver_enlargement: bool = False,
    # severe
    severe_bleeding: bool = False,
    shock: bool = False,
    severe_organ_impairment: bool = False
):
    flags, advice = [], []
    risk = "LOW"

    # severe dengue
    if severe_bleeding or shock or severe_organ_impairment:
        if severe_bleeding:
            flags.append("Severe bleeding")
        if shock:
            flags.append("Dengue shock syndrome signs")
        if severe_organ_impairment:
            flags.append("Severe organ impairment")
        advice.append("REFER IMMEDIATELY — Severe Dengue. IV fluids, monitoring essential.")
        return _result("DANGER", flags, advice, referral=True)

    # warning signs
    warning = {
        "Severe abdominal pain": abdominal_pain,
        "Persistent vomiting": persistent_vomiting,
        "Clinical fluid accumulation": fluid_accumulation,
        "Mucosal bleeding": mucosal_bleeding,
        "Lethargy / restlessness": lethargy,
        "Liver enlargement >2cm": liver_enlargement,
    }
    warning_count = 0
    for label, present in warning.items():
        if present:
            flags.append(f"WARNING: {label}")
            warning_count += 1

    if warning_count >= 1:
        risk = "HIGH"
        advice.append("Dengue with warning signs — REFER for close monitoring, IV access")

    # dengue fever criteria
    dengue_score = sum([
        temp >= 38.0,
        headache,
        retro_orbital_pain,
        myalgia,
        arthralgia,
        rash,
        nausea,
        positive_tourniquet,
    ])

    if dengue_score >= 4 and days_of_fever <= 7:
        flags.append(f"Probable dengue (score {dengue_score}/8, day {days_of_fever} of fever)")
        advice.append("Rest, oral rehydration, paracetamol only (NO aspirin/ibuprofen/NSAIDs)")
        advice.append("Return IMMEDIATELY if: severe abdominal pain, bleeding, or no urine >6h")
        risk = max_risk(risk, "MODERATE")
    elif dengue_score >= 2:
        flags.append("Possible dengue — monitor closely")
        risk = max_risk(risk, "MODERATE")

    # critical phase warning
    if days_of_fever in [4, 5, 6]:
        advice.append(f"Day {days_of_fever} of fever — entering potential critical phase (day 4–6). Watch for warning signs.")

    if not flags:
        advice.append("Dengue criteria not met. Consider other causes of fever.")

    return _result(risk, flags, advice, referral=(risk in ["HIGH", "DANGER"]))
