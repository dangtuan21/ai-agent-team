"""MCP server: real-time and historical stock data via yfinance."""
import json
import sys
import logging
import yfinance as yf
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("stock-data")

logging.basicConfig(stream=sys.stderr, level=logging.DEBUG,
                    format="%(asctime)s [%(levelname)s] mcp.stock_data — %(message)s",
                    datefmt="%H:%M:%S")
log = logging.getLogger("mcp.stock_data")


def _info(symbol: str) -> dict:
    return yf.Ticker(symbol).info

def _yf_url(symbol: str) -> str:
    return f"https://finance.yahoo.com/quote/{symbol.upper()}"


@mcp.tool()
def get_quote(symbol: str) -> str:
    """Get current stock quote — price, volume, 52-week range."""
    log.debug("get_quote | symbol=%s", symbol)
    try:
        info = _info(symbol)
        result = json.dumps({
            "symbol": symbol.upper(),
            "current_price": info.get("currentPrice") or info.get("regularMarketPrice"),
            "previous_close": info.get("previousClose"),
            "day_high": info.get("dayHigh"),
            "day_low": info.get("dayLow"),
            "52w_high": info.get("fiftyTwoWeekHigh"),
            "52w_low": info.get("fiftyTwoWeekLow"),
            "volume": info.get("volume"),
            "avg_volume": info.get("averageVolume"),
            "market_cap": info.get("marketCap"),
            "currency": info.get("currency", "USD"),
            "source": _yf_url(symbol),
        })
        log.debug("get_quote OK | symbol=%s", symbol)
        return result
    except Exception as e:
        log.error("get_quote error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_history(symbol: str, period: str = "3mo") -> str:
    """Get historical OHLCV data. period: 1mo | 3mo | 6mo | 1y | 2y"""
    log.debug("get_history | symbol=%s period=%s", symbol, period)
    try:
        hist = yf.Ticker(symbol).history(period=period)
        rows = hist[["Open", "High", "Low", "Close", "Volume"]].tail(60)
        result = json.dumps({
            "symbol": symbol.upper(),
            "period": period,
            "data": rows.reset_index().to_dict(orient="records"),
            "source": _yf_url(symbol),
        }, default=str)
        log.debug("get_history OK | symbol=%s rows=%d", symbol, len(rows))
        return result
    except Exception as e:
        log.error("get_history error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_financials(symbol: str) -> str:
    """Get fundamental financial metrics — P/E, EPS, growth rates, margins."""
    log.debug("get_financials | symbol=%s", symbol)
    try:
        info = _info(symbol)
        result = json.dumps({
            "symbol": symbol.upper(),
            "pe_ratio": info.get("trailingPE"),
            "forward_pe": info.get("forwardPE"),
            "peg_ratio": info.get("pegRatio"),
            "eps": info.get("trailingEps"),
            "eps_forward": info.get("forwardEps"),
            "revenue_growth": info.get("revenueGrowth"),
            "earnings_growth": info.get("earningsGrowth"),
            "profit_margins": info.get("profitMargins"),
            "gross_margins": info.get("grossMargins"),
            "debt_to_equity": info.get("debtToEquity"),
            "return_on_equity": info.get("returnOnEquity"),
            "return_on_assets": info.get("returnOnAssets"),
            "book_value": info.get("bookValue"),
            "price_to_book": info.get("priceToBook"),
            "enterprise_value": info.get("enterpriseValue"),
            "ev_to_ebitda": info.get("enterpriseToEbitda"),
            "source": f"{_yf_url(symbol)}/financials",
        })
        log.debug("get_financials OK | symbol=%s", symbol)
        return result
    except Exception as e:
        log.error("get_financials error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def search_symbol(query: str) -> str:
    """Look up a ticker symbol by company name."""
    log.debug("search_symbol | query=%s", query)
    try:
        ticker = yf.Ticker(query)
        info = ticker.info
        sym = info.get("symbol", query)
        result = json.dumps({
            "symbol": sym,
            "name": info.get("longName") or info.get("shortName"),
            "sector": info.get("sector"),
            "industry": info.get("industry"),
            "exchange": info.get("exchange"),
            "source": _yf_url(sym),
        })
        log.debug("search_symbol OK | query=%s symbol=%s", query, info.get("symbol"))
        return result
    except Exception as e:
        log.error("search_symbol error | query=%s error=%s", query, e)
        return json.dumps({"error": str(e)})


if __name__ == "__main__":
    log.info("stock-data MCP server starting")
    mcp.run(transport="stdio")
