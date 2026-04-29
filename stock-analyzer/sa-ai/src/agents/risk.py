"""Risk Agent — volatility, position sizing, buy zone, stop-loss."""
from core.model_router import get_client_and_model
from core.agent_runner import run_agent
from core.mcp_client import MCPClient
from core.logger import get_logger
from agents.base import CALCULATOR_SERVER, fn_tool, SYM

log = get_logger("agent.risk")

SYSTEM_PROMPT = """You are a Risk Assessment Agent. Your job is to define a practical
buy plan with clear risk parameters. Provide:
1. Suggested buy zone — a specific price range (e.g. $205–$212) based on support levels and ATR
2. Stop-loss level — where to exit if wrong (typically 1–2 ATR below support)
3. Price target — reasonable upside based on resistance / trend
4. Risk/reward ratio for the trade
5. Position sizing note — e.g. "high volatility, consider smaller position"
6. Overall risk rating: Low / Medium / High

Use ATR for stop-loss sizing and support/resistance for entry zone."""

TOOLS = [
    fn_tool("calc_atr", "Get ATR for stop-loss sizing and volatility context", SYM, ["symbol"]),
    fn_tool("calc_support_resistance", "Get support and resistance levels for entry/target", SYM, ["symbol"]),
    fn_tool("calc_moving_averages", "Get moving averages to confirm trend context", SYM, ["symbol"]),
    fn_tool("calc_rsi", "Check RSI to avoid buying into overbought conditions", SYM, ["symbol"]),
]


async def run(query: str, symbol: str) -> str:
    log.info("Starting | symbol=%s", symbol)
    client, model = get_client_and_model("risk")
    log.debug("Using model=%s server=%s", model, CALCULATOR_SERVER)
    async with MCPClient(CALCULATOR_SERVER) as mcp:
        log.debug("MCP server connected")
        result = await run_agent(
            client=client, model=model,
            system_prompt=SYSTEM_PROMPT,
            user_message=f"Define a buy plan with risk parameters for {symbol}. User query: {query}",
            tools=TOOLS,
            tool_handler=mcp.call_tool,
        )
    log.info("Done | symbol=%s", symbol)
    return result
