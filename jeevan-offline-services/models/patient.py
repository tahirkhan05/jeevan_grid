from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
import uuid

class PatientCreate(BaseModel):
    name: str
    age: int
    gender: str  # M / F / Other
    village: str
    phone: Optional[str] = None
    asha_id: Optional[str] = None
    language: str = "hi"  # hi, te, ta, en, mr, bn, gu, kn, ml, or, pa

class Patient(PatientCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: datetime = Field(default_factory=datetime.utcnow)

class Vitals(BaseModel):
    # Cardiovascular
    systolic_bp: Optional[int] = None       # mmHg
    diastolic_bp: Optional[int] = None      # mmHg
    pulse_rate: Optional[int] = None        # bpm
    spo2: Optional[float] = None            # %

    # Metabolic
    blood_glucose_fasting: Optional[float] = None   # mg/dL
    blood_glucose_random: Optional[float] = None    # mg/dL

    # Basic
    temperature: Optional[float] = None    # Celsius
    weight_kg: Optional[float] = None
    height_cm: Optional[float] = None
    muac_cm: Optional[float] = None        # mid-upper arm circumference (children)

    # Respiratory
    respiratory_rate: Optional[int] = None  # breaths/min

    # Derived (calculated)
    bmi: Optional[float] = None

    def calculate_bmi(self):
        if self.weight_kg and self.height_cm and self.height_cm > 0:
            self.bmi = round(self.weight_kg / ((self.height_cm / 100) ** 2), 1)
        return self.bmi
