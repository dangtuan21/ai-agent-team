"""Orchestrator Agent — extracts ticker, runs specialist agents in parallel, synthesises."""
import asyncio
import os
import re
import uuid
from datetime import datetime
from core.model_router import get_client_and_model
from core.mcp_client import MCPClient
from core.logger import get_logger
from core.status_tracker import AgentStatusTracker
from agents.base import MEMORY_SERVER
from compression.headroom_manager import HeadroomManager
import agents.market_data  as market_data_agent
import agents.technical    as technical_agent
import agents.fundamental  as fundamental_agent
import agents.sentiment    as sentiment_agent
import agents.risk         as risk_agent

log = get_logger("agent.orchestrator")

_KNOWN_TICKERS = re.compile(
    r'\b(AAPL|MSFT|GOOGL|GOOG|AMZN|NVDA|TSLA|META|BRK\.?[AB]|JPM|V|MA|'
    r'UNH|JNJ|XOM|PG|HD|CVX|MRK|ABBV|PFE|KO|PEP|LLY|AVGO|COST|WMT|'
    r'AMD|INTC|QCOM|MU|NFLX|DIS|PYPL|SQ|COIN|PLTR|SOFI|NIO|RIVN|'
    r'SPY|QQQ|IWM|GLD|SLV|BTC|ETH|UBER|LYFT|SNAP|SPOT|SHOP|ZM|CRM|'
    r'ORCL|IBM|CSCO|HPQ|DELL|TXN|NOW|ADBE|INTU|PANW|CRWD|NET|DDOG|'
    r'BAC|WFC|GS|MS|C|AXP|BLK|SCHW|USB|PNC|TFC|COF|AIG|MET|PRU|'
    r'AMGN|GILD|REGN|VRTX|BIIB|BMY|TMO|ABT|MDT|SYK|BSX|ELV|CI|HUM|'
    r'T|VZ|TMUS|CMCSA|CHTR|NWSA|FOX|PARA|WBD|'
    r'WMT|TGT|COST|AMZN|LOW|DG|DLTR|KR|ACI|SFM|'
    r'BA|LMT|RTX|NOC|GD|HII|TDG|SPCE|SPCX|'
    r'GE|HON|MMM|CAT|DE|CMI|ETN|EMR|PH|ITW|'
    r'F|GM|STLA|TM|HMC|RIVN|LCID)\b',
    re.IGNORECASE,
)

# Matches explicit uppercase tickers the user typed directly (e.g. "sell WMT" → WMT)
_EXPLICIT_UPPER = re.compile(r'\b([A-Z]{1,5})\b')
_COMMON_WORDS = frozenset({
    "A", "I", "AM", "AN", "AS", "AT", "BE", "BY", "DO", "GO", "IF", "IN",
    "IS", "IT", "ME", "MY", "NO", "OF", "OK", "ON", "OR", "SO", "TO", "UP",
    "US", "WE", "THE", "AND", "BUT", "FOR", "NOT", "YOU", "HIS", "HER",
    "CAN", "DID", "GET", "GOT", "HAS", "HAD", "LET", "MAY", "NEW", "NOW",
    "OLD", "OWN", "PUT", "SAY", "SEE", "TRY", "USE", "WAY", "WHO", "WHY",
    "BUY", "SELL", "HOLD", "GOOD", "TELL", "WILL", "WHAT", "WHEN", "WITH",
    "GIVE", "HELP", "JUST", "LIKE", "LOOK", "MAKE", "NEXT", "OVER", "SHOW",
    "TAKE", "THAN", "THAT", "THEM", "THEN", "THEY", "THIS", "WANT",
})


async def _extract_symbol(query: str) -> str:
    """Extract ticker from query: known-list regex → explicit uppercase word → LLM fallback."""
    match = _KNOWN_TICKERS.search(query)
    if match:
        symbol = match.group(0).upper()
        log.debug("Ticker extracted via known-list regex: %s", symbol)
        return symbol

    # Pick up any explicit uppercase word the user typed (e.g. "I will sell WMT, ok?")
    for m in _EXPLICIT_UPPER.finditer(query):
        candidate = m.group(1)
        if candidate not in _COMMON_WORDS and 2 <= len(candidate) <= 5:
            log.debug("Ticker extracted via uppercase heuristic: %s", candidate)
            return candidate

    log.debug("No regex match — using LLM to extract ticker")
    client, model = get_client_and_model("orchestrator")
    response = await client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": "Extract only the stock ticker symbol from the user query. "
             "Reply with just the ticker in uppercase (e.g. AAPL). If none found, reply UNKNOWN."},
            {"role": "user", "content": query},
        ],
        max_tokens=10,
    )
    if not response.choices:
        raise ValueError("Could not identify a stock ticker in your query. Please mention a specific symbol (e.g. NVDA, AAPL, TSLA).")
    # Take only the first word — guards against models returning a full sentence
    raw = (response.choices[0].message.content or "").strip().upper()
    ticker = raw.split()[0] if raw else ""
    log.debug("LLM extracted ticker: %s (raw=%s)", ticker, raw)
    # Validate: a ticker is 1–5 uppercase letters
    if not re.match(r'^[A-Z]{1,5}$', ticker) or ticker == "UNKNOWN":
        raise ValueError(
            f"Could not identify a stock ticker in your query. "
            f"Please mention a specific symbol (e.g. NVDA, AAPL, TSLA)."
        )
    return ticker


async def _compress_results(
    results: dict[str, str],
    compression: HeadroomManager,
    session_id: str
) -> dict[str, str]:
    """Compress agent outputs if compression is enabled."""
    compressed_results = {}
    for agent_name, output in results.items():
        try:
            # Compress text output directly
            compressed_output = await compression.compress_agent_output(
                agent_name=agent_name,
                output=output,
                session_id=session_id
            )
            compressed_results[agent_name] = compressed_output
        except Exception as e:
            log.warning(f"Failed to compress {agent_name}: {e}")
            compressed_results[agent_name] = output

    return compressed_results


async def _synthesise(query: str, symbol: str, results: dict[str, str]) -> str:
    """Feed all agent results to the model for a final recommendation."""
    log.info("Synthesising results for %s", symbol)
    client, model = get_client_and_model("orchestrator")

    agent_summary = "\n\n".join(
        f"=== {name.upper()} AGENT ===\n{result}"
        for name, result in results.items()
    )
    log.debug("Agent summary length: %d chars", len(agent_summary))

    response = await client.chat.completions.create(
        model=model,
        max_tokens=1500,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a senior equity analyst synthesising reports from five specialist agents. "
                    "Produce a clear, actionable final recommendation that includes:\n"
                    "1. Buy / Hold / Avoid verdict\n"
                    "2. Recommended buy price range (if applicable)\n"
                    "3. Stop-loss level\n"
                    "4. Price target\n"
                    "5. Key reasons (2-3 bullets — technical, fundamental, sentiment)\n"
                    "6. Key risks to watch\n\n"
                    "Be direct and specific. Avoid vague language."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"User question: {query}\n\n"
                    f"Ticker: {symbol}\n\n"
                    f"Specialist agent reports:\n\n{agent_summary}"
                ),
            },
        ],
    )
    if not response.choices:
        raise RuntimeError(f"OpenRouter returned no choices. Full response: {response}")
    log.debug("Synthesis complete | finish_reason=%s", response.choices[0].finish_reason)
    return response.choices[0].message.content or ""


async def run(query: str, verbose: bool = True, compression_enabled: bool = True) -> tuple[str, str, dict]:
    """Main entry point. Returns (symbol, recommendation, compression_metrics)."""
    session_id = str(uuid.uuid4())
    compression = HeadroomManager(enabled=compression_enabled)

    log.info("Query received: %s | session_id=%s | compression=%s", query, session_id, compression_enabled)
    symbol = await _extract_symbol(query)
    log.info("Ticker identified: %s | session_id=%s", symbol, session_id)

    if verbose:
        print(f"\n[Orchestrator] Ticker identified: {symbol}\n")

    timeout = float(os.getenv("AGENT_TIMEOUT", "60"))
    log.info("Spawning 5 agents in parallel for %s (timeout=%ss each) | session_id=%s", symbol, timeout, session_id)

    agent_names = ["market_data", "technical", "fundamental", "sentiment", "risk"]
    tracker = AgentStatusTracker(agent_names)

    async def _tracked(name: str, coro):
        tracker.mark_running(name)
        try:
            result = await asyncio.wait_for(coro, timeout=timeout)
            tracker.mark_done(name)
            return result
        except asyncio.TimeoutError:
            log.warning("Agent %s timed out after %ss | session_id=%s", name, timeout, session_id)
            tracker.mark_timeout(name, timeout)
            return f"[Agent timed out after {timeout}s — skipped]"
        except Exception as exc:
            log.error("Agent %s error: %s | session_id=%s", name, exc, session_id)
            tracker.mark_error(name, str(exc))
            return f"[Agent error: {exc}]"

    tracker.start()
    raw_results = await asyncio.gather(
        _tracked("market_data",  market_data_agent.run(query, symbol, session_id)),
        _tracked("technical",    technical_agent.run(query, symbol, session_id)),
        _tracked("fundamental",  fundamental_agent.run(query, symbol, session_id)),
        _tracked("sentiment",    sentiment_agent.run(query, symbol, session_id)),
        _tracked("risk",         risk_agent.run(query, symbol, session_id)),
    )
    tracker.stop()

    results: dict[str, str] = {
        name: result for name, result in zip(agent_names, raw_results)
    }

    # Always estimate tokens, compress if enabled
    if compression_enabled:
        results = await _compress_results(results, compression, session_id)
    else:
        # Still estimate tokens for metrics, even without compression
        for agent_name, output in results.items():
            original_tokens = len(output) // 4
            metric = {
                'timestamp': datetime.now().isoformat(),
                'session_id': session_id,
                'agent': agent_name,
                'original_tokens': original_tokens,
                'compressed_tokens': original_tokens,
                'savings_percent': 0
            }
            compression.metrics.append(metric)

    if verbose:
        print("\n[Orchestrator] Synthesising...\n")

    log.info("Synthesising results for %s | session_id=%s", symbol, session_id)
    recommendation = await _synthesise(query, symbol, results)
    log.info("Recommendation ready for %s | session_id=%s | compression_savings=%.1f%%",
             symbol, session_id, compression.get_metrics().get('total_savings_percent', 0))

    # Persist to memory (best-effort)
    try:
        async with MCPClient(MEMORY_SERVER) as mem:
            await mem.call_tool("save_analysis", {
                "symbol": symbol,
                "query": query,
                "result": recommendation,
            })
        log.info("Analysis saved to memory for %s | session_id=%s", symbol, session_id)
    except Exception as e:
        log.warning("Failed to save analysis to memory: %s", e)

    metrics = compression.get_metrics()
    return symbol, recommendation, metrics
