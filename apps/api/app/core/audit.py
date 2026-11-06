from sqlalchemy.orm import Session

from app.db.models import AuditLog


def record_audit(db: Session, user_id: str | None, action: str, entity_id: str | None, outcome: str) -> None:
    db.add(AuditLog(user_id=user_id, action=action, entity_id=entity_id, outcome=outcome))

