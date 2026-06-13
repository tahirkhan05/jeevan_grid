from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseSettings):
    mongodb_uri: str = "mongodb://localhost:27017/jeevan"
    google_maps_api_key: str = ""
    elevenlabs_api_key: str = ""
    elevenlabs_agent_id: str = ""
    twilio_account_sid: str = ""
    twilio_auth_token: str = ""
    twilio_phone_number: str = ""
    opencellid_api_key: str = ""
    base_url: str = "http://localhost:8000"

    class Config:
        env_file = ".env"

settings = Settings()
