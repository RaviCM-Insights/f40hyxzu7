import json
from collections.abc import AsyncIterator, Sequence
from typing import Protocol

import httpx


class ProviderError(Exception):
    def __init__(self, code: str, message: str):
        self.code = code
        self.message = message
        super().__init__(message)


class LLMProvider(Protocol):
    async def stream_text(
        self, model: str, instructions: str, history: Sequence[dict[str, str]]
    ) -> AsyncIterator[str]: ...

    async def list_models(self) -> list[str]: ...


class NvidiaProvider:
    def __init__(self, api_key: str | None, base_url: str, max_output_tokens: int = 2_048):
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.max_output_tokens = max_output_tokens

    def _headers(self) -> dict[str, str]:
        if not self.api_key:
            raise ProviderError(
                "provider_not_configured",
                "Add NVIDIA_API_KEY to the API environment to enable chat responses."
            )
        return {"Authorization": f"Bearer {self.api_key}", "Accept": "application/json"}

    @staticmethod
    def _check_response(response: httpx.Response) -> None:
        if response.is_success:
            return
        if response.status_code == 401 or response.status_code == 403:
            raise ProviderError(
                "provider_auth_error",
                "NVIDIA rejected the configured API key. Check NVIDIA_API_KEY and NVIDIA_BASE_URL."
            )
        if response.status_code == 429:
            raise ProviderError("provider_rate_limited", "The NVIDIA API rate limit was reached. Wait a moment and retry.")
        if response.status_code in {400, 404, 422}:
            raise ProviderError(
                "provider_model_error",
                "NVIDIA rejected this chat request. In Settings, choose a model listed by NVIDIA for your API key, then retry. If every listed model fails, check NVIDIA's model endpoint status and account access.",
            )
        raise ProviderError("provider_unavailable", "The NVIDIA API returned an error. Retry shortly.")

    async def stream_text(
        self, model: str, instructions: str, history: Sequence[dict[str, str]]
    ) -> AsyncIterator[str]:
        headers = self._headers()
        headers["Accept"] = "text/event-stream"
        payload = {
            "model": model,
            "messages": [{"role": "system", "content": instructions}, *history],
            "max_tokens": self.max_output_tokens,
            "stream": True,
        }
        completed = False
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
                async with client.stream(
                    "POST", f"{self.base_url}/chat/completions", headers=headers, json=payload
                ) as response:
                    self._check_response(response)
                    async for line in response.aiter_lines():
                        if not line.startswith("data:"):
                            continue
                        data = line[5:].strip()
                        if data == "[DONE]":
                            completed = True
                            break
                        try:
                            event = json.loads(data)
                        except json.JSONDecodeError:
                            continue

                        choices = event.get("choices") or []

                        # Ignore usage-only events with no choices.
                        if not choices:
                            continue

                        delta = choices[0].get("delta") or {}
                        content = delta.get("content")

                        if isinstance(content, str) and content:
                            yield content
                    if not completed:
                        raise ProviderError("provider_incomplete", "NVIDIA ended the response before completing it. Retry the message.")
        except httpx.TimeoutException as exc:
            raise ProviderError("provider_timeout", "The NVIDIA API timed out. Retry the message.") from exc
        except httpx.RequestError as exc:
            raise ProviderError("provider_unavailable", "The NVIDIA API could not be reached. Check the server connection and retry.") from exc

    async def list_models(self) -> list[str]:
        headers = self._headers()
        try:
            async with httpx.AsyncClient(timeout=httpx.Timeout(30.0, connect=10.0)) as client:
                model_ids: set[str] = set()
                after: str | None = None

                # Most NVIDIA endpoints return the complete catalog in one page.
                # Follow OpenAI-compatible cursor pagination when an endpoint
                # explicitly reports that more models are available.
                for _ in range(100):
                    params = {"after": after} if after else None
                    response = await client.get(
                        f"{self.base_url}/models", headers=headers, params=params
                    )
                    self._check_response(response)
                    payload = response.json()
                    if not isinstance(payload, dict):
                        raise ProviderError("provider_error", "NVIDIA returned an invalid model list.")

                    data = payload.get("data")
                    if data is None:
                        data = payload.get("models")
                    if not isinstance(data, list):
                        raise ProviderError("provider_error", "NVIDIA returned an invalid model list.")

                    page_ids = [
                        item["id"].strip()
                        for item in data
                        if isinstance(item, dict)
                        and isinstance(item.get("id"), str)
                        and item["id"].strip()
                    ]
                    model_ids.update(page_ids)
                    if not payload.get("has_more", False):
                        return sorted(model_ids)

                    next_after = payload.get("last_id") or (page_ids[-1] if page_ids else None)
                    if not isinstance(next_after, str) or not next_after or next_after == after:
                        raise ProviderError("provider_error", "NVIDIA returned an incomplete model list.")
                    after = next_after

            raise ProviderError("provider_error", "NVIDIA model list exceeded the pagination limit.")
        except httpx.TimeoutException as exc:
            raise ProviderError("provider_timeout", "The NVIDIA API timed out while loading models.") from exc
        except httpx.RequestError as exc:
            raise ProviderError("provider_unavailable", "The NVIDIA API could not be reached. Check the server and retry.") from exc
        except (ValueError, json.JSONDecodeError) as exc:
            raise ProviderError("provider_error", "NVIDIA returned an invalid model list.") from exc
