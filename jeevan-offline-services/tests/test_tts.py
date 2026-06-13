"""Test Piper TTS — generates audio and plays it."""
import sys, os
sys.path.insert(0, 'jeevan-offline-services')
os.environ['PIPER_BINARY_PATH'] = './jeevan-offline-services/piper/piper/piper.exe'
os.environ['PIPER_VOICES_DIR']  = './jeevan-offline-services/audio/voices'

from services.piper_tts import speak, _get_voice_path, VOICE_MAP

print("=== TTS VOICE PATH TEST ===")
for lang in ['en', 'hi', 'te', 'ml', 'ta', 'mr']:
    path = _get_voice_path(lang)
    exists = os.path.exists(path)
    print(f"  {lang}: {os.path.basename(path)} {'OK' if exists else 'MISSING'}")

print("\n=== TTS AUDIO TEST ===")
tests = [
    ("What is your emergency? Please describe what you are feeling.", "en"),
    ("आपका स्वास्थ्य कैसा है? कृपया बताएं।", "hi"),
]
for text, lang in tests:
    print(f"  Speaking ({lang}): {text[:50]}...")
    path = speak(text, language=lang, play_audio=True)
    if path and os.path.exists(path):
        size = os.path.getsize(path)
        print(f"  Generated WAV: {size//1024}KB — PASS")
        os.unlink(path)
    else:
        print(f"  FAIL — no audio generated")

print("\nTTS test complete.")
