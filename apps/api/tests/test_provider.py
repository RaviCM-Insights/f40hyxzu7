import json

import httpx
import pytest

from app.llm.provider import NvidiaProvider, ProviderError


def patch_transport(monkeypatch: pytest.MonkeyPatch, handler) -> None:
    original_client = httpx.AsyncClient
    transport = httpx.MockTransport(handler)
    monkeypatch.setattr(
        "app.llm.provider.httpx.AsyncClient",
        lambda **kwargs: original_client(transport=transport, **kwargs),
    )


@pytest.mark.asyncio
async def test_nvidia_stream_sends_chat_request_and_requires_done_marker(monkeypatch: pytest.MonkeyPatch) -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.url == "https://integrate.api.nvidia.com/v1/chat/completions"
        assert request.headers["authorization"] == "Bearer test-key"
        assert request.headers["accept"] == "text/event-stream"
        body = json.loads(request.content)
        assert body["model"] == "nvidia/test-model"
        assert body["max_tokens"] == 512
        assert body["messages"][0] == {"role": "system", "content": "Be helpful"}
        return httpx.Response(
            200,
            headers={"content-type": "text/event-stream"},
            text='data: {"choices":[{"delta":{"content":"NVIDIA response."}}]}\n\ndata: [DONE]\n\n',
        )

    patch_transport(monkeypatch, handler)
    provider = NvidiaProvider("test-key", "https://integrate.api.nvidia.com/v1", max_output_tokens=512)
    chunks = [chunk async for chunk in provider.stream_text("nvidia/test-model", "Be helpful", [{"role": "user", "content": "Hi"}])]
    assert chunks == ["NVIDIA response."]


@pytest.mark.asyncio
async def test_nvidia_stream_rejects_missing_done_marker(monkeypatch: pytest.MonkeyPatch) -> None:
    async def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text='data: {"choices":[{"delta":{"content":"Partial"}}]}\n\n')

    patch_transport(monkeypatch, handler)
    provider = NvidiaProvider("test-key", "https://integrate.api.nvidia.com/v1")
    with pytest.raises(ProviderError, match="NVIDIA ended the response"):
        _ = [chunk async for chunk in provider.stream_text("nvidia/test-model", "Be helpful", [])]


@pytest.mark.asyncio
async def test_nvidia_provider_requires_api_key() -> None:
    provider = NvidiaProvider(None, "https://integrate.api.nvidia.com/v1")
    with pytest.raises(ProviderError, match="NVIDIA_API_KEY"):
        await provider.list_models()


@pytest.mark.asyncio
async def test_nvidia_model_list_uses_authenticated_endpoint(monkeypatch: pytest.MonkeyPatch) -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        assert request.url == "https://integrate.api.nvidia.com/v1/models"
        assert request.headers["authorization"] == "Bearer test-key"
        return httpx.Response(200, json={"data": [{"id": "nvidia/model-b"}, {"id": "nvidia/model-a"}]})

    patch_transport(monkeypatch, handler)
    provider = NvidiaProvider("test-key", "https://integrate.api.nvidia.com/v1/")
    assert await provider.list_models() == ["nvidia/model-a", "nvidia/model-b"]
