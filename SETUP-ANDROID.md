# Jeevan Offline — Android Setup (Termux, Option A)

Run the entire backend on an Android phone via Termux.
No internet needed after setup. Fully offline.

## Minimum phone requirements
- Android 8+ (Oreo or newer)
- 6 GB RAM recommended (4 GB minimum — use whisper `base` model then)
- 8 GB free storage (model + app)

---

## Step 1 — Install Termux

Download from F-Droid (NOT Google Play — that version is outdated):
```
https://f-droid.org/en/packages/com.termux/
```

---

## Step 2 — Bootstrap Termux

Open Termux and run:
```bash
pkg update && pkg upgrade -y
pkg install python git clang make cmake libopenblas -y
pip install --upgrade pip
```

---

## Step 3 — Copy the project to phone

Option A — USB cable (adb):
```bash
adb push jeevan-offline-services/ /data/data/com.termux/files/home/jeevan/
```

Option B — clone from git if you have one set up:
```bash
git clone <your-repo-url> jeevan/
```

Option C — copy via shared folder in Termux:
```bash
cp -r /sdcard/jeevan-offline-services ~/jeevan/
```

---

## Step 4 — Install Python dependencies

```bash
cd ~/jeevan
pip install fastapi uvicorn[standard] pydantic pydantic-settings python-dotenv \
    aiosqlite httpx python-multipart rich twilio huggingface_hub
```

### Install llama-cpp-python on Android (CPU)
```bash
CMAKE_ARGS="-DLLAMA_BLAS=OFF" pip install llama-cpp-python --no-binary llama_cpp_python
```

> If you have a phone with Vulkan GPU support (most modern Android):
> ```bash
> CMAKE_ARGS="-DLLAMA_VULKAN=ON" pip install llama-cpp-python --no-binary llama_cpp_python
> ```

### Install faster-whisper
```bash
pip install faster-whisper
```

---

## Step 5 — Download MedGemma GGUF model

```bash
mkdir -p ~/jeevan/models
pip install huggingface_hub
huggingface-cli login   # paste your HF token

huggingface-cli download unsloth/medgemma-1.5-4b-it-GGUF \
  --include "medgemma-1.5-4b-it-Q4_K_M.gguf" \
  --local-dir ~/jeevan/models
```

For low-RAM phones (4GB), use a smaller quantization:
```bash
huggingface-cli download unsloth/medgemma-1.5-4b-it-GGUF \
  --include "medgemma-1.5-4b-it-Q2_K.gguf" \
  --local-dir ~/jeevan/models
```

Update `.env`:
```
MEDGEMMA_MODEL_PATH=./models/medgemma-1.5-4b-it-Q4_K_M.gguf
LLM_N_THREADS=4
LLM_N_CTX=2048
```

---

## Step 6 — Download Whisper model

faster-whisper downloads automatically on first run.
For low-RAM phones, set in `.env`:
```
WHISPER_MODEL_SIZE=base
```

For good phones (8GB RAM):
```
WHISPER_MODEL_SIZE=large-v3-turbo
```

---

## Step 7 — Download Piper TTS (optional, for voice output)

```bash
# Download Piper binary for aarch64 (ARM Android)
cd ~/jeevan
mkdir -p piper audio/voices

# Get the ARM64 binary
wget https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_aarch64.tar.gz
tar -xzf piper_linux_aarch64.tar.gz -C piper/

# Download Hindi voice (or whichever you need)
wget -P audio/voices/ \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/IN/hemant/medium/hi_IN-hemant-medium.onnx"
wget -P audio/voices/ \
  "https://huggingface.co/rhasspy/piper-voices/resolve/main/hi/IN/hemant/medium/hi_IN-hemant-medium.onnx.json"
```

Update `.env`:
```
PIPER_BINARY_PATH=./piper/piper
PIPER_VOICES_DIR=./audio/voices
```

---

## Step 8 — Configure .env

```bash
cp ~/jeevan/.env.example ~/jeevan/.env
# Edit with nano or vi:
nano ~/jeevan/.env
```

Minimum `.env` for Android:
```
MEDGEMMA_MODEL_PATH=./models/medgemma-1.5-4b-it-Q4_K_M.gguf
WHISPER_MODEL_SIZE=base
WHISPER_DEVICE=cpu
WHISPER_COMPUTE_TYPE=int8
SQLITE_PATH=./data/jeevan_offline.db
LLM_N_THREADS=4
LLM_N_CTX=2048
LLM_MAX_TOKENS=256
```

---

## Step 9 — Run

### Terminal CLI (self-contained on phone):
```bash
cd ~/jeevan
python cli.py
```

### API server (for browser/app access on same WiFi):
```bash
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

Then from any device on the same WiFi hotspot, open:
```
http://<phone-ip>:8001/docs
```

---

## Tips for Termux

- Keep Termux awake: Settings → Battery → Unrestricted for Termux
- Run in background: use `tmux` (`pkg install tmux`)
  ```bash
  tmux new -s jeevan
  python cli.py
  # Ctrl+B then D to detach, tmux attach -t jeevan to return
  ```
- Phone hotspot: enable WiFi hotspot so other devices can reach the API

---

## Audio input on Android

Termux can access the microphone via `termux-microphone-record` (from termux-api):
```bash
pkg install termux-api
# Install Termux:API app from F-Droid
```

The whisper_stt.py will automatically use sounddevice if available,
or accept a file path for pre-recorded audio.
