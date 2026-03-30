from typing import Literal
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # ── 全局默认 provider ──────────────────────────────────────────
    LLM_PROVIDER: Literal[
        "deepseek", "ollama", "minimax", "lmstudio",
        "openrouter", "kimi", "qwen"
    ] = "deepseek"

    # ── 节点级 provider 覆盖（为空则用全局 LLM_PROVIDER）────────────
    PLAN_PROVIDER: str = ""
    WRITE_PROVIDER: str = ""
    REVIEW_PROVIDER: str = ""

    # ── DeepSeek ───────────────────────────────────────────────────
    DEEPSEEK_API_KEY: str = ""
    DEEPSEEK_BASE_URL: str = "https://api.deepseek.com/v1"
    DEEPSEEK_MODEL: str = "deepseek-chat"

    # ── OpenAI (Optional fallback) ─────────────────────────────────
    OPENAI_API_KEY: str = ""

    # ── Ollama (Local) ─────────────────────────────────────────────
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen2.5:7b"

    # ── MiniMax ────────────────────────────────────────────────────
    MINIMAX_API_KEY: str = ""
    MINIMAX_BASE_URL: str = "https://api.minimax.chat/v1"
    MINIMAX_MODEL: str = "MiniMax-Text-01"

    # ── LM Studio (Local) ─────────────────────────────────────────
    LMSTUDIO_BASE_URL: str = "http://localhost:1234/v1"
    LMSTUDIO_MODEL: str = "default"

    # ── OpenRouter ─────────────────────────────────────────────────
    OPENROUTER_API_KEY: str = ""
    OPENROUTER_BASE_URL: str = "https://openrouter.ai/api/v1"
    OPENROUTER_MODEL: str = "anthropic/claude-3.5-sonnet"

    # ── Kimi (Moonshot) ────────────────────────────────────────────
    KIMI_API_KEY: str = ""
    KIMI_BASE_URL: str = "https://api.moonshot.cn/v1"
    KIMI_MODEL: str = "moonshot-v1-8k"

    # ── Qwen (阿里云 DashScope) ────────────────────────────────────
    QWEN_API_KEY: str = ""
    QWEN_BASE_URL: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    QWEN_MODEL: str = "qwen-plus"

    # ── Database & Infrastructure ──────────────────────────────────
    DATABASE_URL: str = "sqlite+aiosqlite:///data/storyforge.db"
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8100

    SECRET_KEY: str = "super-secret-key-change-me"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    EMBEDDING_MODEL: str = "text-embedding-3-small"

    class Config:
        env_file = ".env"

settings = Settings()
