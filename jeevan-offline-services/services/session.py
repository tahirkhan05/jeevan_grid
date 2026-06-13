"""
Session orchestrator.
Flow:
  1. Ask "What is your emergency?" (voice/text)
  2. LLM routes to correct module
  3. Ask "Have you done any tests?" → collect vitals
  4. Conversational follow-up questions (pre-filled from emergency description)
  5. Rule engine + MedGemma enrichment
  6. Referral slip + TTS output
  7. Save to SQLite
"""

import json
import uuid
from datetime import datetime
from models.patient import Patient, Vitals
from models.case import ModuleResult, Case, CaseStatus, ScreeningFlag
from modules.registry import get_module
from services.vitals import collect_vitals, interpret_vitals
from services.referral import generate_referral_slip
from services import piper_tts
from services.conversation import (
    ask_emergency,
    route_module_from_emergency,
    ask_vitals_available,
    ask_symptoms_conversational,
    llm_explain_routing,
)
from database import get_db
from rich.console import Console

console = Console()

try:
    from services import medgemma
    LLM_AVAILABLE = True
except Exception:
    LLM_AVAILABLE = False


async def run_screening_session(
    patient: Patient,
    speak_output: bool = True,
) -> tuple[Case, str]:
    """
    Run a full conversational screening session.
    Returns (Case, referral_slip_text).
    """
    lang = patient.language

    console.print(f"\n[bold green]Starting health screening for {patient.name}[/bold green]")

    # ── Step 1: What is your emergency? ──────────────────────────────────────
    emergency_text, voice_mode = ask_emergency(language=lang, speak=speak_output)
    if not emergency_text:
        emergency_text = "general health check"

    console.print(f"\n[dim]Understood: \"{emergency_text}\"[/dim]")
    if voice_mode:
        console.print("[dim](Voice mode active — questions will be spoken)[/dim]")

    # ── Step 2: Route to module (silently) ───────────────────────────────────
    patient_info = {"age": patient.age, "gender": patient.gender}
    module_id = route_module_from_emergency(emergency_text, patient_info)

    # ── Step 3: LLM tells the user what it understood — no menu ──────────────
    module = get_module(module_id)
    explanation = llm_explain_routing(emergency_text, module_id, patient_info, lang)
    console.print(f"\n[bold green]{explanation}[/bold green]")
    if voice_mode:
        piper_tts.speak(explanation, language=lang)

    # ── Step 4: Vitals ────────────────────────────────────────────────────────
    vitals = Vitals()
    has_tests = ask_vitals_available(language=lang, voice_mode=voice_mode)
    if has_tests:
        if speak_output:
            piper_tts.speak("Please enter your readings now.", language=lang)
        console.print("\n[bold cyan]Enter your test readings:[/bold cyan]")
        vitals = collect_vitals(module_id)
    else:
        console.print("[dim]No prior test readings — skipping vitals.[/dim]")

    vitals_flags = interpret_vitals(vitals)

    # ── Step 5: Conversational symptom questions ──────────────────────────────
    answers = ask_symptoms_conversational(
        module_id=module_id,
        emergency_text=emergency_text,
        language=lang,
        voice_mode=voice_mode,
    )

    # ── Step 6: Rule engine ───────────────────────────────────────────────────
    flags = module.run_rules(answers, vitals)

    # Merge vitals flags (deduplicate)
    existing_codes = {f.code for f in flags}
    for vf in vitals_flags:
        code = vf.split(":")[0].strip()
        if code not in existing_codes:
            is_red = any(w in vf for w in ["CRITICAL", "SEVERE", "SHOCK", "CRISIS"])
            flags.append(ScreeningFlag(code=code, label=vf, is_red_flag=is_red))

    # ── Step 7: LLM enrichment ────────────────────────────────────────────────
    llm_summary = ""
    if LLM_AVAILABLE:
        console.print("\n[dim]Analysing with MedGemma...[/dim]")
        try:
            llm_summary = medgemma.analyse_vitals_and_symptoms(
                module=module_id,
                vitals=vitals.model_dump(exclude_none=True),
                symptoms=[k for k, v in answers.items() if v is True],
                patient_info=patient_info,
                flags_from_rules=[f.code for f in flags],
            )
        except Exception as e:
            console.print(f"[dim]LLM unavailable: {e}[/dim]")
            llm_summary = "Analysis unavailable."

    # ── Step 8: Build result ──────────────────────────────────────────────────
    result: ModuleResult = module.build_result(flags, llm_summary)

    # ── Step 9: Referral slip ─────────────────────────────────────────────────
    referral_slip = generate_referral_slip(
        patient=patient,
        result=result,
        village=patient.village,
    )

    # ── Step 10: Speak output ─────────────────────────────────────────────────
    if speak_output:
        if result.referral_needed:
            piper_tts.speak_referral(result.referral_reason, language=lang)
        elif result.flags:
            piper_tts.speak_flags([f.label for f in result.flags[:3]], language=lang)

    # ── Step 11: Save to SQLite ───────────────────────────────────────────────
    case = Case(
        id=str(uuid.uuid4()),
        patient_id=patient.id,
        module=module_id,
        status=CaseStatus.REFERRED if result.referral_needed else CaseStatus.OPEN,
        emergency_level=result.emergency_level,
        vitals=vitals.model_dump(exclude_none=True),
        symptoms=[k for k, v in answers.items() if v is True],
        flags=flags,
        llm_summary=llm_summary,
        referral_needed=result.referral_needed,
        referral_slip=referral_slip,
        first_aid_given=result.first_aid_steps,
        transcript=emergency_text,
    )
    await _save_case(case)

    return case, referral_slip


async def _save_case(case: Case):
    db = await get_db()
    now = datetime.utcnow().isoformat()
    await db.execute(
        """INSERT INTO cases
           (id, patient_id, module, status, emergency_level, vitals_json,
            symptoms_json, flags_json, llm_summary, referral_needed,
            referral_slip, first_aid_given, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (
            case.id,
            case.patient_id,
            case.module,
            case.status.value,
            case.emergency_level.value,
            json.dumps(case.vitals),
            json.dumps(case.symptoms),
            json.dumps([f.model_dump() for f in case.flags]),
            case.llm_summary,
            int(case.referral_needed),
            case.referral_slip,
            json.dumps(case.first_aid_given),
            now,
            now,
        ),
    )
    await db.commit()
    console.print(f"[dim][DB] Case saved: {case.id[:8]}[/dim]")
