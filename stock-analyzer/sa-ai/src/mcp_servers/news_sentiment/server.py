"""MCP server: financial news and sentiment via yfinance + optional NewsAPI."""
import json
import sys
import logging
import os
import requests
from datetime import datetime, timezone
import yfinance as yf
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("news-sentiment")

logging.basicConfig(stream=sys.stderr, level=logging.DEBUG,
                    format="%(asctime)s [%(levelname)s] mcp.news_sentiment — %(message)s",
                    datefmt="%H:%M:%S")
log = logging.getLogger("mcp.news_sentiment")

NEWS_API_KEY = os.getenv("NEWS_API_KEY", "")
log.info("NewsAPI key present: %s", bool(NEWS_API_KEY))

def _yf_url(symbol: str) -> str:
    return f"https://finance.yahoo.com/quote/{symbol.upper()}"

_POSITIVE = {"beat", "surge", "strong", "growth", "profit", "upgrade", "buy",
             "bullish", "record", "gains", "outperform", "raise", "exceed", "rally"}
_NEGATIVE = {"miss", "drop", "weak", "loss", "downgrade", "sell", "bearish",
             "cut", "decline", "concern", "disappoints", "warns", "risk", "below"}


def _score(text: str) -> float:
    words = set(text.lower().split())
    score = len(words & _POSITIVE) - len(words & _NEGATIVE)
    return max(-1.0, min(1.0, score / 4))


def _yf_articles(symbol: str, limit: int) -> list[dict]:
    """Recent Yahoo Finance headlines as {title, source, published, url, summary}.

    yfinance >= 0.2.48 nests each article under "content" ({"id", "content": {...}});
    older versions returned flat dicts. Both shapes are handled.
    """
    articles = []
    for n in yf.Ticker(symbol).news or []:
        c = n.get("content") or n
        title = (c.get("title") or "").strip()
        if not title:
            continue
        provider = c.get("provider")
        source = (provider.get("displayName") if isinstance(provider, dict) else None) or n.get("publisher") or ""
        url = ((c.get("canonicalUrl") or {}).get("url")
               or (c.get("clickThroughUrl") or {}).get("url")
               or n.get("link") or "")
        published = c.get("pubDate") or c.get("displayTime") or ""
        if not published and n.get("providerPublishTime"):
            published = datetime.fromtimestamp(n["providerPublishTime"], tz=timezone.utc).isoformat()
        articles.append({
            "title": title, "source": source, "published": str(published), "url": url,
            "summary": c.get("summary") or c.get("description") or "",
        })
        if len(articles) >= limit:
            break
    return articles


@mcp.tool()
def get_news(symbol: str, max_articles: int = 10) -> str:
    """Fetch recent news headlines for a stock ticker."""
    log.debug("get_news | symbol=%s max_articles=%d", symbol, max_articles)
    articles = []

    if NEWS_API_KEY:
        try:
            resp = requests.get(
                "https://newsapi.org/v2/everything",
                params={"q": symbol, "sortBy": "publishedAt", "language": "en",
                        "pageSize": max_articles, "apiKey": NEWS_API_KEY},
                timeout=10,
            )
            if resp.status_code == 200:
                articles = [
                    {"title": a["title"], "source": a["source"]["name"],
                     "published": a["publishedAt"], "url": a["url"]}
                    for a in resp.json().get("articles", [])
                    if a.get("title", "").isascii()
                ]
                log.debug("get_news NewsAPI OK | symbol=%s count=%d", symbol, len(articles))
            else:
                log.warning("get_news NewsAPI status=%d | falling back to yfinance", resp.status_code)
        except Exception as e:
            log.warning("get_news NewsAPI error=%s | falling back to yfinance", e)

    if not articles:
        articles = [
            {k: a[k] for k in ("title", "source", "published", "url")}
            for a in _yf_articles(symbol, max_articles)
        ]
        log.debug("get_news yfinance fallback | symbol=%s count=%d", symbol, len(articles))

    return json.dumps({
        "symbol": symbol.upper(),
        "count": len(articles),
        "articles": articles,
        "source": "https://newsapi.org" if NEWS_API_KEY else _yf_url(symbol),
    })


@mcp.tool()
def get_sentiment_score(symbol: str) -> str:
    """Calculate aggregate sentiment score from recent headlines (-1 to +1)."""
    log.debug("get_sentiment_score | symbol=%s", symbol)
    try:
        raw = _yf_articles(symbol, 20)
        if not raw:
            log.warning("get_sentiment_score | no news found for %s", symbol)
            return json.dumps({"symbol": symbol.upper(), "sentiment": 0.0,
                               "signal": "neutral", "articles_analyzed": 0})
        scores = [_score(a["title"] + " " + a["summary"]) for a in raw]
        avg = round(sum(scores) / len(scores), 3)
        signal = "bullish" if avg > 0.1 else "bearish" if avg < -0.1 else "neutral"
        log.debug("get_sentiment_score OK | symbol=%s score=%s signal=%s articles=%d",
                  symbol, avg, signal, len(scores))
        return json.dumps({
            "symbol": symbol.upper(), "sentiment_score": avg, "signal": signal,
            "articles_analyzed": len(scores),
            "interpretation": f"{signal.capitalize()} sentiment based on recent headlines",
            "source": _yf_url(symbol),
        })
    except Exception as e:
        log.error("get_sentiment_score error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_analyst_ratings(symbol: str) -> str:
    """Get Wall Street analyst ratings, price targets, and consensus recommendation."""
    log.debug("get_analyst_ratings | symbol=%s", symbol)
    try:
        info = yf.Ticker(symbol).info
        rec = info.get("recommendationKey", "N/A")
        mean = info.get("recommendationMean")
        grade = (
            "Strong Buy" if mean and mean <= 1.5
            else "Buy" if mean and mean <= 2.5
            else "Hold" if mean and mean <= 3.5
            else "Sell" if mean
            else rec.title()
        )
        result = json.dumps({
            "symbol": symbol.upper(), "consensus": grade,
            "recommendation_key": rec, "mean_score": mean,
            "analyst_count": info.get("numberOfAnalystOpinions"),
            "target_high": info.get("targetHighPrice"),
            "target_low": info.get("targetLowPrice"),
            "target_mean": info.get("targetMeanPrice"),
            "target_median": info.get("targetMedianPrice"),
            "current_price": info.get("currentPrice"),
            "source": f"{_yf_url(symbol)}/analysis",
        })
        log.debug("get_analyst_ratings OK | symbol=%s consensus=%s target_mean=%s",
                  symbol, grade, info.get("targetMeanPrice"))
        return result
    except Exception as e:
        log.error("get_analyst_ratings error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


if __name__ == "__main__":
    log.info("news-sentiment MCP server starting")
    mcp.run(transport="stdio")
