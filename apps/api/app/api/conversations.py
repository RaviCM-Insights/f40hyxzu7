import json
import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select

from app.assistant.service import stream_assistant_reply
from app.core.dependencies import CurrentUser, Database
from app.db.messages import next_message_timestamp
from app.db.models import Conversation, Message
from app.llm.dependencies import get_provider
from app.llm.provider import LLMProvider, ProviderError
from app.schemas import (
    ChatInput,
    ConversationCreate,
    ConversationRead,
    ConversationRename,
    MessageRead,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/conversations", tags=["conversations"])


def owned_conversation(db, user_id: str, conversation_id: str) -> Conversation:
    conversation = db.scalar(
        select(Conversation).where(Conversation.id == conversation_id, Conversation.user_id == user_id)
    )
    if conversation is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.get("", response_model=list[ConversationRead])
def list_conversations(user: CurrentUser, db: Database) -> list[Conversation]:
    return list(db.scalars(select(Conversation).where(Conversation.user_id == user.id).order_by(Conversation.updated_at.desc())).all())


@router.post("", response_model=ConversationRead, status_code=status.HTTP_201_CREATED)
def create_conversation(payload: ConversationCreate, user: CurrentUser, db: Database) -> Conversation:
    conversation = Conversation(user_id=user.id, title=payload.title.strip() or "New conversation")
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return conversation


@router.get("/{conversation_id}/messages", response_model=list[MessageRead])
def list_messages(conversation_id: str, user: CurrentUser, db: Database) -> list[Message]:
    conversation = owned_conversation(db, user.id, conversation_id)
    return list(db.scalars(select(Message).where(Message.conversation_id == conversation.id).order_by(Message.created_at.asc(), Message.id.asc())).all())


@router.patch("/{conversation_id}", response_model=ConversationRead)
def rename_conversation(conversation_id: str, payload: ConversationRename, user: CurrentUser, db: Database) -> Conversation:
    conversation = owned_conversation(db, user.id, conversation_id)
    conversation.title = payload.title.strip()
    db.commit()
    db.refresh(conversation)
    return conversation


@router.delete("/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(conversation_id: str, user: CurrentUser, db: Database) -> None:
    conversation = owned_conversation(db, user.id, conversation_id)
    db.delete(conversation)
    db.commit()


def assistant_stream(db, user, conversation: Conversation, provider: LLMProvider, prompt: str) -> StreamingResponse:
    async def event_stream():
        try:
            async for event in stream_assistant_reply(db, user, conversation, provider, prompt):
                name = event.pop("type")
                yield f"event: {name}\ndata: {json.dumps(event, ensure_ascii=False)}\n\n"
        except ProviderError as exc:
            yield f"event: error\ndata: {json.dumps({'code': exc.code, 'message': exc.message})}\n\n"
        except Exception:
            logger.exception("Assistant stream failed")
            db.rollback()
            yield f"event: error\ndata: {json.dumps({'code': 'assistant_error', 'message': 'The response could not be completed. Retry the message.'})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.post("/{conversation_id}/messages")
def send_message(
    conversation_id: str,
    payload: ChatInput,
    user: CurrentUser,
    db: Database,
    provider: Annotated[LLMProvider, Depends(get_provider)],
) -> StreamingResponse:
    conversation = owned_conversation(db, user.id, conversation_id)
    if conversation.title == "New conversation":
        conversation.title = payload.content[:70]
    db.add(Message(
        conversation_id=conversation.id,
        role="user",
        content=payload.content,
        created_at=next_message_timestamp(db, conversation.id),
    ))
    db.commit()
    return assistant_stream(db, user, conversation, provider, payload.content)


@router.post("/{conversation_id}/regenerate")
def regenerate_message(
    conversation_id: str,
    user: CurrentUser,
    db: Database,
    provider: Annotated[LLMProvider, Depends(get_provider)],
) -> StreamingResponse:
    conversation = owned_conversation(db, user.id, conversation_id)
    recent = list(db.scalars(
        select(Message)
        .where(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.desc(), Message.id.desc())
        .limit(2)
    ).all())
    latest = recent[0] if recent else None
    if latest is None:
        raise HTTPException(status_code=409, detail="There is no user message to regenerate")
    if latest.role == "assistant":
        if len(recent) < 2 or recent[1].role != "user":
            raise HTTPException(status_code=409, detail="There is no user message to regenerate")
        prompt = recent[1].content
        db.delete(latest)
    elif latest.role == "user":
        prompt = latest.content
    else:
        raise HTTPException(status_code=409, detail="There is no user message to regenerate")
    db.commit()
    return assistant_stream(db, user, conversation, provider, prompt)

