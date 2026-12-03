import os
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

class Settings(BaseModel):
    PROJECT_NAME: str = "Sovereign AI Studio - Gemini 4 Argon"
    VERSION: str = "4.0.0-argon"
    API_V1_STR: str = "/api/v1"
    
    # Gemini API Configuration
    GEMINI_ARGON_API_KEY: str = os.getenv("GEMINI_ARGON_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
    DEFAULT_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash") # Physical model mapping for 0s latency
    ARGON_CODENAME: str = "gemini-4-argon"
    
    # Sovereign Security
    SECRET_KEY: str = os.getenv("SOVEREIGN_SECRET_KEY", "sovereign-quantum-frontier-argon-key-2026")
    ALLOWED_ORIGINS: list[str] = [
        "http://localhost:3000",
        "https://sovereig.ai.studio",
        "*"
    ]

settings = Settings()
