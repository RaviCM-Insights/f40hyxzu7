from fastapi import APIRouter, HTTPException, status
from sqlalchemy import select

from app.core.dependencies import CurrentUser, Database
from app.db.models import Memory
from app.schemas import MemoryCreate, MemoryRead, MemoryUpdate

router = APIRouter(prefix="/memories", tags=["memory"])


def owned_memory(db, user_id: str, memory_id: str) -> Memory:
    memory = db.scalar(select(Memory).where(Memory.id == memory_id, Memory.user_id == user_id))
    if memory is None:
        raise HTTPException(status_code=404, detail="Memory not found")
    return memory


@router.get("", response_model=list[MemoryRead])
def list_memories(user: CurrentUser, db: Database) -> list[Memory]:
    return list(db.scalars(select(Memory).where(Memory.user_id == user.id).order_by(Memory.updated_at.desc())).all())


@router.post("", response_model=MemoryRead, status_code=status.HTTP_201_CREATED)
def create_memory(payload: MemoryCreate, user: CurrentUser, db: Database) -> Memory:
    memory = Memory(user_id=user.id, content=payload.content.strip(), source=payload.source.strip() if payload.source else None)
    db.add(memory)
    db.commit()
    db.refresh(memory)
    return memory


@router.patch("/{memory_id}", response_model=MemoryRead)
def update_memory(memory_id: str, payload: MemoryUpdate, user: CurrentUser, db: Database) -> Memory:
    memory = owned_memory(db, user.id, memory_id)
    memory.content = payload.content.strip()
    db.commit()
    db.refresh(memory)
    return memory


@router.delete("/{memory_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_memory(memory_id: str, user: CurrentUser, db: Database) -> None:
    db.delete(owned_memory(db, user.id, memory_id))
    db.commit()

