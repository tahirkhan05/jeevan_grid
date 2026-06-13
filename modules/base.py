"""
Base screening module — all disease modules inherit from this.
Provides the standard question flow, flag collection, and result building.
"""

from abc import ABC, abstractmethod
from models.case import ModuleResult, ScreeningFlag, EmergencyLevel
from models.patient import Vitals, Patient

class BaseModule(ABC):
    module_id: str = ""
    module_name: str = ""

    # Questions to ask — list of (key, question_text, type: bool|int|float|str)
    symptom_questions: list[tuple] = []

    # Red-flag symptom keys — if any answered YES → CRITICAL/HIGH referral
    red_flag_keys: list[str] = []

    # Moderate-flag keys — trigger MODERATE level
    moderate_flag_keys: list[str] = []

    def ask_symptoms(self) -> dict:
        """Terminal prompt for all symptom questions. Returns {key: answer}."""
        answers = {}
        print(f"\n--- {self.module_name} — Questions ---")
        print("Answer based on your own symptoms. Press Enter for yes/no questions.")
        for key, question, qtype in self.symptom_questions:
            if qtype == bool:
                ans = input(f"  {question} (y/n): ").strip().lower()
                answers[key] = ans == "y"
            elif qtype == int:
                val = input(f"  {question} (number): ").strip()
                answers[key] = int(val) if val.isdigit() else None
            elif qtype == float:
                val = input(f"  {question} (number): ").strip()
                try:
                    answers[key] = float(val)
                except ValueError:
                    answers[key] = None
            else:
                answers[key] = input(f"  {question}: ").strip()
        return answers

    @abstractmethod
    def run_rules(self, answers: dict, vitals: Vitals) -> list[ScreeningFlag]:
        """Apply decision tree rules. Return list of flags."""
        ...

    def determine_level(self, flags: list[ScreeningFlag]) -> EmergencyLevel:
        if any(f.is_red_flag for f in flags):
            return EmergencyLevel.CRITICAL
        high_codes = [f.code for f in flags]
        if len(high_codes) >= 3:
            return EmergencyLevel.HIGH
        if high_codes:
            return EmergencyLevel.MODERATE
        return EmergencyLevel.LOW

    @abstractmethod
    def first_aid_steps(self, flags: list[ScreeningFlag]) -> list[str]:
        """Return safe first-aid steps based on flags found."""
        ...

    def build_result(
        self,
        flags: list[ScreeningFlag],
        llm_summary: str = "",
    ) -> ModuleResult:
        level = self.determine_level(flags)
        referral = level in (EmergencyLevel.CRITICAL, EmergencyLevel.HIGH)
        referral_reason = ""
        if referral:
            red_flags = [f.label for f in flags if f.is_red_flag]
            referral_reason = (
                f"Screening found the following concerns: {', '.join(red_flags)}. "
                "Please refer this patient to the nearest PHC or CHC immediately."
            )
        return ModuleResult(
            module=self.module_id,
            flags=flags,
            emergency_level=level,
            referral_needed=referral,
            referral_reason=referral_reason,
            first_aid_steps=self.first_aid_steps(flags),
            llm_summary=llm_summary,
        )
