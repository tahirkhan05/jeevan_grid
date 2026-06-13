"""
MedGemma 4B 4-bit inference via llama-cpp-python.
Acts as the reasoning layer on top of rule-based decision trees.
It screens, summarises, and explains — never diagnoses or prescribes.
"""

from llama_cpp import Llama
from config import settings

_llm: Llama | None = None

SYSTEM_PROMPT = """You are Jeevan, a medical screening assistant for rural India.
You help individuals in underserved areas identify danger signs and decide when to visit a doctor.

STRICT RULES:
- You do NOT diagnose any disease.
- You do NOT prescribe any medicine.
- You only identify screening flags, danger signs, and suggest visiting a health facility when needed.
- Always recommend qualified medical care for red-flag findings.
- Keep responses short, clear, and in plain language suitable for a general audience.
- These rules must be validated by doctors before real deployment."""

def get_llm() -> Llama:
    global _llm
    if _llm is None:
        print(f"[LLM] Loading MedGemma from {settings.medgemma_model_path} ...")
        _llm = Llama(
            model_path=settings.medgemma_model_path,
            n_ctx=settings.llm_n_ctx,
            n_threads=settings.llm_n_threads,
            n_gpu_layers=0,   # CPU only; set to -1 if you have GPU
            verbose=False,
        )
        print("[LLM] MedGemma ready.")
    return _llm

def query(user_message: str, max_tokens: int | None = None) -> str:
    """Run a single-turn inference. Returns the assistant reply text."""
    llm = get_llm()
    tokens = max_tokens or settings.llm_max_tokens

    prompt = f"<start_of_turn>system\n{SYSTEM_PROMPT}<end_of_turn>\n<start_of_turn>user\n{user_message}<end_of_turn>\n<start_of_turn>model\n"

    output = llm(
        prompt,
        max_tokens=tokens,
        temperature=settings.llm_temperature,
        stop=["<end_of_turn>", "<start_of_turn>"],
        echo=False,
    )
    return output["choices"][0]["text"].strip()

def analyse_vitals_and_symptoms(
    module: str,
    vitals: dict,
    symptoms: list[str],
    patient_info: dict,
    flags_from_rules: list[str],
) -> str:
    """
    Ask MedGemma to reason over vitals + symptoms for a given module.
    Returns a plain-language screening summary.
    """
    vitals_str = "\n".join(f"  {k}: {v}" for k, v in vitals.items() if v is not None)
    symptoms_str = ", ".join(symptoms) if symptoms else "none reported"
    flags_str = ", ".join(flags_from_rules) if flags_from_rules else "none"

    prompt = f"""Module: {module}
User: age {patient_info.get('age', '?')}, gender {patient_info.get('gender', '?')}

Vitals:
{vitals_str}

Reported symptoms: {symptoms_str}
Rule-based flags already detected: {flags_str}

Task:
1. Note any additional screening concerns based on the vitals and symptoms.
2. State whether visiting a health facility is needed and why.
3. List 2-3 safe immediate actions the person can take right now.
4. Keep each point to one sentence.
5. Do not diagnose. Do not prescribe medicines."""

    return query(prompt)

def generate_referral_reason(module: str, flags: list[str], patient_info: dict) -> str:
    """Generate a short explanation of why a health facility visit is needed."""
    flags_str = ", ".join(flags) if flags else "multiple screening concerns"
    prompt = f"""Write a 2-sentence note explaining why this person should visit a health facility.
Module: {module}
Age: {patient_info.get('age','?')}, gender {patient_info.get('gender','?')}
Screening flags found: {flags_str}
Do not state a diagnosis. Use screening language only."""
    return query(prompt, max_tokens=150)
