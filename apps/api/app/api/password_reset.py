import hashlib
import logging
import secrets
import time

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy import delete, select
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.core.dependencies import Database
from app.core.mail import send_password_changed_email, send_password_reset_email
from app.core.password_reset_limits import consume_confirm_limit, consume_request_limit
from app.core.security import hash_password
from app.db.models import PasswordResetToken, User, now_utc
from app.schemas import PasswordResetConfirmInput, PasswordResetRequestInput

router = APIRouter(prefix="/auth/password-reset", tags=["authentication"])
logger = logging.getLogger(__name__)
_generic_request_message = "If an account exists for that email, password reset instructions will be sent."
_minimum_request_duration_seconds = 0.2


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _rate_limited(retry_after: int) -> JSONResponse:
    return JSONResponse(
        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        content={"detail": "Password reset limit reached. Wait before trying again."},
        headers={"Retry-After": str(retry_after)},
    )


@router.post("/request", status_code=status.HTTP_202_ACCEPTED, response_model=dict)
def request_password_reset(
    payload: PasswordResetRequestInput,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Database,
) -> dict[str, str] | JSONResponse:
    started = time.monotonic()
    retry_after = consume_request_limit(_client_ip(request), payload.email)
    if retry_after is not None:
        return _rate_limited(retry_after)
    if not settings.password_reset_email_configured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Password reset email is not configured. Add authenticated TLS SMTP settings to the API environment.",
        )

    now_epoch = int(time.time())
    raw_token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(raw_token.encode("ascii")).hexdigest()
    db.execute(delete(PasswordResetToken).where(PasswordResetToken.expires_at_epoch <= now_epoch))
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is not None:
        db.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
        db.add(
            PasswordResetToken(
                token_hash=token_hash,
                user_id=user.id,
                expires_at_epoch=now_epoch + settings.password_reset_token_ttl_minutes * 60,
                created_at=now_utc(),
            )
        )
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        logger.error("security_event=password_reset_request_storage_failed")
        return {"message": _generic_request_message}

    if user is not None:
        reset_url = f"{settings.app_public_url}/reset-password#reset_token={raw_token}"
        background_tasks.add_task(
            send_password_reset_email,
            user.email,
            reset_url,
            settings.password_reset_token_ttl_minutes,
        )

    remaining = _minimum_request_duration_seconds - (time.monotonic() - started)
    if remaining > 0:
        time.sleep(remaining)
    return {"message": _generic_request_message}


@router.post("/confirm", response_model=dict)
def confirm_password_reset(
    payload: PasswordResetConfirmInput,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Database,
) -> dict[str, str] | JSONResponse:
    token_hash = hashlib.sha256(payload.token.encode("ascii")).hexdigest()
    retry_after = consume_confirm_limit(_client_ip(request), token_hash)
    if retry_after is not None:
        return _rate_limited(retry_after)

    now_epoch = int(time.time())
    claimed_user_id = db.execute(
        delete(PasswordResetToken)
        .where(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.expires_at_epoch > now_epoch,
        )
        .returning(PasswordResetToken.user_id)
    ).scalar_one_or_none()
    if claimed_user_id is None:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset link is invalid or expired.")

    user = db.scalar(select(User).where(User.id == claimed_user_id))
    if user is None:
        db.rollback()
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Reset link is invalid or expired.")

    user.password_hash = hash_password(payload.password)
    user.session_version += 1
    db.execute(delete(PasswordResetToken).where(PasswordResetToken.user_id == user.id))
    try:
        db.commit()
    except SQLAlchemyError as exc:
        db.rollback()
        logger.error("security_event=password_reset_completion_failed")
        raise HTTPException(status_code=503, detail="Password reset could not be completed. Request a new link.") from exc

    background_tasks.add_task(send_password_changed_email, user.email)
    return {"message": "Password updated. Sign in with your new password."}
