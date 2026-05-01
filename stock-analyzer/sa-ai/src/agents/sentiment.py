"""Sentiment Agent — news sentiment and analyst consensus (via OpenRouter/Llama)."""
from core.model_router import get_client_and_model
from core.agent_runner import run_agent
from core.mcp_client import MCPClient
from core.logger import get_logger
from agents.base import NEWS_SERVER, fn_tool, SYM

log = get_logger("agent.sentiment")

SYSTEM_PROMPT = """You are a Market Sentiment Agent. Assess the current market sentiment
and analyst opinion for a stock. Analyse:
1. Recent news sentiment — are headlines positive, negative, or mixed?
2. Wall Street analyst consensus — Buy / Hold / Sell, and the average price target
3. The gap between current price and analyst target (upside/downside %)
4. Any notable recent catalysts (earnings, product launches, macro events) mentioned in news
5. An overall sentiment verdict: Bullish / Neutral / Bearish, with reasoning

Be concise and data-driven."""

TOOLS = [
    fn_tool("get_sentiment_score", "Calculate aggregate news sentiment score (-1 to +1)", SYM, ["symbol"]),
    fn_tool("get_analyst_ratings", "Get analyst consensus, mean rating, and price targets", SYM, ["symbol"]),
    fn_tool("get_news", "Fetch recent news headlines",
            {**SYM, "max_articles": {"type": "integer", "default": 8}}, ["symbol"]),
]


async def run(query: str, symbol: str, session_id: str) -> str:
    log.info("Starting | session_id=%s", session_id)
    client, model = get_client_and_model("sentiment")
    log.debug("Using model=%s server=%s | session_id=%s", model, NEWS_SERVER, session_id)
    async with MCPClient(NEWS_SERVER) as mcp:
        log.debug("MCP server connected | session_id=%s", session_id)
        result = await run_agent(
            client=client, model=model,
            system_prompt=SYSTEM_PROMPT,
            user_message=f"Assess market sentiment and analyst opinion for {symbol}. User query: {query}",
            tools=TOOLS,
            tool_handler=mcp.call_tool,
            session_id=session_id,
            agent_name="sentiment",
        )
    log.info("Done | session_id=%s", session_id)
    return result
