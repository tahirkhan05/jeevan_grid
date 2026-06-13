"""
Conversational flow engine.

voice_mode = True  → every question spoken via TTS, every answer via STT
voice_mode = False → text only, no TTS, no STT prompts

voice_mode is set once when the user first answers by voice (presses V),
and stays True for the entire session.
"""

import os
from rich.console import Console
from rich.panel import Panel

console = Console()


# ── TTS helper ───────────────────────────────────────────────────────────────
def _speak(text: str, language: str = "en"):
    try:
        from services.piper_tts import speak
        speak(text, language=language, play_audio=True)
    except Exception:
        pass


# ── STT helper ───────────────────────────────────────────────────────────────
def _listen(language: str = "en", duration: int = 6) -> str | None:
    try:
        from services.whisper_stt import record_and_transcribe
        lang_code = language[:2] if language else None
        return record_and_transcribe(duration_seconds=duration, language=lang_code)
    except Exception as e:
        console.print(f"  [red]Voice input error: {e}[/red]")
        return None


# ── Photo helper ──────────────────────────────────────────────────────────────
def _ask_photo(prompt: str) -> str | None:
    console.print(f"  [dim]📷  {prompt}[/dim]")
    path = input("     Photo path (or Enter to skip): ").strip()
    if path and os.path.exists(path):
        return path
    if path:
        console.print("  [red]File not found. Skipping.[/red]")
    return None


# ── Core ask() — respects voice_mode ─────────────────────────────────────────
def ask(
    question: str,
    qtype: str = "bool",        # "bool" | "int" | "float" | "text"
    language: str = "en",
    voice_mode: bool = False,   # if True: speak question + listen for answer
    allow_photo: bool = False,
    photo_prompt: str = "",
) -> tuple:
    """
    Ask one question.
    voice_mode=True  → speak question via TTS, record answer via STT
    voice_mode=False → show on screen, accept typed answer
    Returns (answer_value, photo_path_or_None).
    """
    if voice_mode:
        _speak(question, language=language)

    photo_path = None

    # ── bool ──────────────────────────────────────────────────────────────
    if qtype == "bool":
        if voice_mode:
            console.print(f"  [cyan]{question}[/cyan]")
            console.print("  [dim]  Listening for yes/no...[/dim]")
            spoken = _listen(language=language, duration=4)
            if spoken:
                console.print(f"  [dim]  Heard: \"{spoken}\"[/dim]")
                raw = "y" if any(w in spoken.lower() for w in
                    ["yes", "yeah", "haan", "ha", "ہاں", "ஆம்", "అవును",
                     "हाँ", "हां", "correct", "true", "sure"]) else "n"
            else:
                console.print("  [dim]  Couldn't hear — please type:[/dim]")
                raw = input("  → ").strip().lower()
        else:
            console.print(f"  [cyan]{question}[/cyan] [dim](y/n)[/dim]")
            raw = input("  → ").strip().lower()

        answer = raw == "y"
        if allow_photo and answer:
            photo_path = _ask_photo(photo_prompt or "Photo for this symptom (optional)")

    # ── int ───────────────────────────────────────────────────────────────
    elif qtype == "int":
        if voice_mode:
            console.print(f"  [cyan]{question}[/cyan]")
            console.print("  [dim]  Say a number or type it:[/dim]")
            spoken = _listen(language=language, duration=4)
            raw = spoken.strip() if spoken else ""
            if not raw:
                raw = input("  → ").strip()
        else:
            console.print(f"  [cyan]{question}[/cyan] [dim](number)[/dim]")
            raw = input("  → ").strip()
        try:
            answer = int(float(raw))
        except (ValueError, TypeError):
            answer = None

    # ── float ─────────────────────────────────────────────────────────────
    elif qtype == "float":
        if voice_mode:
            console.print(f"  [cyan]{question}[/cyan]")
            console.print("  [dim]  Say a number or type it:[/dim]")
            spoken = _listen(language=language, duration=4)
            raw = spoken.strip() if spoken else ""
            if not raw:
                raw = input("  → ").strip()
        else:
            console.print(f"  [cyan]{question}[/cyan] [dim](number)[/dim]")
            raw = input("  → ").strip()
        try:
            answer = float(raw)
        except (ValueError, TypeError):
            answer = None

    # ── free text ─────────────────────────────────────────────────────────
    else:
        if voice_mode:
            console.print(f"  [cyan]{question}[/cyan]")
            console.print("  [dim]  Listening...[/dim]")
            spoken = _listen(language=language, duration=10)
            if spoken:
                console.print(f"  [dim]  Heard: \"{spoken}\"[/dim]")
                answer = spoken
            else:
                console.print("  [dim]  Couldn't hear — please type:[/dim]")
                answer = input("  → ").strip()
        else:
            console.print(f"  [cyan]{question}[/cyan]")
            answer = input("  → ").strip()

    return answer, photo_path


# ── Step 1: Opening emergency question ───────────────────────────────────────
def ask_emergency(language: str = "en", speak: bool = True) -> tuple[str, bool]:
    """
    Ask "What is your emergency?"
    Returns (emergency_text, voice_mode).
    voice_mode=True if the user answered by voice.
    """
    opening = "What is your emergency? Please describe what you are feeling or what happened."

    if speak:
        _speak(opening, language=language)

    console.print(Panel(
        f"[bold yellow]{opening}[/bold yellow]\n\n"
        "[dim]Type your answer, or press V then Enter to speak.[/dim]",
        border_style="yellow",
        title="[bold]Jeevan Health Screening[/bold]",
    ))

    raw = input("  → ").strip()

    if raw.lower() == "v":
        console.print("[yellow]Listening... speak now[/yellow]")
        spoken = _listen(language=language, duration=15)
        if spoken:
            console.print(f"  [dim]Heard: \"{spoken}\"[/dim]")
            return spoken, True          # ← voice_mode ON for rest of session
        else:
            console.print("  [dim]Couldn't hear. Please type:[/dim]")
            raw = input("  → ").strip()

    return raw, False                    # ← voice_mode OFF, text session


# ── Step 2: LLM module routing ────────────────────────────────────────────────
def route_module_from_emergency(emergency_text: str, patient_info: dict) -> str:
    text = emergency_text.lower()

    # High-confidence keyword rules first
    if any(w in text for w in ["newborn", "new born", "neonatal", "days old", "day old",
                                "just born", "hours old", "infant born"]):
        return "newborn_danger"
    if any(w in text for w in ["loose stool", "watery stool", "diarrhea", "diarrhoea",
                                "loose motion", "stomach upset"]):
        return "diarrheal_disease"
    if any(w in text for w in ["muac", "arm circumference", "very thin", "malnourish",
                                "not growing", "swollen feet", "kwashiorkor"]):
        return "malnutrition_muac"
    if any(w in text for w in ["after delivery", "postpartum", "post delivery",
                                "placenta", "just delivered"]):
        return "maternal_emergency"

    # LLM for ambiguous cases
    try:
        from services.medgemma import query
        prompt = f"""A person describes their health emergency as:
"{emergency_text}"

Patient: age {patient_info.get('age','?')}, gender {patient_info.get('gender','?')}

Choose the single most relevant screening module from this list:
pregnancy, maternal_emergency, anemia, menstrual_pcos,
hypertension_cvd, diabetes_risk, tobacco_copd,
childhood_pneumonia, newborn_danger, malnutrition_muac,
dengue_malaria, diarrheal_disease, respiratory_ili

Reply with ONLY the module name, nothing else."""
        result = query(prompt, max_tokens=20)
        module = result.strip().lower().split()[0].rstrip(".,:")
        from modules.registry import MODULES
        if module in MODULES:
            return module
    except Exception:
        pass

    # Keyword fallback
    if any(w in text for w in ["pregnant", "pregnancy", "fetal", "labour", "labor", "delivery"]):
        return "pregnancy"
    if any(w in text for w in ["chest pain", "heart attack", "heart", "stroke", "blood pressure", "hypertension"]):
        return "hypertension_cvd"
    if any(w in text for w in ["sugar", "diabetes", "glucose", "thirsty", "frequent urine"]):
        return "diabetes_risk"
    if any(w in text for w in ["smoke", "tobacco", "copd", "breathless", "wheeze", "lungs"]):
        return "tobacco_copd"
    if any(w in text for w in ["period", "menstrual", "pcos", "irregular", "missed period"]):
        return "menstrual_pcos"
    if any(w in text for w in ["pale", "tired", "weak", "anemia", "anaemia", "mud", "chalk"]):
        return "anemia"
    if any(w in text for w in ["fever", "malaria", "dengue", "mosquito", "joint pain", "rash", "chills"]):
        return "dengue_malaria"
    if any(w in text for w in ["cough", "cold", "flu", "sore throat", "respiratory"]):
        return "respiratory_ili"
    if any(w in text for w in ["child", "kid", "fast breathing", "chest pull"]):
        return "childhood_pneumonia"

    return "hypertension_cvd"


# ── Step 4: Ask about prior tests ─────────────────────────────────────────────
def ask_vitals_available(language: str = "en", voice_mode: bool = False) -> bool:
    q = "Have you done any tests recently — like blood pressure, sugar, oxygen level, or temperature?"
    answer, _ = ask(q, qtype="bool", language=language, voice_mode=voice_mode)
    return answer


# ── Step 3: LLM explains what it understood in plain language ────────────────
def llm_explain_routing(
    emergency_text: str,
    module_id: str,
    patient_info: dict,
    language: str = "en",
) -> str:
    """
    Build a warm, plain-language confirmation of what was understood.
    Uses the emergency text directly — no LLM needed for this step
    since the LLM is unreliable at producing clean 1-sentence outputs.
    """
    from modules.registry import MODULES

    # Map module → plain human description (no medical jargon)
    MODULE_DESCRIPTIONS = {
        "pregnancy":           "your pregnancy and the symptoms you're experiencing",
        "maternal_emergency":  "your situation after delivery and the symptoms you described",
        "anemia":              "your tiredness and related symptoms",
        "menstrual_pcos":      "your menstrual cycle and related concerns",
        "hypertension_cvd":    "your blood pressure, heart, and breathing concerns",
        "diabetes_risk":       "your blood sugar and related symptoms",
        "tobacco_copd":        "your breathing and tobacco-related concerns",
        "childhood_pneumonia": "your child's breathing and chest symptoms",
        "newborn_danger":      "your newborn's health and warning signs",
        "malnutrition_muac":   "your child's nutrition and growth",
        "dengue_malaria":      "your fever and related symptoms",
        "diarrheal_disease":   "your stomach symptoms and dehydration",
        "respiratory_ili":     "your cough, fever, and breathing symptoms",
    }

    description = MODULE_DESCRIPTIONS.get(module_id, "your health concern")
    return f"I understand. I'll ask you a few quick questions about {description} to help assess your situation."


# ── Step 5: Conversational symptom questions ───────────────────────────────────
def ask_symptoms_conversational(
    module_id: str,
    emergency_text: str,
    language: str = "en",
    voice_mode: bool = False,
) -> dict:
    """
    Ask follow-up symptom questions.
    If voice_mode=True: every question is spoken and every answer is via STT.
    If voice_mode=False: text only.
    Pre-fills anything already mentioned in the emergency description.
    """
    from modules.registry import MODULES
    module = MODULES[module_id]

    prefilled = _prefill_from_text(emergency_text, module.symptom_questions)

    intro = "I have a few follow-up questions."
    console.print(f"\n[bold]{intro}[/bold]")
    if voice_mode:
        _speak(intro, language=language)

    photo_keys = {
        "pale_conjunctiva", "pale_nails", "pale_tongue", "rash",
        "bleeding_skin", "skin_pustules", "oral_lesion", "jaundice_1day",
        "jaundice_feet", "chest_indrawing", "bilateral_edema", "visible_wasting",
    }

    answers = {}
    for key, question, qtype in module.symptom_questions:
        if key in prefilled:
            answers[key] = prefilled[key]
            val_str = "Yes" if prefilled[key] is True else (
                "No" if prefilled[key] is False else str(prefilled[key]))
            console.print(f"  [dim]✓ {question} → {val_str} (from your description)[/dim]")
            continue

        allow_photo = key in photo_keys
        ans, photo = ask(
            question,
            qtype=qtype,
            language=language,
            voice_mode=voice_mode,
            allow_photo=allow_photo,
            photo_prompt=f"Photo of {key.replace('_', ' ')} (optional)",
        )
        answers[key] = ans
        if photo:
            _log_photo(photo, key, answers)

    return answers


# ── Helpers ───────────────────────────────────────────────────────────────────
def _prefill_from_text(text: str, questions: list) -> dict:
    prefilled = {}
    t = text.lower()
    keyword_map = {
        "heavy_bleeding":   any(w in t for w in ["bleeding", "blood", "hemorrhage"]),
        "severe_headache":  any(w in t for w in ["headache", "head pain", "head hurts"]),
        "blurred_vision":   any(w in t for w in ["blurred vision", "can't see", "vision"]),
        "fever":            any(w in t for w in ["fever", "temperature", "hot"]),
        "vomiting":         any(w in t for w in ["vomit", "throwing up", "nausea"]),
        "chest_pain":       any(w in t for w in ["chest pain", "chest tight", "heart"]),
        "breathless":       any(w in t for w in ["breathless", "can't breathe", "breathing"]),
        "breathless_rest":  any(w in t for w in ["can't breathe", "breathless at rest"]),
        "cough":            "cough" in t,
        "dizziness":        any(w in t for w in ["dizzy", "dizziness", "faint"]),
        "convulsions":      any(w in t for w in ["convulsion", "seizure", "fits", "shaking"]),
        "unconscious":      any(w in t for w in ["unconscious", "fainted", "collapsed"]),
        "severe_abd_pain":  any(w in t for w in ["stomach pain", "abdominal", "belly pain"]),
    }
    for key, matched in keyword_map.items():
        if matched:
            for qkey, _, qtype in questions:
                if qkey == key and qtype == bool:
                    prefilled[key] = True
                    break
    return prefilled


def _log_photo(photo_path: str, symptom_key: str, answers: dict):
    console.print(f"  [dim]📷 Photo recorded for {symptom_key}.[/dim]")
    answers[f"_photo_{symptom_key}"] = photo_path
