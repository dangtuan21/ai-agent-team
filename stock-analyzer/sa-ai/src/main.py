"""CLI entry point for the Agentic AI Stock Analysis System."""
import asyncio
import sys
from dotenv import load_dotenv

load_dotenv()


BANNER = """
╔══════════════════════════════════════════════════════════════╗
║          Agentic AI Stock Analysis System                    ║
║  Powered by OpenAI gpt-4o + OpenRouter Llama-3.3 + MCP      ║
╚══════════════════════════════════════════════════════════════╝
  Agent team: Market Data · Technical · Fundamental
              Sentiment  · Risk · Orchestrator
  Type a stock question, or:
    watchlist  — show your saved watchlist
    history    — show past analyses
    quit       — exit
"""

EXAMPLES = [
    "What price should I buy AAPL at?",
    "Is NVDA a good buy right now?",
    "Should I buy or avoid TSLA?",
    "Give me a full analysis of MSFT",
]


async def handle_watchlist():
    from core.mcp_client import MCPClient
    from agents.base import MEMORY_SERVER
    async with MCPClient(MEMORY_SERVER) as mem:
        result = await mem.call_tool("get_watchlist", {})
    import json
    items = json.loads(result)
    if not items:
        print("  (watchlist is empty — symbols are added automatically after each analysis)")
    else:
        print("\n  Your watchlist:")
        for item in items:
            print(f"    • {item['symbol']:8s}  added {item['added_at'][:10]}")


async def handle_history(symbol: str = ""):
    from core.mcp_client import MCPClient
    from agents.base import MEMORY_SERVER
    import json
    async with MCPClient(MEMORY_SERVER) as mem:
        result = await mem.call_tool("get_past_analyses", {"symbol": symbol or "AAPL", "limit": 3})
    items = json.loads(result)
    if not items:
        print("  (no past analyses found)")
    else:
        for item in items:
            print(f"\n  [{item['created_at'][:16]}]  {item['query']}")
            print(f"  {item['result'][:200]}...")


async def main():
    from agents.orchestrator import run as orchestrate

    print(BANNER)
    print("  Example questions:")
    for ex in EXAMPLES:
        print(f"    › {ex}")
    print()

    while True:
        try:
            query = input("Stock Analyst > ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nGoodbye.")
            break

        if not query:
            continue

        low = query.lower()

        if low in {"quit", "exit", "q"}:
            print("Goodbye.")
            break

        if low == "watchlist":
            await handle_watchlist()
            continue

        if low.startswith("history"):
            parts = low.split()
            sym = parts[1].upper() if len(parts) > 1 else ""
            await handle_history(sym)
            continue

        # Run the agent team
        try:
            symbol, recommendation = await orchestrate(query, verbose=True)
            print("─" * 64)
            print(f"  FINAL RECOMMENDATION — {symbol}")
            print("─" * 64)
            print(recommendation)
            print("─" * 64 + "\n")

            # Auto-add to watchlist
            from core.mcp_client import MCPClient
            from agents.base import MEMORY_SERVER
            try:
                async with MCPClient(MEMORY_SERVER) as mem:
                    await mem.call_tool("add_to_watchlist", {"symbol": symbol})
            except Exception:
                pass

        except EnvironmentError as e:
            print(f"\n  Configuration error: {e}")
            print("  Make sure your .env file has OPENAI_API_KEY and OPENROUTER_API_KEY set.\n")
        except Exception as e:
            print(f"\n  Error: {e}\n")
            if "--debug" in sys.argv:
                import traceback
                traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(main())
