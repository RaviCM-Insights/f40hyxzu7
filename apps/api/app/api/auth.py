import logging

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.core.dependencies import CurrentUser, Database
from app.core.security import (
    CSRF_COOKIE,
    SESSION_COOKIE,
    create_session_token,
    hash_password,
    new_csrf_token,
    verify_password,
)
from app.db.models import User
from app.schemas import AuthInput, UserRead

router = APIRouter(prefix="/auth", tags=["authentication"])
logger = logging.getLogger(__name__)
DUMMY_PASSWORD_HASH = hash_password("constant-time-login-placeholder")


def set_auth_cookies(response: Response, user_id: str, session_version: int) -> str:
    csrf = new_csrf_token()
    common = {
        "secure": settings.auth_cookie_secure,
        "samesite": settings.auth_cookie_samesite,
        "path": "/",
    }
    response.set_cookie(
        SESSION_COOKIE,
        create_session_token(user_id, session_version),
        httponly=True,
        max_age=settings.auth_session_ttl_hours * 3600,
        **common,
    )
    response.set_cookie(CSRF_COOKIE, csrf, httponly=False, max_age=settings.auth_session_ttl_hours * 3600, **common)
    return csrf


@router.post("/register", response_model=dict, status_code=status.HTTP_201_CREATED)
def register(payload: AuthInput, response: Response, db: Database) -> dict:
    if db.scalar(select(User.id).where(User.email == payload.email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(email=payload.email, password_hash=hash_password(payload.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail="An account with this email already exists") from exc
    db.refresh(user)
    csrf = set_auth_cookies(response, user.id, user.session_version)
    return {"user": UserRead.model_validate(user), "csrf_token": csrf}


@router.post("/login", response_model=dict)
def login(payload: AuthInput, response: Response, db: Database) -> dict:
    user = db.scalar(select(User).where(User.email == payload.email))
    password_matches = verify_password(
        payload.password,
        user.password_hash if user is not None else DUMMY_PASSWORD_HASH,
    )
    if user is None or not password_matches:
        logger.warning("security_event=login_failed")
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    csrf = set_auth_cookies(response, user.id, user.session_version)
    return {"user": UserRead.model_validate(user), "csrf_token": csrf}


@router.get("/me", response_model=UserRead)
def current_user(user: CurrentUser) -> User:
    return user


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(user: CurrentUser, db: Database, response: Response) -> Response:
    # Invalidate all previously issued tokens for this account, including copied cookies.
    user.session_version += 1
    db.commit()
    response.delete_cookie(SESSION_COOKIE, path="/", secure=settings.auth_cookie_secure, httponly=True, samesite=settings.auth_cookie_samesite)
    response.delete_cookie(CSRF_COOKIE, path="/", secure=settings.auth_cookie_secure, httponly=False, samesite=settings.auth_cookie_samesite)
    response.headers["Clear-Site-Data"] = '"cache", "cookies", "storage"'
    response.status_code = status.HTTP_204_NO_CONTENT
    return response

