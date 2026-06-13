"""
Agent A: Case Understanding Agent
- Extracts symptoms from transcript
- Classifies emergency level
- Identifies specialist needed
"""

from models.case import AgentAResult, EmergencyLevel

# Keyword maps for symptom → emergency classification
CRITICAL_KEYWORDS = [
    "bleeding", "unconscious", "not breathing", "heart attack", "stroke",
    "chest pain", "severe bleeding", "pregnant bleeding", "seizure", "fits",
    "accident", "burn", "poisoning", "snake bite", "drowning",
    # Telugu
    "రక్తస్రావం", "స్పృహ తప్పింది", "గుండె నొప్పి",
    # Hindi
    "खून बह रहा", "बेहोश", "दिल का दौरा", "सांस नहीं",
    # Tamil
    "இரத்தம்", "மயக்கம்", "மாரடைப்பு",
]

URGENT_KEYWORDS = [
    "high fever", "vomiting blood", "difficulty breathing", "severe pain",
    "dehydration", "can't walk", "broken bone", "fracture", "head injury",
    "diabetic", "sugar high", "bp high", "high blood pressure",
    "జ్వరం", "వాంతులు", "ఊపిరి", "నొప్పి",
    "तेज बुखार", "उल्टी", "सांस लेने में", "तेज दर्द",
    "காய்ச்சல்", "வாந்தி", "மூச்சு",
]

SPECIALIST_MAP = {
    "pregnant": "Gynecologist",
    "pregnancy": "Gynecologist",
    "delivery": "Gynecologist",
    "heart": "Cardiologist",
    "chest pain": "Cardiologist",
    "eye": "Ophthalmologist",
    "teeth": "Dentist",
    "tooth": "Dentist",
    "bone": "Orthopedic",
    "fracture": "Orthopedic",
    "child": "Pediatrician",
    "infant": "Pediatrician",
    "baby": "Pediatrician",
    "skin": "Dermatologist",
    "mental": "Psychiatrist",
    "diabetes": "Endocrinologist",
    "sugar": "Endocrinologist",
    "kidney": "Nephrologist",
    "urine": "Nephrologist",
}

SYMPTOM_KEYWORDS = [
    "fever", "cough", "cold", "headache", "vomiting", "diarrhea", "pain",
    "bleeding", "rash", "swelling", "fatigue", "weakness", "dizziness",
    "nausea", "chest pain", "breathing", "unconscious", "seizure",
    "జ్వరం", "దగ్గు", "తలనొప్పి", "వాంతులు",
    "बुखार", "खांसी", "सिरदर्द", "उल्टी", "दस्त",
    "காய்ச்சல்", "இருமல்", "தலைவலி",
]

def classify_emergency(transcript: str) -> EmergencyLevel:
    text = transcript.lower()
    for kw in CRITICAL_KEYWORDS:
        if kw.lower() in text:
            return EmergencyLevel.CRITICAL
    for kw in URGENT_KEYWORDS:
        if kw.lower() in text:
            return EmergencyLevel.URGENT
    if any(word in text for word in ["pain", "fever", "sick", "ill", "hurt"]):
        return EmergencyLevel.MODERATE
    return EmergencyLevel.LOW

def extract_symptoms(transcript: str) -> list[str]:
    text = transcript.lower()
    found = []
    for kw in SYMPTOM_KEYWORDS:
        if kw.lower() in text:
            found.append(kw)
    return list(set(found))

def identify_specialist(transcript: str) -> str | None:
    text = transcript.lower()
    for keyword, specialist in SPECIALIST_MAP.items():
        if keyword in text:
            return specialist
    return "General Physician"

def extract_risk_factors(transcript: str) -> list[str]:
    risks = []
    text = transcript.lower()
    if any(w in text for w in ["diabetic", "diabetes", "sugar"]):
        risks.append("Diabetes")
    if any(w in text for w in ["bp", "blood pressure", "hypertension"]):
        risks.append("Hypertension")
    if any(w in text for w in ["heart", "cardiac"]):
        risks.append("Cardiac history")
    if any(w in text for w in ["pregnant", "pregnancy"]):
        risks.append("Pregnancy")
    if any(w in text for w in ["elderly", "old age", "70", "75", "80"]):
        risks.append("Elderly patient")
    return risks

async def run(transcript: str, patient_info: dict) -> AgentAResult:
    """Main entry point for Agent A."""
    emergency_level = classify_emergency(transcript)
    symptoms = extract_symptoms(transcript)
    specialist = identify_specialist(transcript)
    risk_factors = extract_risk_factors(transcript)

    # Build summary
    level_str = emergency_level.value
    summary = (
        f"{level_str} case. Patient: {patient_info.get('name', 'Unknown')}, "
        f"Age: {patient_info.get('age', 'Unknown')}, "
        f"Village: {patient_info.get('village', 'Unknown')}. "
        f"Symptoms: {', '.join(symptoms) if symptoms else 'Not clearly specified'}. "
        f"Recommended specialist: {specialist}."
    )

    return AgentAResult(
        symptoms=symptoms,
        suspected_conditions=[specialist] if specialist else [],
        emergency_level=emergency_level,
        specialist_needed=specialist,
        risk_factors=risk_factors,
        summary=summary,
    )
