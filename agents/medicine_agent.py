"""
Agent C: Medicine Intelligence Agent
- Maps suspected conditions to common medicines
- Finds generic (Jan Aushadhi) alternatives
- Locates nearest pharmacy
"""

from database import get_db
from models.case import AgentCResult, MedicineInfo
from services.geocoding import get_distance_and_time

# Condition → common medicines mapping
CONDITION_MEDICINE_MAP = {
    "fever": ["Paracetamol", "Ibuprofen"],
    "general physician": ["Paracetamol", "ORS", "Multivitamin"],
    "diabetes": ["Metformin", "Glibenclamide"],
    "hypertension": ["Amlodipine", "Enalapril"],
    "cardiologist": ["Aspirin", "Atorvastatin", "Metoprolol"],
    "gynecologist": ["Iron-Folic Acid", "Calcium", "Vitamin D"],
    "orthopedic": ["Ibuprofen", "Calcium", "Vitamin D"],
    "pediatrician": ["Paracetamol Syrup", "ORS", "Zinc"],
    "dermatologist": ["Clotrimazole", "Hydrocortisone"],
    "nephrologist": ["Furosemide", "Calcium Carbonate"],
    "default": ["Paracetamol", "ORS", "Multivitamin"],
}

async def run(
    suspected_conditions: list[str],
    patient_lat: float,
    patient_lng: float
) -> AgentCResult:
    """Main entry point for Agent C."""
    db = get_db()

    # Determine relevant medicines from conditions
    medicine_names = set()
    for condition in suspected_conditions:
        key = condition.lower()
        meds = CONDITION_MEDICINE_MAP.get(key, CONDITION_MEDICINE_MAP["default"])
        medicine_names.update(meds)

    if not medicine_names:
        medicine_names = set(CONDITION_MEDICINE_MAP["default"])

    # Fetch medicine data from DB
    medicine_records = await db.medicines.find(
        {"generic_name": {"$in": list(medicine_names)}}
    ).to_list(length=20)

    # Fallback: also try branded name match
    if not medicine_records:
        medicine_records = await db.medicines.find(
            {"branded_name": {"$in": list(medicine_names)}}
        ).to_list(length=20)

    medicines = []
    total_cost = 0.0

    for med in medicine_records:
        medicines.append(MedicineInfo(
            branded_name=med.get("branded_name", ""),
            generic_name=med.get("generic_name", ""),
            generic_price=med.get("generic_price", 0.0),
            branded_price=med.get("branded_price", 0.0),
            available_at=med.get("available_at", []),
        ))
        total_cost += med.get("generic_price", 0.0)

    # Find nearest Jan Aushadhi Kendra
    pharmacies = await db.pharmacies.find(
        {"type": "jan_aushadhi", "active": True}
    ).to_list(length=20)

    nearest_pharmacy = None
    min_dist = float("inf")

    for pharmacy in pharmacies:
        dist, _ = await get_distance_and_time(
            (patient_lat, patient_lng),
            (pharmacy["location"]["lat"], pharmacy["location"]["lng"])
        )
        if dist < min_dist:
            min_dist = dist
            nearest_pharmacy = pharmacy["name"]

    return AgentCResult(
        medicines=medicines,
        nearest_jan_aushadhi=nearest_pharmacy,
        estimated_monthly_cost=round(total_cost * 30, 2),
    )
