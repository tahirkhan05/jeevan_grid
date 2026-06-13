"""
Menstrual health & PCOS tracker
- Cycle regularity scoring
- PCOS screening (Rotterdam-based rule)
- Dysmenorrhea / abnormal bleeding flags
"""

from engine import _result, max_risk

# ── Cycle tracker ─────────────────────────────────────────────────────────────

def log_cycle(cycles: list):
    """
    cycles: list of dicts [{start, end, flow, pain_score(0-10)}]
    Returns cycle stats + irregularity flag.
    """
    if len(cycles) < 2:
        return {"status": "Need at least 2 cycles to assess regularity", "risk": "LOW"}

    lengths = []
    for i in range(1, len(cycles)):
        try:
            from datetime import datetime
            d1 = datetime.strptime(cycles[i-1]["start"], "%Y-%m-%d")
            d2 = datetime.strptime(cycles[i]["start"], "%Y-%m-%d")
            lengths.append((d2 - d1).days)
        except Exception:
            pass

    if not lengths:
        return {"status": "Could not compute cycle lengths", "risk": "LOW"}

    avg = round(sum(lengths) / len(lengths), 1)
    variation = max(lengths) - min(lengths)

    flags, advice = [], []
    risk = "LOW"

    if avg < 21:
        flags.append(f"Short cycles: avg {avg} days (< 21)")
        advice.append("May indicate hormonal imbalance — consult gynecologist")
        risk = "MODERATE"
    elif avg > 35:
        flags.append(f"Long/irregular cycles: avg {avg} days (> 35)")
        advice.append("Screen for PCOS, thyroid disorder")
        risk = "MODERATE"

    if variation > 9:
        flags.append(f"High cycle variation: {variation} days")
        advice.append("Irregular cycles — track for 3 more months")
        risk = max_risk(risk, "MODERATE")

    # heavy bleeding check
    heavy = [c for c in cycles if c.get("flow") == "heavy"]
    if len(heavy) >= 2:
        flags.append("Recurrent heavy bleeding (menorrhagia)")
        advice.append("Rule out fibroids, coagulopathy, hormonal cause — refer")
        risk = max_risk(risk, "HIGH")

    # pain check
    severe_pain = [c for c in cycles if c.get("pain_score", 0) >= 7]
    if len(severe_pain) >= 2:
        flags.append("Severe recurrent dysmenorrhea (pain ≥7/10)")
        advice.append("Screen for endometriosis — refer to gynecologist")
        risk = max_risk(risk, "MODERATE")

    return _result(risk, flags, advice, referral=(risk == "HIGH"))


# ── PCOS screening (simplified Rotterdam criteria) ────────────────────────────

def screen_pcos(
    irregular_cycles: bool,
    acne: bool,
    excess_hair: bool,          # hirsutism
    hair_loss: bool,            # scalp thinning
    weight_gain: bool,
    skin_darkening: bool,       # acanthosis nigricans
    difficulty_conceiving: bool,
    age: int
):
    flags, advice = [], []
    risk = "LOW"
    score = 0

    criteria = {
        "Irregular/absent periods": irregular_cycles,
        "Acne": acne,
        "Excess facial/body hair (hirsutism)": excess_hair,
        "Scalp hair thinning": hair_loss,
        "Weight gain / difficulty losing weight": weight_gain,
        "Skin darkening (neck/armpits)": skin_darkening,
        "Difficulty conceiving": difficulty_conceiving,
    }

    for label, present in criteria.items():
        if present:
            flags.append(label)
            score += 1

    if irregular_cycles and (excess_hair or acne):
        risk = "MODERATE"
        advice.append("Meets clinical PCOS criteria — refer for ultrasound + hormonal panel")
    elif score >= 3:
        risk = "MODERATE"
        advice.append("Multiple PCOS indicators — recommend gynecologist evaluation")
    elif score >= 1:
        risk = "LOW"
        advice.append("Some symptoms noted — monitor and reassess in 3 months")

    if weight_gain and skin_darkening:
        advice.append("Insulin resistance signs — check fasting glucose")
        risk = max_risk(risk, "MODERATE")

    if difficulty_conceiving and irregular_cycles:
        advice.append("Irregular cycles with infertility concern — refer for fertility evaluation")
        risk = max_risk(risk, "HIGH")

    if not flags:
        advice.append("No PCOS indicators detected")

    return _result(risk, flags, advice, referral=(risk in ["MODERATE", "HIGH"]))
