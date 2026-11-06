import logging

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError
from sqlalchemy.orm import sessionmaker

from app.core.audit import record_audit
from app.core.dependencies import CurrentUser, Database
from app.tools.registry import ToolContext, tool_registry

router = APIRouter(prefix="/tools", tags=["tools"])
logger = logging.getLogger(__name__)


@router.get("")
def list_tools(user: CurrentUser) -> dict:
    enabled = set((user.preferences or {}).get("enabled_tools", tool_registry.names))
    return {"tools": [item for item in tool_registry.describe() if item["name"] in enabled]}


@router.post("/{name}")
async def execute_tool(name: str, payload: dict, user: CurrentUser, db: Database) -> dict:
    enabled = set((user.preferences or {}).get("enabled_tools", tool_registry.names))
    audit_action = f"tool.{name}" if name in tool_registry.names else "tool.unknown"
    if name not in enabled:
        record_audit(db, user.id, audit_action, None, "rejected")
        db.commit()
        raise HTTPException(status_code=403, detail="This tool is disabled in Settings")
    context = ToolContext(
        user_id=user.id,
        timezone=(user.preferences or {}).get("timezone") or "Asia/Kolkata",
        db_session_factory=sessionmaker(bind=db.get_bind(), autoflush=False, expire_on_commit=False),
    )
    try:
        result = await tool_registry.execute(name, payload, context)
    except KeyError as exc:
        record_audit(db, user.id, audit_action, None, "rejected")
        db.commit()
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValidationError as exc:
        record_audit(db, user.id, audit_action, None, "rejected")
        db.commit()
        errors = [
            {"loc": error.get("loc", ()), "msg": error.get("msg", "Invalid value"), "type": error.get("type", "value_error")}
            for error in exc.errors()
        ]
        raise HTTPException(status_code=422, detail=errors) from exc
    except (ValueError, TimeoutError) as exc:
        record_audit(db, user.id, audit_action, None, "failed")
        db.commit()
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Allowlisted tool failed: %s", name[:70])
        record_audit(db, user.id, audit_action, None, "failed")
        db.commit()
        raise HTTPException(status_code=500, detail="Tool execution failed") from exc
    record_audit(db, user.id, audit_action, None, "succeeded")
    db.commit()
    return result

