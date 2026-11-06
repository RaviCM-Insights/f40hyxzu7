from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from openai import APIConnectionError, APIStatusError, AuthenticationError, RateLimitError
from pydantic import BaseModel, Field, field_validator

from app.core.config import settings
from app.core.dependencies import CurrentUser
from app.schemas import reject_nul

router = APIRouter(tags=["chat"])


class ChatInput(BaseModel):
    message: str = Field(min_length=1, max_length=12_000)
    history: list["ChatMessage"] = Field(default_factory=list, max_length=20)

    @field_validator("message")
    @classmethod
    def clean_message(cls, value: str) -> str:
        value = reject_nul(value).strip()
        if not value:
            raise ValueError("Enter a valid message")
        return value


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=12_000)


@router.post("/chat")
async def chat_once(
    payload: ChatInput,
    _user: CurrentUser,
    request: Request,
):
    client = request.app.state.llm_client
    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Set NVIDIA_API_KEY in the API environment."
        )
    messages = [{"role": "system", "content": "You are a helpful AI assistant. Give clear, accurate and useful answers."}]
    messages.extend(item.model_dump() for item in payload.history[-20:])
    messages.append({"role": "user", "content": payload.message})
    try:
        response = await client.chat.completions.create(
            model=settings.nvidia_model,
            messages=messages,
            max_tokens=settings.llm_max_output_tokens,
        )
        reply = response.choices[0].message.content
        if not isinstance(reply, str):
            raise HTTPException(status_code=502, detail="AI returned an invalid response.")
        return {"reply": reply, "model": response.model}
    except AuthenticationError as exc:
        raise HTTPException(status_code=502, detail="AI gateway authentication failed.") from exc
    except RateLimitError as exc:
        raise HTTPException(status_code=429, detail="AI provider request limit reached.") from exc
    except APIConnectionError as exc:
        raise HTTPException(status_code=503, detail="Cannot connect to AI gateway.") from exc
    except APIStatusError as exc:
        raise HTTPException(status_code=502, detail="AI gateway returned an error.") from exc
