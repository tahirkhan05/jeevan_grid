"""
Piper TTS — offline text-to-speech in multiple Indian languages.
Calls the piper binary as a subprocess with the appropriate voice model.

Voice model files must be downloaded separately (see SETUP.md).
Supported languages: hi (Hindi), te (Telugu), ta (Tamil), en (English),
                     mr (Marathi), bn (Bengali), gu (Gujarati), kn (Kannada)
"""

import os
import subprocess
import tempfile
import platform
from config import settings

# Map language code → actual downloaded voice model filename
# Available voices (downloaded to audio/voices/):
#   hi_IN-rohan-medium       — Hindi
#   te_IN-padmavathi-medium  — Telugu
#   ml_IN-meera-medium       — Malayalam
#   en_US-lessac-medium      — English (used as fallback for all other languages)
VOICE_MAP = {
    "hi": "hi_IN-rohan-medium.onnx",
    "te": "te_IN-padmavathi-medium.onnx",
    "ml": "ml_IN-meera-medium.onnx",
    "en": "en_US-lessac-medium.onnx",
    # Fallback to English for languages without a downloaded model yet
    "ta": "en_US-lessac-medium.onnx",
    "mr": "en_US-lessac-medium.onnx",
    "bn": "en_US-lessac-medium.onnx",
    "gu": "en_US-lessac-medium.onnx",
    "kn": "en_US-lessac-medium.onnx",
    "pa": "en_US-lessac-medium.onnx",
    "or": "en_US-lessac-medium.onnx",
}

FALLBACK_VOICE = "en_US-lessac-medium.onnx"

def _get_voice_path(language: str) -> str:
    voice_file = VOICE_MAP.get(language, FALLBACK_VOICE)
    path = os.path.join(settings.piper_voices_dir, voice_file)
    # If mapped voice not on disk, fall back to English
    if not os.path.exists(path):
        fallback = os.path.join(settings.piper_voices_dir, FALLBACK_VOICE)
        if os.path.exists(fallback):
            return fallback
    return path

def speak(text: str, language: str = "hi", play_audio: bool = True) -> str | None:
    """
    Convert text to speech using Piper TTS.
    Returns path to generated WAV file.
    If play_audio=True, also plays it via system audio.
    """
    voice_path = _get_voice_path(language)

    if not os.path.exists(voice_path):
        print(f"[TTS] Voice model not found: {voice_path}")
        print(f"[TTS] See SETUP.md for download instructions. Skipping audio.")
        return None

    if not os.path.exists(settings.piper_binary_path):
        print(f"[TTS] Piper binary not found: {settings.piper_binary_path}")
        print("[TTS] See SETUP.md. Skipping audio.")
        return None

    # Output to temp WAV
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f:
        out_path = f.name

    try:
        cmd = [
            settings.piper_binary_path,
            "--model", voice_path,
            "--output_file", out_path,
        ]
        result = subprocess.run(
            cmd,
            input=text.encode("utf-8"),
            capture_output=True,
            timeout=30,
        )
        if result.returncode != 0:
            print(f"[TTS] Piper error: {result.stderr.decode()}")
            return None

        if play_audio:
            _play_wav(out_path)

        return out_path

    except subprocess.TimeoutExpired:
        print("[TTS] Piper timed out.")
        return None
    except Exception as e:
        print(f"[TTS] Error: {e}")
        return None

def _play_wav(path: str):
    """Play WAV using platform-appropriate command."""
    system = platform.system()
    try:
        if system == "Linux":
            subprocess.run(["aplay", path], capture_output=True)
        elif system == "Darwin":
            subprocess.run(["afplay", path], capture_output=True)
        elif system == "Windows":
            import winsound
            winsound.PlaySound(path, winsound.SND_FILENAME)
    except Exception as e:
        print(f"[TTS] Playback error: {e}")

def speak_flags(flags: list[str], language: str = "hi"):
    """Speak a list of concern flags aloud."""
    if not flags:
        return
    text = "Screening found these concerns: " + ". ".join(flags)
    speak(text, language=language)

def speak_referral(reason: str, language: str = "hi"):
    """Speak an urgent visit instruction."""
    speak(f"You should visit a health facility. {reason}", language=language)
