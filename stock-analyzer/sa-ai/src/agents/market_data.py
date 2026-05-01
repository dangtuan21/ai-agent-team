"""Market Data Agent — fetches price, volume, and historical data."""
from core.model_router import get_client_and_model
from core.agent_runner import run_agent
from core.mcp_client import MCPClient
from core.logger import get_logger
from agents.base import STOCK_DATA_SERVER, fn_tool, SYM, PERIOD

log = get_logger("agent.market_data")

SYSTEM_PROMPT = """You are a Market Data Agent. Your job is to fetch and summarise current
market data for a given stock. Use your tools to retrieve the current price, 52-week range,
volume, and a brief view of recent price direction. Return a concise structured summary that
another agent can use for analysis — include: current price, 52w high/low, average volume,
and a one-sentence observation about recent price trend."""

TOOLS = [
    fn_tool("get_quote", "Get current stock quote — price, volume, 52-week range",
            SYM, ["symbol"]),
    fn_tool("get_history", "Get recent historical OHLCV data",
            {**SYM, **PERIOD}, ["symbol"]),
]


async def run(query: str, symbol: str, session_id: str) -> str:
    log.info("Starting | session_id=%s", session_id)
    client, model = get_client_and_model("market_data")
    log.debug("Using model=%s server=%s | session_id=%s", model, STOCK_DATA_SERVER, session_id)
    async with MCPClient(STOCK_DATA_SERVER) as mcp:
        log.debug("MCP server connected | session_id=%s", session_id)
        result = await run_agent(
            client=client, model=model,
            system_prompt=SYSTEM_PROMPT,
            user_message=f"Fetch and summarise market data for {symbol}. User query: {query}",
            tools=TOOLS,
            tool_handler=mcp.call_tool,
            session_id=session_id,
            agent_name="market_data",
        )
    log.info("Done | session_id=%s", session_id)
    return result
