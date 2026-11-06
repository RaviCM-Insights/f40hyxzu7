from typing import Annotated
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import APIRouter, Depends, HTTPException

from app.core.config import settings as app_settings
from app.core.dependencies import CurrentUser, Database
from app.db.models import User
from app.llm.dependencies import get_provider
from app.llm.provider import LLMProvider, ProviderError
from app.schemas import SettingsRead, SettingsUpdate
from app.tools.registry import tool_registry

router = APIRouter(prefix="/settings", tags=["settings"])


def preferences_response(user: User) -> SettingsRead:
    preferences = user.preferences or {}

    return SettingsRead(
        model_id=preferences.get("model_id") or app_settings.default_model,
        response_style=preferences.get("response_style", "clear"),
        timezone=preferences.get("timezone", app_settings.default_timezone),
        enabled_tools=preferences.get("enabled_tools", tool_registry.names),
    )


@router.get("", response_model=SettingsRead)
def get_settings(user: CurrentUser) -> SettingsRead:
    return preferences_response(user)


@router.get("/models")
async def list_models(user: CurrentUser, provider: Annotated[LLMProvider, Depends(get_provider)]) -> dict:
    try:
        return {"models": await provider.list_models()}
    except ProviderError as exc:
        raise HTTPException(status_code=503, detail={"code": exc.code, "message": exc.message}) from exc


@router.put("", response_model=SettingsRead)
async def update_settings(
    payload: SettingsUpdate,
    user: CurrentUser,
    db: Database,
    provider: Annotated[LLMProvider, Depends(get_provider)],
) -> SettingsRead:
    if payload.timezone:
        try:
            ZoneInfo(payload.timezone)
        except (ZoneInfoNotFoundError, ValueError) as exc:
            raise HTTPException(status_code=422, detail="Use a valid IANA time zone, such as Asia/Kolkata") from exc
    if any(name not in tool_registry.names for name in payload.enabled_tools):
        raise HTTPException(status_code=422, detail="One or more selected tools are unavailable")
    current_model = preferences_response(user).model_id
    if payload.model_id and payload.model_id != current_model:
        try:
            available = await provider.list_models()
        except ProviderError as exc:
            raise HTTPException(status_code=503, detail={"code": exc.code, "message": exc.message}) from exc
        if payload.model_id not in available:
            raise HTTPException(status_code=422, detail="Select a model available to the configured provider account")
    enabled_tools = payload.enabled_tools if "enabled_tools" in payload.model_fields_set else (user.preferences or {}).get("enabled_tools", tool_registry.names)
    user.preferences = {
        **(user.preferences or {}),
        "model_id": payload.model_id or app_settings.default_model,
        "response_style": payload.response_style,
        "timezone": payload.timezone,
        "enabled_tools": sorted(set(enabled_tools)),
    }
    db.commit()
    db.refresh(user)
    return preferences_response(user)

