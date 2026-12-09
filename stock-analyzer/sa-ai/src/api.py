"""FastAPI HTTP server — wraps the orchestrator for web access."""
import json
from datetime import datetime
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(title="SA-AI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _fmt_volume(v):
    if not v:
        return None
    if v >= 1_000_000_000:
        return f"{v/1_000_000_000:.1f}B"
    if v >= 1_000_000:
        return f"{v/1_000_000:.1f}M"
    return str(v)

def _fmt_market_cap(mc):
    if not mc:
        return None
    if mc >= 1_000_000_000_000:
        return f"${mc/1_000_000_000_000:.1f}T"
    if mc >= 1_000_000_000:
        return f"${mc/1_000_000_000:.1f}B"
    return f"${mc/1_000_000:.0f}M"


async def _mcp_call(server: str, tool: str, args: dict) -> dict:
    """Call a single MCP tool, returning {} on any error."""
    from core.mcp_client import MCPClient
    import logging
    log = logging.getLogger("api.enrichments")
    try:
        async with MCPClient(server) as c:
            raw = await c.call_tool(tool, args)
        return json.loads(raw)
    except Exception as e:
        log.error("MCP call failed | server=%s tool=%s error=%s", server, tool, e)
        return {}


async def _fetch_enrichments(symbol: str) -> dict:
    """Fetch structured market data via MCP tools in parallel."""
    from agents.base import STOCK_DATA_SERVER, CALCULATOR_SERVER, NEWS_SERVER

    quote      = await _mcp_call(STOCK_DATA_SERVER, "get_quote",             {"symbol": symbol})
    financials = await _mcp_call(STOCK_DATA_SERVER, "get_financials",        {"symbol": symbol})
    rsi        = await _mcp_call(CALCULATOR_SERVER, "calc_rsi",              {"symbol": symbol})
    macd       = await _mcp_call(CALCULATOR_SERVER, "calc_macd",             {"symbol": symbol})
    mas        = await _mcp_call(CALCULATOR_SERVER, "calc_moving_averages",  {"symbol": symbol})
    news       = await _mcp_call(NEWS_SERVER,       "get_news",              {"symbol": symbol, "max_articles": 6})
    sentiment  = await _mcp_call(NEWS_SERVER,       "get_sentiment_score",   {"symbol": symbol})

    price = quote.get("current_price")
    prev  = quote.get("previous_close")
    change_pct = round((price - prev) / prev * 100, 2) if price and prev else None

    return {
        "price":      price,
        "change_pct": change_pct,
        "volume":     _fmt_volume(quote.get("volume")),
        "technicals": {
            "rsi":            rsi.get("rsi"),
            "rsi_signal":     rsi.get("signal"),
            "macd":           macd.get("macd"),
            "macd_signal":    macd.get("signal_line"),
            "macd_histogram": macd.get("histogram"),
            "macd_momentum":  macd.get("momentum"),
            "sma_20":         mas.get("sma20"),
            "sma_50":         mas.get("sma50"),
            "ema_12":         mas.get("ema12"),
            "ema_26":         mas.get("ema26"),
            "trend":          mas.get("trend"),
        },
        "fundamentals": {
            "pe":         financials.get("pe_ratio"),
            "forward_pe": financials.get("forward_pe"),
            "eps":        financials.get("eps"),
            "high_52w":   quote.get("52w_high"),
            "low_52w":    quote.get("52w_low"),
            "market_cap": _fmt_market_cap(quote.get("market_cap")),
        },
        "news":      news.get("articles", []),
        "sentiment": {
            "score":  sentiment.get("sentiment_score"),
            "signal": sentiment.get("signal"),
        },
    }


# ── Models ────────────────────────────────────────────────────────────────────

class AnalyzeRequest(BaseModel):
    query: str
    compression_enabled: bool = True

class CompressionMetrics(BaseModel):
    total_original_tokens: int = 0
    total_compressed_tokens: int = 0
    total_savings_percent: float = 0
    by_agent: dict = {}

class AnalyzeResponse(BaseModel):
    symbol:         str
    recommendation: str
    price:          float | None = None
    change_pct:     float | None = None
    volume:         str   | None = None
    technicals:     dict  | None = None
    fundamentals:   dict  | None = None
    news:           list  | None = None
    sentiment:      dict  | None = None
    compression:    CompressionMetrics | None = None


# ── Routes ────────────────────────────────────────────────────────────────────

@app.get("/api/price-history")
async def price_history(symbol: str, period: str = "3mo"):
    """Return OHLCV candle data for the given symbol."""
    try:
        from agents.base import STOCK_DATA_SERVER
        data = await _mcp_call(STOCK_DATA_SERVER, "get_history", {"symbol": symbol.upper(), "period": period})
        raw = data.get("data", data.get("candles", data.get("history", [])))
        # Map yfinance format to frontend Candle format
        candles = []
        for r in raw:
            candles.append({
                # yfinance dates serialise as "2026-09-08 00:00:00-04:00"; the chart needs "YYYY-MM-DD"
                "time": str(r.get("Date", r.get("time", "")))[:10] if r.get("Date") or r.get("time") else "",
                "open": r.get("Open", r.get("open", 0)),
                "high": r.get("High", r.get("high", 0)),
                "low": r.get("Low", r.get("low", 0)),
                "close": r.get("Close", r.get("close", 0)),
            })
        return candles
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    try:
        from agents.orchestrator import run as orchestrate
        symbol, recommendation, metrics = await orchestrate(
            req.query,
            verbose=False,
            compression_enabled=req.compression_enabled
        )
        enrichments = await _fetch_enrichments(symbol)

        compression_metrics = CompressionMetrics(**metrics) if metrics else None

        return AnalyzeResponse(
            symbol=symbol,
            recommendation=recommendation,
            compression=compression_metrics,
            **enrichments
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
