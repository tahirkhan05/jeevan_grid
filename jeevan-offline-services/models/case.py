from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
import uuid

class EmergencyLevel(str, Enum):
    CRITICAL = "CRITICAL"   # life-threatening, refer immediately
    HIGH     = "HIGH"       # refer within 2-4 hours
    MODERATE = "MODERATE"   # refer within 24 hours / monitor
    LOW      = "LOW"        # manage locally, follow up

class CaseStatus(str, Enum):
    OPEN      = "open"
    CLOSED    = "closed"
    REFERRED  = "referred"

class ScreeningFlag(BaseModel):
    code: str               # e.g. "HIGH_BP", "LOW_SPO2"
    label: str              # human readable
    value: Optional[str] = None   # the actual value that triggered it
    is_red_flag: bool = False      # requires urgent referral

class ModuleResult(BaseModel):
    module: str
    flags: List[ScreeningFlag] = []
    emergency_level: EmergencyLevel = EmergencyLevel.LOW
    referral_needed: bool = False
    referral_reason: str = ""
    first_aid_steps: List[str] = []
    llm_summary: str = ""
    disclaimer: str = (
        "This is a screening tool only. It does not diagnose or prescribe. "
        "All red-flag cases must be evaluated by a qualified medical professional. "
        "Clinical rules must be validated by doctors before real deployment."
    )

class CaseCreate(BaseModel):
    patient_id: str
    module: str
    vitals: Optional[Dict[str, Any]] = None
    symptoms: Optional[List[str]] = None
    transcript: Optional[str] = None

class Case(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    patient_id: str
    module: str
    status: CaseStatus = CaseStatus.OPEN
    emergency_level: EmergencyLevel = EmergencyLevel.LOW
    transcript: Optional[str] = None
    vitals: Optional[Dict[str, Any]] = None
    symptoms: List[str] = []
    flags: List[ScreeningFlag] = []
    llm_summary: str = ""
    referral_needed: bool = False
    referral_slip: Optional[str] = None
    first_aid_given: List[str] = []
    synced: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class SMSPayload(BaseModel):
    """Compact sync payload that fits in ~160 chars per SMS segment."""
    v: int = 1              # version
    cid: str                # case_id (first 8 chars)
    pid: str                # patient_id (first 8 chars)
    mod: str                # module short code
    el: str                 # emergency level (C/H/M/L)
    ref: int                # referral_needed (0/1)
    vil: str                # village (first 12 chars)
    dt: str                 # date YYMMDD
    flags: str              # pipe-separated flag codes
