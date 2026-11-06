import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Memory

WORD_RE = re.compile(r"[a-z0-9][a-z0-9'-]{1,}", re.IGNORECASE)


def terms(text: str) -> set[str]:
    return {word.casefold() for word in WORD_RE.findall(text)}


def rank_text(query: str, text: str) -> float:
    query_terms = terms(query)
    text_terms = terms(text)
    if not query_terms or not text_terms:
        return 0.0
    overlap = query_terms & text_terms
    return len(overlap) / len(query_terms)


def retrieve_memories(db: Session, user_id: str, query: str, limit: int = 3) -> list[Memory]:
    rows = db.scalars(select(Memory).where(Memory.user_id == user_id)).all()
    ranked = sorted(((rank_text(query, row.content), row) for row in rows), key=lambda item: item[0], reverse=True)
    return [row for score, row in ranked[:limit] if score > 0]

