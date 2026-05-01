import asyncio
import json
from typing import Callable, Awaitable
from openai import AsyncOpenAI, RateLimitError
from core.logger import get_logger

log = get_logger("agent_runner")


async def run_agent(
    client: AsyncOpenAI,
    model: str,
    system_prompt: str,
    user_message: str,
    tools: list[dict],
    tool_handler: Callable[[str, dict], Awaitable[str]],
    max_iterations: int = 10,
    max_tokens: int = 1024,
    session_id: str = "",
    agent_name: str = "",
) -> str:
    """Run an OpenAI tool-use loop until the model produces a final text response."""
    log.debug("Starting agent | model=%s max_tokens=%s tools=%s",
              model, max_tokens, [t["function"]["name"] for t in tools])

    messages = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_message},
    ]

    for iteration in range(max_iterations):
        log.debug("Iteration %d — calling model", iteration + 1)
        kwargs: dict = {"max_tokens": max_tokens}
        if tools:
            kwargs["tools"] = tools
            kwargs["tool_choice"] = "auto"

        for attempt in range(4):
            try:
                response = await client.chat.completions.create(
                    model=model,
                    messages=messages,
                    **kwargs,
                )
                break
            except RateLimitError:
                if attempt == 3:
                    raise
                wait = 10 * (2 ** attempt)  # 10s, 20s, 40s
                log.warning("Rate limited (attempt %d/4) — retrying in %ss", attempt + 1, wait)
                await asyncio.sleep(wait)

        if not response.choices:
            raise RuntimeError(f"OpenRouter returned no choices. Full response: {response}")

        log.debug("Token usage | input=%s output=%s | session_id=%s agent=%s",
                  getattr(response.usage, 'prompt_tokens', 0),
                  getattr(response.usage, 'completion_tokens', 0),
                  session_id,
                  agent_name)

        msg = response.choices[0].message
        log.debug("Model response | finish_reason=%s tool_calls=%s",
                  response.choices[0].finish_reason,
                  [tc.function.name for tc in msg.tool_calls] if msg.tool_calls else None)

        msg_dict: dict = {"role": msg.role, "content": msg.content or ""}
        if msg.tool_calls:
            msg_dict["tool_calls"] = [
                {
                    "id": tc.id,
                    "type": "function",
                    "function": {"name": tc.function.name, "arguments": tc.function.arguments},
                }
                for tc in msg.tool_calls
            ]
        messages.append(msg_dict)

        if not msg.tool_calls:
            log.debug("Agent done | tools=%s", [t["function"]["name"] for t in tools])
            return msg.content or ""

        for tc in msg.tool_calls:
            args = json.loads(tc.function.arguments)
            log.debug("Tool call → %s(%s)", tc.function.name, args)
            try:
                result = await tool_handler(tc.function.name, args)
                log.debug("Tool result ← %s: %s", tc.function.name, result[:120])
            except Exception as exc:
                log.warning("Tool error in %s: %s", tc.function.name, exc)
                result = f"Tool error: {exc}"
            messages.append({
                "role": "tool",
                "tool_call_id": tc.id,
                "content": str(result),
            })

    log.warning("Max iterations (%d) reached without final answer", max_iterations)
    return "Max iterations reached without a final answer."
