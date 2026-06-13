from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class EmergencyLevel(str, Enum):
    CRITICAL = "CRITICAL"       # life threatening, dispatch ambulance immediately
    URGENT = "URGENT"           # needs care within hours
    MODERATE = "MODERATE"       # needs care within a day
    LOW = "LOW"                 # can be managed at home or primary care

class PatientInfo(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    gender: Optional[str] = None
    village: Optional[str] = None
    phone_number: Optional[str] = None
    language_detected: Optional[str] = "en"

class AgentAResult(BaseModel):
    symptoms: List[str] = []
    suspected_conditions: List[str] = []
    emergency_level: EmergencyLevel = EmergencyLevel.LOW
    specialist_needed: Optional[str] = None
    risk_factors: List[str] = []
    summary: str = ""

class HospitalRecommendation(BaseModel):
    hospital_id: str
    name: str
    distance_km: float
    travel_time_minutes: int
    specialties: List[str]
    has_ambulance: bool
    phone: str
    address: str

class AgentBResult(BaseModel):
    recommended_hospitals: List[HospitalRecommendation] = []
    primary_hospital: Optional[HospitalRecommendation] = None

class MedicineInfo(BaseModel):
    branded_name: str
    generic_name: str
    generic_price: float
    branded_price: float
    available_at: List[str] = []  # pharmacy names

class AgentCResult(BaseModel):
    medicines: List[MedicineInfo] = []
    nearest_jan_aushadhi: Optional[str] = None
    estimated_monthly_cost: float = 0.0

class AmbulanceInfo(BaseModel):
    ambulance_id: str
    vehicle_number: str
    driver_name: str
    driver_phone: str
    current_location: str
    distance_km: float
    eta_minutes: int
    type: str  # Basic / Advanced Life Support

class AgentDResult(BaseModel):
    ambulance_dispatched: bool = False
    ambulance: Optional[AmbulanceInfo] = None
    hospital_alerted: bool = False
    eta_to_patient_minutes: Optional[int] = None

class CaseStatus(str, Enum):
    RECEIVED = "RECEIVED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    DISPATCHED = "DISPATCHED"

class HealthcareCase(BaseModel):
    case_id: Optional[str] = None
    patient: PatientInfo
    raw_transcript: str = ""
    status: CaseStatus = CaseStatus.RECEIVED
    agent_a: Optional[AgentAResult] = None
    agent_b: Optional[AgentBResult] = None
    agent_c: Optional[AgentCResult] = None
    agent_d: Optional[AgentDResult] = None
    patient_lat: Optional[float] = None
    patient_lng: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
