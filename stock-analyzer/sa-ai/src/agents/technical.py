"""Technical Analysis Agent — RSI, MACD, Bollinger Bands, support/resistance."""
from core.model_router import get_client_and_model
from core.agent_runner import run_agent
from core.mcp_client import MCPClient
from core.logger import get_logger
from agents.base import CALCULATOR_SERVER, fn_tool, SYM

log = get_logger("agent.technical")

SYSTEM_PROMPT = """You are a Technical Analysis Agent. Analyse price action and momentum
indicators to identify:
1. The current trend (uptrend / downtrend / sideways)
2. Key support and resistance levels
3. RSI reading and what it implies
4. MACD momentum signal
5. Whether price is near Bollinger Band support or resistance
6. A recommended technical entry zone (price range where a buyer should consider entering)

Be specific with price levels. Use the tools to gather data, then provide a clear technical verdict."""

TOOLS = [
    fn_tool("calc_rsi", "Calculate RSI — >70 overbought, <30 oversold", SYM, ["symbol"]),
    fn_tool("calc_macd", "Calculate MACD momentum indicator", SYM, ["symbol"]),
    fn_tool("calc_bollinger", "Calculate Bollinger Bands — price near lower band = support", SYM, ["symbol"]),
    fn_tool("calc_support_resistance", "Identify key support and resistance levels", SYM, ["symbol"]),
    fn_tool("calc_moving_averages", "Calculate SMA 20/50/200 and EMA 12/26 for trend direction", SYM, ["symbol"]),
    fn_tool("calc_atr", "Calculate ATR — average daily price range / volatility", SYM, ["symbol"]),
]


async def run(query: str, symbol: str, session_id: str) -> str:
    log.info("Starting | session_id=%s", session_id)
    client, model = get_client_and_model("technical")
    log.debug("Using model=%s server=%s | session_id=%s", model, CALCULATOR_SERVER, session_id)
    async with MCPClient(CALCULATOR_SERVER) as mcp:
        log.debug("MCP server connected | session_id=%s", session_id)
        result = await run_agent(
            client=client, model=model,
            system_prompt=SYSTEM_PROMPT,
            user_message=f"Perform full technical analysis for {symbol}. User query: {query}",
            tools=TOOLS,
            tool_handler=mcp.call_tool,
            session_id=session_id,
            agent_name="technical",
        )
    log.info("Done | session_id=%s", session_id)
    return result
