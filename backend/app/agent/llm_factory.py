from typing import Optional

from langchain_openai import ChatOpenAI
from langchain_community.chat_models import ChatOllama
from langchain_core.language_models.chat_models import BaseChatModel

from ..config import settings

# provider -> (api_key_attr, base_url_attr, model_attr) 映射表
# Ollama 单独处理，其余均为 OpenAI 兼容协议
_OPENAI_COMPATIBLE_PROVIDERS = {
    "deepseek": ("DEEPSEEK_API_KEY", "DEEPSEEK_BASE_URL", "DEEPSEEK_MODEL"),
    "minimax":  ("MINIMAX_API_KEY",  "MINIMAX_BASE_URL",  "MINIMAX_MODEL"),
    "openrouter": ("OPENROUTER_API_KEY", "OPENROUTER_BASE_URL", "OPENROUTER_MODEL"),
    "kimi":     ("KIMI_API_KEY",     "KIMI_BASE_URL",     "KIMI_MODEL"),
    "qwen":     ("QWEN_API_KEY",     "QWEN_BASE_URL",     "QWEN_MODEL"),
    "lmstudio": (None,               "LMSTUDIO_BASE_URL", "LMSTUDIO_MODEL"),
}


def get_llm(temperature: float = 0.7, provider: Optional[str] = None, api_keys_override: Optional[dict] = None) -> BaseChatModel:
    """
    获取 LLM 实例。

    Args:
        temperature: 采样温度
        provider: 指定 provider 名称，为空则使用全局 LLM_PROVIDER
        api_keys_override: 包含前端传递的自定义 API keys 的字典
    """
    provider = (provider or "").strip() or settings.LLM_PROVIDER
    api_keys_override = api_keys_override or {}

    # ── Ollama ──────────────────────────────────────────────────────
    if provider == "ollama":
        return ChatOllama(
            base_url=settings.OLLAMA_BASE_URL,
            model=settings.OLLAMA_MODEL,
            temperature=temperature,
        )

    # ── OpenAI 兼容 providers ───────────────────────────────────────
    if provider not in _OPENAI_COMPATIBLE_PROVIDERS:
        raise ValueError(f"未知的 LLM provider: {provider}")

    key_attr, url_attr, model_attr = _OPENAI_COMPATIBLE_PROVIDERS[provider]

    # 优先从 api_keys_override 获取，否则从 settings 获取
    if key_attr:
        api_key = api_keys_override.get(provider) or getattr(settings, key_attr, "")
    else:
        api_key = "not-needed"

    base_url = getattr(settings, url_attr)
    model = getattr(settings, model_attr)

    return ChatOpenAI(
        api_key=api_key,
        base_url=base_url,
        model=model,
        temperature=temperature,
        max_tokens=4000,
    )


def list_available_providers() -> list[dict]:
    """返回配置的 provider 列表。"""
    available = []

    # Ollama — 本地服务，始终可用
    available.append({
        "name": "ollama",
        "label": "Ollama (本地)",
        "model": settings.OLLAMA_MODEL,
        "local": True,
        "needs_key": False,
    })

    # LM Studio — 本地服务，始终可用
    available.append({
        "name": "lmstudio",
        "label": "LM Studio (本地)",
        "model": settings.LMSTUDIO_MODEL,
        "local": True,
        "needs_key": False,
    })

    # 云端 providers
    _CLOUD_LABELS = {
        "deepseek": "DeepSeek",
        "minimax": "MiniMax",
        "openrouter": "OpenRouter",
        "kimi": "Kimi (Moonshot)",
        "qwen": "通义千问 (Qwen)",
    }
    for name, (key_attr, url_attr, model_attr) in _OPENAI_COMPATIBLE_PROVIDERS.items():
        if key_attr is None:
            continue  # 本地服务已处理
        api_key = getattr(settings, key_attr, "")
        available.append({
            "name": name,
            "label": _CLOUD_LABELS.get(name, name),
            "model": getattr(settings, model_attr),
            "local": False,
            "has_system_key": bool(api_key),
            "needs_key": True,
        })

    return available
