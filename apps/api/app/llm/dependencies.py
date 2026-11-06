
from app.core.config import settings
from app.llm.provider import NvidiaProvider


def get_provider() -> NvidiaProvider:
    return NvidiaProvider(
        api_key=settings.nvidia_api_key,
        base_url=settings.nvidia_base_url,
        max_output_tokens=settings.llm_max_output_tokens,
    )
