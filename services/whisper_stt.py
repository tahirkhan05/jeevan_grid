"""
Speech-to-text using faster-whisper (Whisper Large-v3 Turbo).
Supports recording from microphone or transcribing an audio file.
"""

import io
import os
import tempfile
import numpy as np
import sounddevice as sd
import soundfile as sf
from faster_whisper import WhisperModel
from config import settings

_model: WhisperModel | None = None

def get_model() -> WhisperModel:
    global _model
    if _model is None:
        print(f"[STT] Loading Whisper {settings.whisper_model_size} — first load takes a moment...")
        _model = WhisperModel(
            settings.whisper_model_size,
            device=settings.whisper_device,
            compute_type=settings.whisper_compute_type,
        )
        print("[STT] Whisper model ready.")
    return _model

def transcribe_file(audio_path: str, language: str | None = None) -> str:
    """Transcribe a WAV/MP3/OGG file. Returns plain text."""
    model = get_model()
    segments, info = model.transcribe(
        audio_path,
        language=language,
        beam_size=5,
        vad_filter=True,
    )
    text = " ".join(seg.text.strip() for seg in segments)
    print(f"[STT] Detected language: {info.language} ({info.language_probability:.0%})")
    return text.strip()

def record_and_transcribe(duration_seconds: int = 10, language: str | None = None) -> str:
    """
    Record from microphone for `duration_seconds`, then transcribe.
    Returns transcribed text.
    """
    sample_rate = 16000
    print(f"[STT] Recording for {duration_seconds}s... (speak now)")

    audio = sd.rec(
        int(duration_seconds * sample_rate),
        samplerate=sample_rate,
        channels=1,
        dtype="float32",
    )
    sd.wait()
    print("[STT] Recording complete. Transcribing...")

    # Write to temp file and transcribe
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        tmp_path = f.name
        sf.write(tmp_path, audio, sample_rate)

    try:
        text = transcribe_file(tmp_path, language=language)
    finally:
        os.unlink(tmp_path)

    return text

def transcribe_bytes(audio_bytes: bytes, language: str | None = None) -> str:
    """Transcribe raw audio bytes (WAV format)."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        f.write(audio_bytes)
        tmp_path = f.name
    try:
        return transcribe_file(tmp_path, language=language)
    finally:
        os.unlink(tmp_path)
