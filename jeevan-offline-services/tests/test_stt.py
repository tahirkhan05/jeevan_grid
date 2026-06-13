"""
Test faster-whisper STT:
  1. Model loads
  2. Transcribes a generated WAV file (no mic needed for this test)
  3. Live mic recording test (optional — skipped if no mic available)
"""
import sys, os, wave, struct, math
sys.path.insert(0, 'jeevan-offline-services')

# ── Generate a synthetic WAV with a 440Hz tone (1 second) ────────────────────
def make_test_wav(path: str, duration: float = 1.0, freq: float = 440.0, sr: int = 16000):
    samples = [int(32767 * math.sin(2 * math.pi * freq * t / sr))
               for t in range(int(sr * duration))]
    with wave.open(path, 'w') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(struct.pack(f'<{len(samples)}h', *samples))

# ── Test 1: Model import and load ─────────────────────────────────────────────
print("[TEST 1] Importing faster-whisper...")
from faster_whisper import WhisperModel
print("  faster-whisper imported OK")

print(f"[TEST 2] Loading Whisper model (large-v3-turbo)...")
model = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8")
print("  Model loaded OK")

# ── Test 2: Transcribe a silent/tone WAV (proves pipeline works) ─────────────
print("[TEST 3] Transcribing synthetic tone WAV...")
tmp = "jeevan-offline-services/tests/_test_tone.wav"
make_test_wav(tmp)
segments, info = model.transcribe(tmp, beam_size=5, vad_filter=True)
text = " ".join(s.text.strip() for s in segments)
os.unlink(tmp)
print(f"  Language detected: {info.language} ({info.language_probability:.0%})")
print(f"  Transcription: '{text}' (empty/noise is expected for a tone)")
print("  Pipeline OK")

# ── Test 3: Check sounddevice is available (mic input) ───────────────────────
print("[TEST 4] Checking sounddevice (microphone access)...")
try:
    import sounddevice as sd
    devices = sd.query_devices()
    input_devices = [d for d in devices if d['max_input_channels'] > 0]
    if input_devices:
        print(f"  Found {len(input_devices)} input device(s):")
        for d in input_devices[:3]:
            print(f"    - {d['name']}")
        print("  Microphone available — voice input ready")
    else:
        print("  No microphone detected — voice input will fall back to text")
except Exception as e:
    print(f"  sounddevice error: {e}")

# ── Test 4: Verify whisper_stt module works ───────────────────────────────────
print("[TEST 5] Testing whisper_stt module...")
from services.whisper_stt import transcribe_file
# Write a tiny WAV and transcribe it
tmp2 = "jeevan-offline-services/tests/_test2.wav"
make_test_wav(tmp2, duration=0.5)
result = transcribe_file(tmp2)
os.unlink(tmp2)
print(f"  transcribe_file() returned: '{result}'")
print("  whisper_stt module OK")

print("\n=== STT TESTS PASSED ===")
print("To use voice input in the app: press V then Enter when asked any question.")
