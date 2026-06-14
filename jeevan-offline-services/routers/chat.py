"""
Chat router — structured screening session over HTTP.

Mirrors the terminal session flow exactly:
  1. Greet → ask "what is your emergency?"
  2. Route to module using conversation.route_module_from_emergency()
  3. Ask vitals (optional)
  4. Ask symptom questions one-by-one from the module's symptom_questions list
  5. Run rule engine → flags → referral slip
  6. MedGemma enrichment for final summary
  7. TTS: speak each question; STT: accept voice answers

Each HTTP turn returns the NEXT question + any completed result.
"""

import re
import uuid
import json
import base64
import os
import tempfile
from fastapi import APIRouter, UploadFile, File, Form
from fastapi.responses import FileResponse
from pydantic import BaseModel
from typing import Optional, Any
from datetime import datetime

router = APIRouter(prefix="/chat", tags=["chat"])

# ── Session state ────────────────────────────────────────────────────────────
# Each session tracks where we are in the flow
_sessions: dict[str, dict] = {}

STAGES = [
    "greeting",          # show greeting, ask for emergency description
    "routing",           # determine module from emergency text
    "vitals_ask",        # ask if they have test readings
    "vitals_collect",    # collect vitals one by one
    "symptoms",          # ask symptom questions one by one
    "done",              # show result
]

GREETING_MSG = (
    "Hello! I'm Jeevan, your health screening assistant.\n\n"
    "Please describe what you or your family member is experiencing. "
    "What is the main health concern?"
)


# ── Pydantic models ──────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_id: Optional[str] = None
    language: str = "en"


class ChatResponse(BaseModel):
    reply: str
    session_id: str
    stage: str
    done: bool = False
    result: Optional[dict] = None        # filled when stage == "done"
    tts_available: bool = False


# ── TTS helper — speaks text and returns wav path ────────────────────────────
def _tts(text: str, language: str = "en") -> Optional[str]:
    try:
        from services.piper_tts import speak
        path = speak(text, language=language, play_audio=False)
        return path
    except Exception:
        return None


# ── STT is handled client-side (browser MediaRecorder → /chat/stt) ───────────


# ── Session helpers ──────────────────────────────────────────────────────────
def _new_session(language: str = "en") -> dict:
    return {
        "stage": "greeting",
        "language": language,
        "emergency_text": None,
        "module_id": None,
        "patient_info": {"age": None, "gender": None, "name": "Patient"},
        "vitals": {},
        "vitals_stage": None,       # which vital we're currently asking
        "vitals_questions": [],     # remaining vital fields to ask
        "symptom_questions": [],    # list of (key, text, type) remaining
        "symptom_answers": {},
        "flags": [],
        "result": None,
    }


def _get_next_vitals_question(sess: dict) -> Optional[tuple]:
    """Returns (field_key, question_text, type) or None if done."""
    if sess["vitals_questions"]:
        return sess["vitals_questions"][0]
    return None


def _get_next_symptom_question(sess: dict) -> Optional[tuple]:
    """Returns (key, question_text, qtype_str) or None if done."""
    if sess["symptom_questions"]:
        return sess["symptom_questions"][0]
    return None


def _parse_bool(text: str) -> bool:
    t = text.strip().lower()
    return t in ("y", "yes", "haan", "ha", "true", "1", "yeah", "correct")


def _parse_answer(raw: str, qtype) -> Any:
    if qtype == bool or qtype == "bool":
        return _parse_bool(raw)
    try:
        if qtype == int or qtype == "int":
            return int(float(raw.strip()))
        if qtype == float or qtype == "float":
            return float(raw.strip())
    except (ValueError, TypeError):
        return None
    return raw.strip()


def _setup_symptom_questions(sess: dict):
    """Load questions from the module into the session queue."""
    from modules.registry import get_module
    module = get_module(sess["module_id"])
    # Convert type objects to strings for JSON safety
    sess["symptom_questions"] = [
        (key, text, "bool" if t == bool else "int" if t == int else "float" if t == float else "text")
        for key, text, t in module.symptom_questions
    ]


def _setup_vitals_questions(sess: dict):
    """Build the relevant vitals questions for this module."""
    mod = sess["module_id"]
    questions = []

    if mod in ("hypertension_cvd", "pregnancy", "maternal_emergency",
               "diabetes_risk", "anemia", "menstrual_pcos"):
        questions += [
            ("systolic_bp",  "What is the systolic blood pressure reading? (top number, mmHg)", "int"),
            ("diastolic_bp", "What is the diastolic blood pressure reading? (bottom number, mmHg)", "int"),
        ]
    if mod not in ("newborn_danger",):
        questions.append(("pulse_rate", "What is the pulse rate? (beats per minute)", "int"))
    if mod in ("childhood_pneumonia", "tobacco_copd", "maternal_emergency",
               "newborn_danger", "respiratory_ili"):
        questions.append(("spo2", "What is the oxygen saturation (SpO₂) reading? (%)", "float"))
    if mod in ("dengue_malaria", "childhood_pneumonia", "respiratory_ili",
               "newborn_danger", "diarrheal_disease"):
        questions.append(("temperature", "What is the temperature? (°C)", "float"))
    if mod in ("hypertension_cvd", "diabetes_risk", "malnutrition_muac",
               "anemia", "menstrual_pcos"):
        questions += [
            ("weight_kg", "What is the weight? (kg)", "float"),
            ("height_cm", "What is the height? (cm)", "float"),
        ]
    if mod == "malnutrition_muac":
        questions.append(("muac_cm", "What is the MUAC (mid-upper arm circumference)? (cm)", "float"))
    if mod in ("childhood_pneumonia", "newborn_danger", "respiratory_ili", "tobacco_copd"):
        questions.append(("respiratory_rate", "What is the breathing rate? (breaths per minute)", "int"))

    sess["vitals_questions"] = questions


def _run_screening(sess: dict) -> dict:
    """Run rule engine + MedGemma and build the result dict."""
    from modules.registry import get_module
    from models.patient import Vitals, Patient
    from models.case import ScreeningFlag
    from services.vitals import interpret_vitals
    from services.referral import generate_referral_slip

    module = get_module(sess["module_id"])

    # Build Vitals object
    v = sess["vitals"]
    vitals = Vitals(
        systolic_bp=v.get("systolic_bp"),
        diastolic_bp=v.get("diastolic_bp"),
        pulse_rate=v.get("pulse_rate"),
        spo2=v.get("spo2"),
        temperature=v.get("temperature"),
        weight_kg=v.get("weight_kg"),
        height_cm=v.get("height_cm"),
        muac_cm=v.get("muac_cm"),
        respiratory_rate=v.get("respiratory_rate"),
    )
    vitals.calculate_bmi()

    # Rule engine
    flags = module.run_rules(sess["symptom_answers"], vitals)

    # Merge vitals flags
    existing_codes = {f.code for f in flags}
    for vf_label in interpret_vitals(vitals):
        code = vf_label.split(":")[0].strip()
        if code not in existing_codes:
            is_red = any(w in vf_label for w in ["CRITICAL", "SEVERE", "SHOCK", "CRISIS"])
            flags.append(ScreeningFlag(code=code, label=vf_label, is_red_flag=is_red))

    result = module.build_result(flags)

    # MedGemma enrichment
    llm_summary = ""
    try:
        from services.medgemma import analyse_vitals_and_symptoms
        llm_summary = analyse_vitals_and_symptoms(
            module=sess["module_id"],
            vitals=vitals.model_dump(exclude_none=True),
            symptoms=[k for k, v in sess["symptom_answers"].items() if v is True],
            patient_info=sess["patient_info"],
            flags_from_rules=[f.code for f in flags],
        )
        # Strip thinking output from MedGemma
        llm_summary = _strip_thinking(llm_summary)
    except Exception:
        llm_summary = ""

    # Dummy patient for referral slip
    patient_info = sess["patient_info"]
    from models.patient import PatientCreate, Patient
    patient = Patient(
        id="chat-session",
        name=patient_info.get("name", "Patient"),
        age=patient_info.get("age") or 0,
        gender=patient_info.get("gender") or "Unknown",
        village="",
        language=sess.get("language", "en"),
    )

    referral_slip = generate_referral_slip(patient=patient, result=result)

    return {
        "emergency_level": result.emergency_level.value,
        "referral_needed": result.referral_needed,
        "flags": [f.model_dump() for f in flags],
        "first_aid_steps": result.first_aid_steps,
        "llm_summary": llm_summary,
        "referral_slip": referral_slip,
        "disclaimer": result.disclaimer,
        "module": sess["module_id"],
    }


def _strip_thinking(text: str) -> str:
    """Remove chain-of-thought output from MedGemma."""
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL)
    text = re.sub(r"<thought>.*?</thought>", "", text, flags=re.DOTALL)
    # Take only text after the last blank line if it contains reasoning keywords
    bad = ["identify", "apply rules", "response plan", "draft ", "refinement",
           "formulate", "assess severity"]
    if any(b in text.lower() for b in bad):
        paras = [p.strip() for p in text.split("\n\n") if p.strip()]
        # Find first paragraph that doesn't look like reasoning
        for p in paras:
            if not any(b in p.lower() for b in bad):
                return p
        return paras[-1] if paras else text
    return text.strip()


# ── Main chat endpoint ────────────────────────────────────────────────────────
@router.post("", response_model=ChatResponse)
async def chat(req: ChatRequest):
    session_id = req.session_id or str(uuid.uuid4())

    if session_id not in _sessions:
        _sessions[session_id] = _new_session(req.language)

    sess = _sessions[session_id]
    message = req.message.strip()
    stage = sess["stage"]

    reply = ""
    done = False
    result_data = None

    # ── STAGE: greeting ───────────────────────────────────────────────────────
    if stage == "greeting":
        sess["emergency_text"] = message
        sess["stage"] = "routing"

        # Route to module
        from services.conversation import route_module_from_emergency
        patient_info = {
            "age": sess["patient_info"].get("age") or 30,
            "gender": sess["patient_info"].get("gender") or "unknown",
        }
        module_id = route_module_from_emergency(message, patient_info)
        sess["module_id"] = module_id

        # Get module name for user
        from modules.registry import MODULES
        module_name = MODULES[module_id].module_name

        # Explain routing warmly (no LLM — deterministic)
        descriptions = {
            "pregnancy":           "pregnancy and the symptoms you've described",
            "maternal_emergency":  "your situation after delivery",
            "anemia":              "tiredness and related symptoms",
            "menstrual_pcos":      "your menstrual cycle concerns",
            "hypertension_cvd":    "blood pressure and heart health",
            "diabetes_risk":       "blood sugar and related symptoms",
            "tobacco_copd":        "breathing and tobacco-related concerns",
            "childhood_pneumonia": "your child's breathing and chest symptoms",
            "newborn_danger":      "your newborn's health",
            "malnutrition_muac":   "your child's nutrition and growth",
            "dengue_malaria":      "fever and related symptoms",
            "diarrheal_disease":   "stomach symptoms and dehydration",
            "respiratory_ili":     "cough, fever, and respiratory symptoms",
        }
        desc = descriptions.get(module_id, "your health concern")
        reply = (
            f"I understand — I'll ask you a few questions about {desc} to help assess your situation.\n\n"
            f"Do you have any recent test readings available — like blood pressure, temperature, or oxygen level? (yes / no)"
        )
        sess["stage"] = "vitals_ask"

    # ── STAGE: vitals_ask ─────────────────────────────────────────────────────
    elif stage == "vitals_ask":
        if _parse_bool(message):
            _setup_vitals_questions(sess)
            sess["stage"] = "vitals_collect"
            next_q = _get_next_vitals_question(sess)
            if next_q:
                _, q_text, _ = next_q
                reply = f"Great. {q_text}\n(Type the number, or say 'skip' to skip any reading)"
            else:
                # No vitals questions for this module
                _setup_symptom_questions(sess)
                sess["stage"] = "symptoms"
                next_sq = _get_next_symptom_question(sess)
                if next_sq:
                    _, q_text, qtype = next_sq
                    suffix = " (yes / no)" if qtype == "bool" else " (enter a number)" if qtype in ("int", "float") else ""
                    reply = f"Let's check your symptoms.\n\n{q_text}{suffix}"
                else:
                    result_data = _run_screening(sess)
                    sess["stage"] = "done"
                    reply = _format_result(result_data)
                    done = True
        else:
            # No vitals — go straight to symptoms
            sess["vitals"] = {}
            _setup_symptom_questions(sess)
            sess["stage"] = "symptoms"
            next_sq = _get_next_symptom_question(sess)
            if next_sq:
                _, q_text, qtype = next_sq
                suffix = " (yes / no)" if qtype == "bool" else " (enter a number)" if qtype in ("int", "float") else ""
                reply = f"No problem. Let's go through some symptom questions.\n\n{q_text}{suffix}"
            else:
                result_data = _run_screening(sess)
                sess["stage"] = "done"
                reply = _format_result(result_data)
                done = True

    # ── STAGE: vitals_collect ─────────────────────────────────────────────────
    elif stage == "vitals_collect":
        current_q = _get_next_vitals_question(sess)
        if current_q:
            field_key, _, qtype = current_q
            if message.lower() != "skip":
                val = _parse_answer(message, qtype)
                if val is not None:
                    sess["vitals"][field_key] = val
            sess["vitals_questions"].pop(0)

        next_q = _get_next_vitals_question(sess)
        if next_q:
            _, q_text, _ = next_q
            reply = f"{q_text}\n(or say 'skip')"
        else:
            # Vitals done — move to symptoms
            _setup_symptom_questions(sess)
            sess["stage"] = "symptoms"
            next_sq = _get_next_symptom_question(sess)
            if next_sq:
                _, q_text, qtype = next_sq
                suffix = " (yes / no)" if qtype == "bool" else " (enter a number)" if qtype in ("int", "float") else ""
                reply = f"Good, I have your readings. Now let's check symptoms.\n\n{q_text}{suffix}"
            else:
                result_data = _run_screening(sess)
                sess["stage"] = "done"
                reply = _format_result(result_data)
                done = True

    # ── STAGE: symptoms ───────────────────────────────────────────────────────
    elif stage == "symptoms":
        current_q = _get_next_symptom_question(sess)
        if current_q:
            key, _, qtype = current_q
            val = _parse_answer(message, qtype)
            sess["symptom_answers"][key] = val
            sess["symptom_questions"].pop(0)

        next_sq = _get_next_symptom_question(sess)
        if next_sq:
            _, q_text, qtype = next_sq
            suffix = " (yes / no)" if qtype == "bool" else " (enter a number)" if qtype in ("int", "float") else ""
            reply = f"{q_text}{suffix}"
        else:
            # All questions answered — run screening
            result_data = _run_screening(sess)
            sess["result"] = result_data
            sess["stage"] = "done"
            reply = _format_result(result_data)
            done = True

    # ── STAGE: done ───────────────────────────────────────────────────────────
    elif stage == "done":
        result_data = sess.get("result")
        # Allow restarting
        if any(w in message.lower() for w in ["new", "start again", "restart", "another"]):
            _sessions[session_id] = _new_session(sess.get("language", "en"))
            reply = GREETING_MSG
            done = False
        else:
            reply = "Your screening is complete. Type 'new' to start a new screening, or call 1800-123-4567 for more help."
            done = True

    # Speak the reply via TTS
    tts_available = False
    try:
        from services.piper_tts import speak
        wav = speak(reply, language=sess.get("language", "en"), play_audio=False)
        if wav and os.path.exists(wav):
            # Store path for /chat/tts/{session_id} to serve
            sess["last_tts_path"] = wav
            tts_available = True
    except Exception:
        pass

    return ChatResponse(
        reply=reply,
        session_id=session_id,
        stage=sess["stage"],
        done=done,
        result=result_data,
        tts_available=tts_available,
    )


def _format_result(result: dict) -> str:
    """Format screening result as a clean chat message."""
    level = result["emergency_level"]
    referral = result["referral_needed"]
    flags = result.get("flags", [])
    steps = result.get("first_aid_steps", [])
    summary = result.get("llm_summary", "")

    # Emergency level icon
    icon = "🔴" if level == "CRITICAL" else "🟠" if level == "HIGH" else "🟡" if level == "MODERATE" else "🟢"

    lines = [f"{icon} Screening complete — Level: {level}"]

    if referral:
        lines.append("\n⚠️ Please visit a health centre or doctor as soon as possible.")

    if flags:
        lines.append("\nFindings:")
        for f in flags:
            prefix = "  🔺" if f["is_red_flag"] else "  •"
            lines.append(f"{prefix} {f['label']}")

    if steps:
        lines.append("\nWhat to do now:")
        for i, s in enumerate(steps, 1):
            lines.append(f"  {i}. {s}")

    if summary:
        lines.append(f"\n{summary}")

    lines.append("\n_Screening tool only — not a diagnosis. Always consult a qualified health worker._")
    lines.append("\nType 'new' to start a new screening.")

    return "\n".join(lines)


# ── TTS audio endpoint — serve the last spoken WAV ───────────────────────────
@router.get("/tts/{session_id}")
async def get_tts_audio(session_id: str):
    """Serve the TTS WAV for the last reply in a session."""
    sess = _sessions.get(session_id)
    if not sess:
        return {"error": "session not found"}
    path = sess.get("last_tts_path")
    if not path or not os.path.exists(path):
        return {"error": "no audio available"}
    return FileResponse(path, media_type="audio/wav", filename="reply.wav")


# ── STT endpoint — receive audio blob, transcribe with Whisper ───────────────
@router.post("/stt")
async def transcribe(audio: UploadFile = File(...), language: str = Form("en")):
    """
    Receive audio file from browser (webm/wav), transcribe with Whisper.
    Returns { "text": "..." }
    """
    try:
        from faster_whisper import WhisperModel
        from config import settings

        # Save uploaded audio to temp file
        suffix = ".webm" if "webm" in (audio.content_type or "") else ".wav"
        with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as f:
            contents = await audio.read()
            f.write(contents)
            tmp_path = f.name

        # Load model (cached after first load)
        model = WhisperModel(
            settings.whisper_model_size,
            device=settings.whisper_device,
            compute_type=settings.whisper_compute_type,
        )
        lang_code = language[:2] if language else None
        segments, _ = model.transcribe(tmp_path, language=lang_code, beam_size=5)
        text = " ".join(seg.text.strip() for seg in segments).strip()
        os.unlink(tmp_path)
        return {"text": text}
    except Exception as e:
        return {"text": "", "error": str(e)}


# ── Greeting endpoint ─────────────────────────────────────────────────────────
@router.get("/greeting")
async def greeting():
    session_id = str(uuid.uuid4())
    _sessions[session_id] = _new_session()
    return {"reply": GREETING_MSG, "session_id": session_id, "stage": "greeting"}


# ── Clear session ─────────────────────────────────────────────────────────────
@router.delete("/{session_id}")
async def clear_session(session_id: str):
    _sessions.pop(session_id, None)
    return {"cleared": session_id}
