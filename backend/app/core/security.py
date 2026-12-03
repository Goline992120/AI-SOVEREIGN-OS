import hashlib
import hmac
import time
from .config import settings

def generate_sovereign_token(payload: str) -> str:
    """Generate sovereign HMAC signature for payload verification."""
    timestamp = str(int(time.time()))
    message = f"{payload}:{timestamp}".encode('utf-8')
    sig = hmac.new(settings.SECRET_KEY.encode('utf-8'), message, hashlib.sha256).hexdigest()
    return f"{timestamp}.{sig}"

def verify_sovereign_token(token: str, payload: str, max_age_seconds: int = 3600) -> bool:
    """Verify sovereign token validity and TTL."""
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return False
        timestamp_str, sig = parts
        timestamp = int(timestamp_str)
        if time.time() - timestamp > max_age_seconds:
            return False
        expected_msg = f"{payload}:{timestamp_str}".encode('utf-8')
        expected_sig = hmac.new(settings.SECRET_KEY.encode('utf-8'), expected_msg, hashlib.sha256).hexdigest()
        return hmac.compare_digest(sig, expected_sig)
    except Exception:
        return False
