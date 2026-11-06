import secrets
from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings

password_hasher = PasswordHash.recommended()
SESSION_COOKIE = "__Host-assistant_session" if settings.auth_cookie_secure else "assistant_session"
CSRF_COOKIE = "__Host-assistant_csrf" if settings.auth_cookie_secure else "assistant_csrf"
CSRF_HEADER = "x-csrf-token"


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return password_hasher.verify(password, password_hash)
    except Exception:
        return False


def create_session_token(user_id: str, session_version: int) -> str:
    expires = datetime.now(UTC) + timedelta(hours=settings.auth_session_ttl_hours)
    return jwt.encode(
        {"sub": user_id, "ver": session_version, "iat": datetime.now(UTC), "exp": expires},
        settings.secret_key,
        algorithm="HS256",
    )


def decode_session_token(token: str) -> tuple[str, int] | None:
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=["HS256"],
            options={"require": ["sub", "ver", "iat", "exp"]},
        )
    except jwt.InvalidTokenError:
        return None
    subject = payload.get("sub")
    version = payload.get("ver")
    if not isinstance(subject, str) or not isinstance(version, int) or version < 0:
        return None
    return subject, version


def new_csrf_token() -> str:
    return secrets.token_urlsafe(32)

