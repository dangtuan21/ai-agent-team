"""Shared path helpers and tool definition builders for all agents."""
from pathlib import Path

ROOT = Path(__file__).parent.parent
MCP = ROOT / "mcp_servers"

STOCK_DATA_SERVER   = str(MCP / "stock_data"     / "server.py")
CALCULATOR_SERVER   = str(MCP / "calculator"     / "server.py")
NEWS_SERVER         = str(MCP / "news_sentiment" / "server.py")
MEMORY_SERVER       = str(MCP / "memory"         / "server.py")


def fn_tool(name: str, description: str, properties: dict, required: list[str]) -> dict:
    return {
        "type": "function",
        "function": {
            "name": name,
            "description": description,
            "parameters": {"type": "object", "properties": properties, "required": required},
        },
    }


SYM = {"symbol": {"type": "string", "description": "Stock ticker symbol e.g. AAPL"}}
PERIOD = {"period": {"type": "string", "description": "Data period: 1mo 3mo 6mo 1y", "default": "3mo"}}
