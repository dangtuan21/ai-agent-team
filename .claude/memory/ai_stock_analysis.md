---
name: AI Stock Analysis Pipeline
description: 5-agent parallel analysis pipeline for stock recommendations
type: project
---

The SA-AI service uses a multi-agent architecture with 5 specialized agents running in parallel via `asyncio.gather`:

1. **Market Data Agent** - Current price, volume, price history from Yahoo Finance/Alpha Vantage
2. **Technical Agent** - Technical indicators (RSI, MACD, moving averages, support/resistance) using pandas-ta
3. **Fundamental Agent** - Fundamental metrics (P/E ratio, EPS, market cap, 52-week range)
4. **Sentiment Agent** - News sentiment, analyst ratings from NewsAPI/yfinance
5. **Risk Agent** - Volatility analysis, entry zones, stop-loss levels

**Orchestrator** extracts the stock ticker from user queries, delegates to all 5 agents in parallel, and synthesizes their outputs into a final recommendation.

**Performance:** Parallel execution reduces total time to ~5–7 seconds vs ~25 seconds sequential.

**MCP Servers:** The AI service uses MCP (Model Context Protocol) servers for tool access:
- `stock-data` server: `get_quote`, `get_history`, `get_financials`
- `news-sentiment` server: `get_news`, `get_sentiment_score`, `get_analyst_ratings`
- `calculator` server: `calc_rsi`, `calc_macd`, `calc_moving_averages`, `calc_atr`
- `memory` server: `save_analysis`, `get_past_analyses`, `get_watchlist`

**Why:** Parallel specialization provides comprehensive analysis faster than a single general-purpose agent. MCP servers separate tool implementation from agent logic.

**How to apply:** When modifying AI analysis, maintain the parallel agent pattern. Add new agents only for distinct analysis dimensions. Keep agent responsibilities focused and orthogonal.