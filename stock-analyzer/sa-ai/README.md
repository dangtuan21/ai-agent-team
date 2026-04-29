# SA-AI — Stock Analyzer AI Backend

FastAPI backend that orchestrates 5 specialist AI agents in parallel to answer natural language stock questions and return structured recommendations.

**Example:** _"What price should I buy AAPL at?"_ → Buy zone, stop-loss, price target, key reasons.

---

## Architecture

```
User Query (POST /api/query)
     │
     ▼
Orchestrator
     │
     ├── Market Data Agent   → current price, history
     ├── Technical Agent     → RSI, MACD, support levels
     ├── Fundamental Agent   → P/E, earnings, fair value
     ├── Sentiment Agent     → news, analyst ratings
     └── Risk Agent          → volatility, entry zone, stop-loss
          │
          ▼
    Final Recommendation
```

All 5 agents run in parallel via `asyncio.gather` — total time ≈ slowest single agent (~5–7s vs ~25s sequential).

---

## API

| Endpoint | Method | Description |
|---|---|---|
| `/api/query` | POST | Run full analysis for a stock query |
| `/api/price-history` | GET | OHLCV candle data (`?symbol=AAPL&period=3mo`) |
| `/api/history` | GET | Past analyses from memory (`?symbol=AAPL`) |
| `/api/watchlist` | GET | Saved watchlist from memory |

---

## MCP Servers

| Server | Tools | Data Source |
|---|---|---|
| `stock-data` | `get_quote`, `get_history`, `get_financials` | Yahoo Finance / Alpha Vantage |
| `news-sentiment` | `get_news`, `get_sentiment_score`, `get_analyst_ratings` | NewsAPI / yfinance |
| `calculator` | `calc_rsi`, `calc_macd`, `calc_moving_averages`, `calc_atr` | pandas-ta |
| `memory` | `save_analysis`, `get_past_analyses`, `get_watchlist` | SQLite |

---

## Stack

- **Python 3.11**, **FastAPI**, **uvicorn**
- **OpenRouter** — OpenAI-compatible API routing to `gpt-4o-mini`, Llama, etc.
- **MCP** — Model Context Protocol for tool servers
- **asyncio** — parallel agent execution
- **pandas-ta** — technical indicators
- **yfinance** — Yahoo Finance data

---

## Project Structure

```
src/
├── api.py                    # FastAPI app + HTTP routes
├── agents/
│   ├── orchestrator.py       # extracts ticker, delegates, synthesizes
│   ├── market_data.py
│   ├── technical.py
│   ├── fundamental.py
│   ├── sentiment.py
│   └── risk.py
├── core/
│   ├── model_router.py       # OpenRouter client
│   ├── agent_runner.py       # tool-use loop
│   ├── mcp_client.py         # MCP protocol client
│   ├── status_tracker.py     # live agent status
│   └── logger.py             # shared logging (stderr + optional file)
└── mcp_servers/
    ├── stock_data/
    ├── calculator/
    ├── news_sentiment/
    └── memory/
```

---

## Local Setup

```bash
cd stock-analyzer/sa-ai
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in OPENROUTER_API_KEY
./start_web.sh
# → http://localhost:5040
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENROUTER_API_KEY` | ✅ | Get one at openrouter.ai/keys |
| `OPENAI_MODEL` | — | Default: `openai/gpt-4o-mini` |
| `AGENT_TIMEOUT` | — | Per-agent timeout in seconds (default: 60) |
| `LOG_LEVEL` | — | `DEBUG` \| `INFO` \| `WARNING` (default: INFO) |
| `LOG_FILE` | — | Path to write structured logs (used by APM) |
| `NEWS_API_KEY` | — | Optional — falls back to yfinance |
| `ALPHA_VANTAGE_API_KEY` | — | Optional — falls back to yfinance |

---

## Docker

```bash
# Build
docker build -t sa-ai .

# Run
docker run -p 5040:5040 --env-file .env sa-ai
```

In production, `LOG_FILE=/app/logs/sa-ai.log` is set via `docker-compose.yml` and the logs volume is shared with `apm-backend`.

---

## Running the Full Stack Locally

| Service | Command | Port |
|---|---|---|
| sa-ai | `./start_web.sh` | 5040 |
| sa-frontend | `npm run dev` (in `sa-frontend/`) | 6040 |
| apm-backend | `npm run dev` (in `apm-backend/`) | 3040 |
| apm-frontend | `npm run dev` (in `apm-frontend/`) | 2040 |
