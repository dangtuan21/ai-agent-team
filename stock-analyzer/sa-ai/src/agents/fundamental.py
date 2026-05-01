"""Fundamental Analysis Agent — valuation, earnings, financial health."""
from core.model_router import get_client_and_model
from core.agent_runner import run_agent
from core.mcp_client import MCPClient
from core.logger import get_logger
from agents.base import STOCK_DATA_SERVER, fn_tool, SYM

log = get_logger("agent.fundamental")

SYSTEM_PROMPT = """You are a Fundamental Analysis Agent. Evaluate the intrinsic value and
financial health of a company. Analyse:
1. Valuation — is the stock cheap, fair, or expensive vs peers? (P/E, P/B, EV/EBITDA)
2. Growth — revenue and earnings growth trends
3. Profitability — margins and return on equity
4. Balance sheet — debt levels
5. A fair value price range estimate based on the fundamentals

Provide a clear fundamental verdict: overvalued / fairly valued / undervalued, with a
justified price range target."""

TOOLS = [
    fn_tool("get_financials", "Get P/E, EPS, growth rates, margins, debt ratios", SYM, ["symbol"]),
    fn_tool("get_quote", "Get current price to compare against fundamental value", SYM, ["symbol"]),
]


async def run(query: str, symbol: str, session_id: str) -> str:
    log.info("Starting | session_id=%s", session_id)
    client, model = get_client_and_model("fundamental")
    log.debug("Using model=%s server=%s | session_id=%s", model, STOCK_DATA_SERVER, session_id)
    async with MCPClient(STOCK_DATA_SERVER) as mcp:
        log.debug("MCP server connected | session_id=%s", session_id)
        result = await run_agent(
            client=client, model=model,
            system_prompt=SYSTEM_PROMPT,
            user_message=f"Analyse the fundamental value and financial health of {symbol}. User query: {query}",
            tools=TOOLS,
            tool_handler=mcp.call_tool,
            session_id=session_id,
            agent_name="fundamental",
        )
    log.info("Done | session_id=%s", session_id)
    return result
