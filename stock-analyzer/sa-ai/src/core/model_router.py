import os
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# All agents route through OpenRouter (OpenAI-compatible, supports gpt-4o + open models)
# OPENAI_MODEL env var overrides the default for all agents
_DEFAULT_MODEL = "openai/gpt-4o-mini"

def _model() -> str:
    return os.getenv("OPENAI_MODEL", _DEFAULT_MODEL)

def _agent_models() -> dict[str, str]:
    m = _model()
    return {
        "orchestrator": m,
        "market_data":  m,
        "technical":    m,
        "fundamental":  m,
        "sentiment":    m,
        "risk":         m,
    }

_client: AsyncOpenAI | None = None


def get_client() -> AsyncOpenAI:
    global _client
    if _client is None:
        api_key = os.getenv("OPENROUTER_API_KEY")
        if not api_key:
            raise EnvironmentError("OPENROUTER_API_KEY is not set")
        _client = AsyncOpenAI(
            base_url="https://openrouter.ai/api/v1",
            api_key=api_key,
            default_headers={
                "HTTP-Referer": "https://github.com/agenticai-demo",
                "X-Title": "AgenticAI Stock Analyst",
            },
        )
    return _client


def get_client_and_model(agent_name: str) -> tuple[AsyncOpenAI, str]:
    return get_client(), _agent_models()[agent_name]
