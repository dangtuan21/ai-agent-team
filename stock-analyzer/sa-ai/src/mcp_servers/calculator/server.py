"""MCP server: technical indicator calculations via pandas-ta."""
import json
import sys
import logging
import warnings
import pandas as pd
import yfinance as yf
from mcp.server.fastmcp import FastMCP

warnings.filterwarnings("ignore")

try:
    import pandas_ta as ta
    HAS_PANDAS_TA = True
except Exception:
    HAS_PANDAS_TA = False

mcp = FastMCP("calculator")

logging.basicConfig(stream=sys.stderr, level=logging.DEBUG,
                    format="%(asctime)s [%(levelname)s] mcp.calculator — %(message)s",
                    datefmt="%H:%M:%S")
log = logging.getLogger("mcp.calculator")
log.info("pandas_ta available: %s", HAS_PANDAS_TA)


def _ohlcv(symbol: str, period: str = "6mo") -> pd.DataFrame:
    return yf.Ticker(symbol).history(period=period)

def _closes(symbol: str, period: str = "6mo") -> pd.Series:
    return _ohlcv(symbol, period)["Close"]

def _yf_url(symbol: str) -> str:
    return f"https://finance.yahoo.com/quote/{symbol.upper()}"


def _rsi_manual(closes: pd.Series, period: int = 14) -> float:
    delta = closes.diff()
    gain = delta.clip(lower=0).rolling(period).mean()
    loss = (-delta.clip(upper=0)).rolling(period).mean()
    rs = gain / loss.replace(0, float("inf"))
    rsi = 100 - (100 / (1 + rs))
    return round(float(rsi.iloc[-1]), 2)


def _macd_manual(closes: pd.Series):
    ema12 = closes.ewm(span=12, adjust=False).mean()
    ema26 = closes.ewm(span=26, adjust=False).mean()
    macd_line = ema12 - ema26
    signal = macd_line.ewm(span=9, adjust=False).mean()
    hist = macd_line - signal
    return round(float(macd_line.iloc[-1]), 4), round(float(signal.iloc[-1]), 4), round(float(hist.iloc[-1]), 4)


@mcp.tool()
def calc_rsi(symbol: str, period: int = 14) -> str:
    """Calculate RSI. >70 = overbought, <30 = oversold."""
    log.debug("calc_rsi | symbol=%s period=%d", symbol, period)
    try:
        closes = _closes(symbol)
        if HAS_PANDAS_TA:
            rsi_s = ta.rsi(closes, length=period)
            value = round(float(rsi_s.dropna().iloc[-1]), 2)
        else:
            value = _rsi_manual(closes, period)
        signal = "overbought" if value > 70 else "oversold" if value < 30 else "neutral"
        result = json.dumps({"symbol": symbol.upper(), "rsi": value, "period": period, "signal": signal, "source": _yf_url(symbol)})
        log.debug("calc_rsi OK | symbol=%s rsi=%s signal=%s", symbol, value, signal)
        return result
    except Exception as e:
        log.error("calc_rsi error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def calc_macd(symbol: str) -> str:
    """Calculate MACD (12/26/9). Positive histogram = bullish momentum."""
    log.debug("calc_macd | symbol=%s", symbol)
    try:
        closes = _closes(symbol)
        if HAS_PANDAS_TA:
            macd_df = ta.macd(closes)
            row = macd_df.dropna().iloc[-1]
            macd_val = round(float(row.iloc[0]), 4)
            hist_val = round(float(row.iloc[1]), 4)
            sig_val  = round(float(row.iloc[2]), 4)
        else:
            macd_val, sig_val, hist_val = _macd_manual(closes)
        signal = "bullish" if hist_val > 0 else "bearish"
        result = json.dumps({
            "symbol": symbol.upper(),
            "macd": macd_val, "signal_line": sig_val,
            "histogram": hist_val, "momentum": signal,
            "source": _yf_url(symbol),
        })
        log.debug("calc_macd OK | symbol=%s histogram=%s momentum=%s", symbol, hist_val, signal)
        return result
    except Exception as e:
        log.error("calc_macd error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def calc_bollinger(symbol: str, period: int = 20) -> str:
    """Calculate Bollinger Bands. Price near lower band = potential buy zone."""
    log.debug("calc_bollinger | symbol=%s period=%d", symbol, period)
    try:
        closes = _closes(symbol)
        if HAS_PANDAS_TA:
            bb = ta.bbands(closes, length=period).dropna()
            row = bb.iloc[-1]
            upper  = round(float(row.filter(like="BBU").iloc[0]), 2)
            middle = round(float(row.filter(like="BBM").iloc[0]), 2)
            lower  = round(float(row.filter(like="BBL").iloc[0]), 2)
        else:
            sma    = closes.rolling(period).mean()
            std    = closes.rolling(period).std()
            upper  = round(float((sma + 2 * std).iloc[-1]), 2)
            middle = round(float(sma.iloc[-1]), 2)
            lower  = round(float((sma - 2 * std).iloc[-1]), 2)
        current = round(float(closes.iloc[-1]), 2)
        pct_b = round((current - lower) / (upper - lower) * 100, 1) if upper != lower else 50
        result = json.dumps({
            "symbol": symbol.upper(),
            "upper": upper, "middle": middle, "lower": lower,
            "current": current, "pct_b": pct_b,
            "note": "pct_b < 20 suggests near lower band (potential support)",
            "source": _yf_url(symbol),
        })
        log.debug("calc_bollinger OK | symbol=%s pct_b=%s", symbol, pct_b)
        return result
    except Exception as e:
        log.error("calc_bollinger error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def calc_atr(symbol: str, period: int = 14) -> str:
    """Calculate Average True Range — measures volatility / typical daily move."""
    log.debug("calc_atr | symbol=%s period=%d", symbol, period)
    try:
        df = _ohlcv(symbol)
        if HAS_PANDAS_TA:
            atr_s = ta.atr(df["High"], df["Low"], df["Close"], length=period)
            value = round(float(atr_s.dropna().iloc[-1]), 2)
        else:
            tr = pd.concat([
                df["High"] - df["Low"],
                (df["High"] - df["Close"].shift()).abs(),
                (df["Low"] - df["Close"].shift()).abs(),
            ], axis=1).max(axis=1)
            value = round(float(tr.rolling(period).mean().iloc[-1]), 2)
        current = round(float(df["Close"].iloc[-1]), 2)
        result = json.dumps({
            "symbol": symbol.upper(), "atr": value,
            "atr_pct": round(value / current * 100, 2), "period": period,
            "note": f"Expect ±${value} daily moves on average",
            "source": _yf_url(symbol),
        })
        log.debug("calc_atr OK | symbol=%s atr=%s", symbol, value)
        return result
    except Exception as e:
        log.error("calc_atr error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def calc_support_resistance(symbol: str) -> str:
    """Identify key support and resistance price levels from recent price history."""
    log.debug("calc_support_resistance | symbol=%s", symbol)
    try:
        closes = _closes(symbol, period="6mo")
        recent = closes.tail(60)
        support    = round(float(recent.quantile(0.15)), 2)
        resistance = round(float(recent.quantile(0.85)), 2)
        current    = round(float(closes.iloc[-1]), 2)
        ma50       = round(float(closes.tail(50).mean()), 2)
        ma200      = round(float(closes.tail(200).mean()), 2) if len(closes) >= 200 else None
        result = json.dumps({
            "symbol": symbol.upper(), "current": current,
            "support": support, "resistance": resistance,
            "ma50": ma50, "ma200": ma200, "above_ma50": current > ma50,
            "source": _yf_url(symbol),
        })
        log.debug("calc_support_resistance OK | symbol=%s support=%s resistance=%s", symbol, support, resistance)
        return result
    except Exception as e:
        log.error("calc_support_resistance error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def calc_moving_averages(symbol: str) -> str:
    """Calculate SMA 20/50/200 and EMA 12/26 to identify trend direction."""
    log.debug("calc_moving_averages | symbol=%s", symbol)
    try:
        closes = _closes(symbol, period="1y")
        current = round(float(closes.iloc[-1]), 2)
        result: dict = {"symbol": symbol.upper(), "current": current}
        for n in [20, 50, 200]:
            if len(closes) >= n:
                result[f"sma{n}"] = round(float(closes.tail(n).mean()), 2)
        for n in [12, 26]:
            result[f"ema{n}"] = round(float(closes.ewm(span=n, adjust=False).mean().iloc[-1]), 2)
        result["trend"] = (
            "strong uptrend" if current > result.get("sma50", 0) > result.get("sma200", 0)
            else "downtrend" if current < result.get("sma50", float("inf"))
            else "mixed"
        )
        result["source"] = _yf_url(symbol)
        log.debug("calc_moving_averages OK | symbol=%s trend=%s", symbol, result["trend"])
        return json.dumps(result)
    except Exception as e:
        log.error("calc_moving_averages error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


if __name__ == "__main__":
    log.info("calculator MCP server starting")
    mcp.run(transport="stdio")
