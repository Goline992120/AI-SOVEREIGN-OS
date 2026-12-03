import os
import secrets
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

def _parse_allowed_origins() -> list[str]:
    raw = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,https://sovereig.ai.studio")
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:3000"]

def _resolve_secret_key() -> str:
    raw = (os.getenv("SOVEREIGN_SECRET_KEY") or "").strip()
    if not raw or raw.lower() in {"auto", "none", "disabled"}:
        return secrets.token_hex(32)
    return raw


class Settings(BaseModel):
    PROJECT_NAME: str = "Sovereign AI Studio - Gemini 4 Argon"
    VERSION: str = "4.0.0-argon"
    API_V1_STR: str = "/api/v1"

    # Gemini API Configuration
    GEMINI_ARGON_API_KEY: str = os.getenv("GEMINI_ARGON_API_KEY") or os.getenv("GEMINI_API_KEY") or ""
    DEFAULT_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
    ARGON_CODENAME: str = "gemini-4-argon"
    APP_MODE: str = os.getenv("SOVEREIGN_APP_MODE", "auto")

    # Sovereign Security (never hardcode static fallback secrets)
    SECRET_KEY: str = _resolve_secret_key()
    ALLOWED_ORIGINS: list[str] = _parse_allowed_origins()

settings = Settings()
