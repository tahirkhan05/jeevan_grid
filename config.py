from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseSettings):
    # Models
    medgemma_model_path: str = "./models/medgemma-1.5-4b-it-Q4_K_M.gguf"
    whisper_model_size: str = "distil-large-v3"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    # Piper TTS
    piper_binary_path: str = "./piper/piper/piper.exe"
    piper_voices_dir: str = "./audio/voices"

    # SQLite
    sqlite_path: str = "./data/jeevan_offline.db"

    # App
    app_name: str = "Jeevan Offline Services"
    app_version: str = "1.0.0"
    log_level: str = "INFO"

    # Sync
    sync_endpoint: str = "http://localhost:8000/api/sync/receive"

    # Twilio (for SMS fallback sync)
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_from_number: str = ""

    # LLM
    llm_max_tokens: int = 512
    llm_temperature: float = 0.1
    llm_n_ctx: int = 4096
    llm_n_threads: int = 4

    class Config:
        env_file = ".env"

settings = Settings()
