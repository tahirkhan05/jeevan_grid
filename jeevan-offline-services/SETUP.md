# Jeevan Offline Services — Setup Guide

> Offline-first rural healthcare screening. Screening only — not a diagnostic tool.
> All clinical rules must be validated by doctors before real deployment.
>
> **Running on Android phone?** See [SETUP-ANDROID.md](SETUP-ANDROID.md)

---

## Quick Start (after all models are downloaded)

```bash
cd jeevan-offline-services
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac/Termux

pip install -r requirements.txt
cp .env.example .env
# edit .env with your model paths

python cli.py                # terminal interface
# OR
uvicorn main:app --host 0.0.0.0 --port 8001   # API server
```

---

## 1. Python Environment

```bash
cd jeevan-offline-services
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac

pip install -r requirements.txt
```

---

## 2. MedGemma 4B (llama-cpp-python)

### Step 1 — Install llama-cpp-python with CPU support
```bash
pip install llama-cpp-python --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu
```

### Step 2 — Download MedGemma GGUF model

Use the **Unsloth GGUF** — pre-quantized, works directly with llama-cpp-python. Do NOT clone the full HuggingFace repo (that's 10GB+ PyTorch weights).

```bash
mkdir models

# huggingface_hub is already in requirements.txt
huggingface-cli download unsloth/medgemma-1.5-4b-it-GGUF \
  --include "medgemma-1.5-4b-it-Q4_K_M.gguf" \
  --local-dir ./models
```

This downloads ~2.7 GB. You need a HuggingFace account and must accept the model license at:
https://huggingface.co/google/medgemma-1.5-4b-it

Then log in once:
```bash
huggingface-cli login
# paste your HF token from https://huggingface.co/settings/tokens
```

### Step 3 — Set path in .env
```
MEDGEMMA_MODEL_PATH=./models/medgemma-1.5-4b-it-Q4_K_M.gguf
```

> If your machine has a GPU, set `LLM_N_GPU_LAYERS=-1` in .env for much faster inference.

---

## 3. Whisper (faster-whisper)

faster-whisper downloads the model automatically on first use.

```bash
pip install faster-whisper
```

Model size options (set in .env):
- `tiny`     — fastest, least accurate (~75MB)
- `base`     — good balance (~150MB)
- `large-v3-turbo` — best accuracy, ~800MB (recommended)

```
WHISPER_MODEL_SIZE=large-v3-turbo
WHISPER_DEVICE=cpu
WHISPER_COMPUTE_TYPE=int8
```

For GPU: `WHISPER_DEVICE=cuda`, `WHISPER_COMPUTE_TYPE=float16`

---

## 4. Piper TTS (Multi-language Voice Output)

### Step 1 — Download Piper binary
```
https://github.com/rhasspy/piper/releases/latest
```
Download for your platform (e.g. `piper_windows_amd64.zip`)

Extract and place the binary:
```
piper/piper.exe    (Windows)
piper/piper        (Linux/Mac)
```

### Step 2 — Download voice models
Voice models: https://huggingface.co/rhasspy/piper-voices

Create folder: `audio/voices/`

Download these `.onnx` + `.onnx.json` pairs:

| Language | File |
|----------|------|
| Hindi    | `hi_IN-hemant-medium.onnx` |
| Telugu   | `te_IN-sai-medium.onnx` |
| Tamil    | `ta_IN-coqui-high.onnx` |
| English  | `en_IN-indic_tts-medium.onnx` |
| Marathi  | `mr_IN-coqui-high.onnx` |
| Bengali  | `bn_IN-coqui-high.onnx` |

Download from: `https://huggingface.co/rhasspy/piper-voices/tree/main`

### Step 3 — Set path in .env
```
PIPER_BINARY_PATH=./piper/piper
PIPER_VOICES_DIR=./audio/voices
```

---

## 5. Twilio (SMS Fallback Sync)

1. Sign up at https://twilio.com (free trial = ~$15 credit)
2. Get Account SID, Auth Token, and a Twilio phone number
3. Add to `.env`:
```
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_FROM_NUMBER=+1XXXXXXXXXX
```

For inbound SMS (to receive sync payloads):
- Set Twilio webhook URL to: `https://your-server.com/sync/sms-inbound`

---

## 6. Environment File

```bash
cp .env.example .env
# Edit .env with your paths and credentials
```

---

## 7. Running

### Terminal CLI (recommended for field use)
```bash
python cli.py
```

### FastAPI server (for Android app / API access)
```bash
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

API docs: http://localhost:8001/docs

---

## 8. Folder Structure After Setup

```
jeevan-offline-services/
├── models/
│   └── medgemma-4b-it-q4_k_m.gguf
├── piper/
│   └── piper.exe
├── audio/
│   └── voices/
│       ├── hi_IN-hemant-medium.onnx
│       ├── hi_IN-hemant-medium.onnx.json
│       └── ...
├── data/
│   └── jeevan_offline.db   (auto-created)
└── ...
```

---

## 9. Safety Notes

- This system does **not** diagnose diseases.
- This system does **not** prescribe medicines.
- All screening flags require validation by a qualified doctor.
- Red-flag cases must be referred immediately to PHC/CHC/hospital.
- SMS payloads are not encrypted — do not include patient PII beyond village name.
