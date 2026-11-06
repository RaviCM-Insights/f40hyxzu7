from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import Message


def next_message_timestamp(db: Session, conversation_id: str) -> datetime:
    """Give each message a strictly increasing timestamp within its conversation."""
    latest = db.scalar(
        select(func.max(Message.created_at)).where(Message.conversation_id == conversation_id)
    )
    now = datetime.now(UTC)
    if latest is None:
        return now
    if latest.tzinfo is None:
        latest = latest.replace(tzinfo=UTC)
    else:
        latest = latest.astimezone(UTC)
    return max(now, latest + timedelta(microseconds=1))
