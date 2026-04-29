# Agentic AI Stock Analysis System

An AI-native multi-agent system that answers natural language stock questions using a team of specialized AI agents, MCP tool servers, and OpenAI / OpenRouter models.

**Example query:** _"What price should I buy AAPL at?"_

---

## Overview

Instead of a single AI model trying to do everything, this system assigns a team of specialized agents to work in parallel — each owning a distinct analytical domain — then synthesizes their findings into a final recommendation.

```
User Question
     │
     ▼
Orchestrator
     │
     ├── Market Data Agent   →  current price, history
     ├── Technical Agent     →  RSI, MACD, support levels
     ├── Fundamental Agent   →  P/E, earnings, fair value
     ├── Sentiment Agent     →  news, analyst ratings
     └── Risk Agent          →  volatility, entry zone, stop-loss
                │
                ▼
        Final Recommendation
```

---

## Agent Team

All agents use the model set in `OPENAI_MODEL` in your `.env` (default: `openai/gpt-4o-mini`).

| Agent | Default Model | Responsibility |
|---|---|---|
| Orchestrator | `openai/gpt-4o-mini` | Extracts ticker, delegates, synthesizes final answer |
| Market Data | `openai/gpt-4o-mini` | Fetches price, volume, historical OHLCV |
| Technical Analysis | `openai/gpt-4o-mini` | RSI, MACD, Bollinger Bands, support/resistance |
| Fundamental Analysis | `openai/gpt-4o-mini` | P/E ratio, EPS growth, fair value estimate |
| Sentiment | `openai/gpt-4o-mini` | News sentiment, analyst ratings |
| Risk | `openai/gpt-4o-mini` | ATR, volatility, buy zone, stop-loss |

Change the model for all agents at once by setting `OPENAI_MODEL` in `.env`.

---

## MCP Servers

| Server | Tools | Data Source |
|---|---|---|
| `stock-data` | `get_quote`, `get_history`, `get_financials` | Yahoo Finance / Alpha Vantage |
| `news-sentiment` | `get_news`, `get_sentiment_score`, `get_analyst_ratings` | NewsAPI / Benzinga |
| `calculator` | `calc_rsi`, `calc_macd`, `calc_bollinger`, `calc_atr` | pandas-ta |
| `memory` | `save_watchlist`, `get_preferences`, `save_analysis` | SQLite |

---

## Tech Stack

- **Python 3.11+**
- **OpenAI SDK** — for `gpt-4o` and `gpt-4o-mini`
- **OpenRouter** — OpenAI-compatible API for Llama, Gemini, and other open models
- **MCP (Model Context Protocol)** — standardized tool servers for agents
- **asyncio** — parallel agent execution
- **pandas-ta** — technical indicator calculations
- **yfinance** — Yahoo Finance data

---

## Project Structure

```
AgenticAI-Demo/
├── src/
│   ├── agents/
│   │   ├── orchestrator.py   # coordinates all agents, synthesizes
│   │   ├── market_data.py
│   │   ├── technical.py
│   │   ├── fundamental.py
│   │   ├── sentiment.py
│   │   └── risk.py
│   ├── core/
│   │   ├── model_router.py   # OpenRouter client + model config
│   │   ├── agent_runner.py   # tool-use loop
│   │   ├── mcp_client.py     # MCP protocol client
│   │   ├── status_tracker.py # live agent status table
│   │   └── logger.py         # shared logging setup
│   ├── mcp_servers/
│   │   ├── stock_data/       # Yahoo Finance
│   │   ├── calculator/       # pandas-ta indicators
│   │   ├── news_sentiment/   # NewsAPI + yfinance news
│   │   └── memory/           # SQLite persistence
│   └── main.py               # CLI entry point
├── .env.example
├── .gitignore
├── requirements.txt
├── start.sh                  # run with correct PYTHONPATH
└── README.md
```

---

## Setup

**1. Clone and install dependencies**
```bash
git clone <repo>
cd AgenticAI-Demo
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

**2. Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env`:
```
OPENROUTER_API_KEY=sk-or-...        # required — get one at openrouter.ai/keys
OPENAI_MODEL=openai/gpt-4o-mini     # model for all agents (any OpenRouter model string)
LOG_LEVEL=INFO                      # DEBUG | INFO | WARNING
NEWS_API_KEY=                       # optional, falls back to yfinance
```

**3. Run**
```bash
python main.py
```

---

## Usage

```
$ python main.py

Stock Analysis Agent > What price should I buy AAPL at?

[Orchestrator] Delegating to 5 agents...
[Market Data ] AAPL current: $213.42 | 52w range: $165–$237
[Technical   ] Support: $205–$210 | RSI: 42 (neutral) | MACD: bullish crossover forming
[Fundamental ] P/E: 28.4 | EPS growth: 9% YoY | Fair value: $195–$220
[Sentiment   ] News sentiment: +0.65 (bullish) | 18/25 analysts: Buy | Avg target: $240
[Risk        ] ATR: $4.20 | Beta: 1.2 | Buy zone: $205–$212 | Stop: $198

Recommendation:
  AAPL looks attractive in the $205–$212 range.
  Technical support confirmed at $205. Fundamentals are sound
  with bullish analyst consensus. Set a stop-loss at $198
  and a price target of $235–$240.
```

---

## Why This Is Called "Agentic"

A traditional (non-agentic) AI system answers in one shot:

```
user → LLM → answer
```

This system is agentic because each specialist agent runs an autonomous
**think → act → think → act → answer** loop. The LLM decides how many steps
to take and which tools to call — the code never hard-codes that:

```
user → LLM → tool → LLM → tool → LLM → answer
        ↑_______ agent controls this loop _______↑
```

The loop lives in `core/agent_runner.py`:

```python
for iteration in range(max_iterations):      # agent decides how many steps
    response = await client.chat.completions.create(...)

    if not msg.tool_calls:
        return msg.content                   # agent decides when it's done

    for tc in msg.tool_calls:
        result = await tool_handler(tc.function.name, args)   # agent picks the tool
```

Three properties that make it agentic:

| Property | Where in code |
|---|---|
| **Autonomy** — decides which tools to call | LLM picks `tool_calls` each iteration |
| **Multi-step reasoning** — can take N steps | `for iteration in range(max_iterations)` |
| **Self-termination** — decides when done | `if not msg.tool_calls: return` |

In practice, agents typically run 1–3 iterations:

```
Iteration 1:  LLM thinks "I need RSI data"   → calls calc_rsi
Iteration 2:  LLM thinks "I need MACD too"   → calls calc_macd
Iteration 3:  LLM thinks "I have enough now" → returns final answer
```

Token usage and iteration count per agent are tracked by the APM backend.

---

## How the Orchestrator Coordinates Agents

Each specialist agent independently fetches data and runs its own LLM analysis — this takes
time. The orchestrator uses `asyncio.gather` to launch all 5 agents **simultaneously** and
**waits until every one finishes** before synthesising.

```
orchestrator.run()
│
│  asyncio.gather() — launches all 5 at the same time, blocks until all done
│
├──► market_data_agent.run()  ──► MCP: get_quote, get_history ──► LLM ──► result
├──► technical_agent.run()    ──► MCP: calc_rsi, macd, boll   ──► LLM ──► result
├──► fundamental_agent.run()  ──► MCP: get_financials         ──► LLM ──► result
├──► sentiment_agent.run()    ──► MCP: get_news, ratings      ──► LLM ──► result
└──► risk_agent.run()         ──► MCP: calc_atr, support      ──► LLM ──► result
         │
         │  all 5 results collected (order guaranteed)
         ▼
_synthesise() ──► feeds all results to model ──► final recommendation
```

**Execution time comparison:**

```
Sequential (one by one): ~5 agents × 5s each = ~25s
Parallel (asyncio.gather): limited by slowest agent = ~5–7s
```

**Fault tolerance** — `return_exceptions=True` means if one agent fails,
the other 4 results are still used. The failed agent's result is replaced
with an error note and synthesis continues.

```python
raw_results = await asyncio.gather(*tasks.values(), return_exceptions=True)

for name, result in zip(tasks.keys(), raw_results):
    if isinstance(result, Exception):
        results[name] = f"[Agent error: {result}]"  # graceful degradation
    else:
        results[name] = result
```

---

## How OpenRouter is Integrated

A single OpenRouter client handles all agents. OpenRouter supports `gpt-4o`, `gpt-4o-mini`,
and open-source models like Llama — so no separate OpenAI key is needed.

```python
client = AsyncOpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.getenv("OPENROUTER_API_KEY"),
)
```

Models are referenced with their OpenRouter provider prefix:

| Agent | Model string |
|---|---|
| Orchestrator | `openai/gpt-4o` |
| Specialist agents | `openai/gpt-4o-mini` |
| Sentiment agent | `meta-llama/llama-3.3-70b-instruct` |

---

## Architecture Diagrams

### 1. System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                              │
│                      CLI / Web Interface                            │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       ORCHESTRATOR AGENT                            │
│                 (routes queries, delegates, synthesizes)            │
└──────┬──────────┬──────────┬──────────┬──────────┬─────────────────┘
       │          │          │          │          │
       ▼          ▼          ▼          ▼          ▼
  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
  │Market  │ │Techni- │ │Funda-  │ │Senti-  │ │ Risk   │
  │Data    │ │cal     │ │mental  │ │ment    │ │ Agent  │
  │Agent   │ │Agent   │ │Agent   │ │Agent   │ │        │
  └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘ └───┬────┘
      │          │          │          │          │
      ▼          ▼          ▼          ▼          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          MCP SERVERS                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────┐  ┌────────────────┐  │
│  │ stock-data   │  │news-sentiment│  │ calc │  │    memory      │  │
│  │ Yahoo Finance│  │  NewsAPI     │  │TA-Lib│  │ SQLite / JSON  │  │
│  └──────────────┘  └──────────────┘  └──────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
      │                                           │
      ▼                                           ▼
                       ┌──────────────────────┐
                       │   OpenRouter API     │
                       │  openrouter.ai/api   │
                       └──────────────────────┘
```

---

### 2. Query Processing Flow

```
User: "What price should I buy AAPL at?"
  │
  ▼
┌─────────────────────────────────────┐
│            Orchestrator             │
│  1. Parse intent                    │
│  2. Identify ticker: AAPL           │
│  3. Plan delegation                 │
└──────┬──────────────────────────────┘
       │
       │  spawn 5 agents in parallel (asyncio.gather)
       │
   ┌───┴──────────────────────────────────────────────────┐
   │                                                      │
   ▼            ▼             ▼            ▼              ▼
Market       Technical    Fundamental  Sentiment        Risk
Data         Analysis     Analysis     Analysis         Agent
  │              │              │           │              │
  │ MCP call     │ MCP call     │ MCP call  │ MCP call     │ MCP call
  │ get_quote    │ calc_rsi     │ get_fins  │ get_news     │ calc_atr
  │ get_history  │ calc_macd    │           │ get_ratings  │
  │              │ calc_boll    │           │              │
  ▼              ▼              ▼           ▼              ▼
"Current:      "Support:     "P/E=28      "18/25        "Buy zone:
 $213           $205-$210     Fair val:    analysts       $205-$212
 52w: $165      RSI=42        $195-$220"   Buy            Stop: $198
 -$237"         (neutral)"                Target: $240"  ATR=$4.2"
  │              │              │           │              │
  └──────────────┴──────────────┴───────────┴──────────────┘
                                │
                                ▼
                  ┌─────────────────────────┐
                  │       Orchestrator      │
                  │  Synthesize all results │
                  └────────────┬────────────┘
                               │
                               ▼
        "AAPL looks attractive between $205–$212.
         Technical support confirmed at $205.
         Fundamentals fair, sentiment bullish.
         Set stop-loss at $198, target $235–$240."
```

---

### 3. Agent Internal Tool-Use Loop

```
  Agent receives task
         │
         ▼
  ┌─────────────┐
  │ LLM Thinks  │◄────────────────────────┐
  │ (reasoning) │                         │
  └──────┬──────┘                         │
         │                                │
         ▼                                │
   Need tool?                             │
    /       \                             │
  Yes        No                           │
   │          │                           │
   ▼          ▼                           │
Select    Enough                          │
MCP tool  context?                        │
   │       /   \                          │
   │     No    Yes                        │
   │      │     │                         │
   ▼      │     ▼                         │
Call MCP  └►  Format structured           │
Server        response                    │
   │               │                      │
   ▼               ▼                      │
Receive       Return to                   │
result ───────► Orchestrator              │
   │                                      │
   └──────────────────────────────────────┘
        (loop back with new context)
```

---

### 4. Multi-Model Routing

```
                    Incoming Query
                          │
                          ▼
              ┌───────────────────────┐
              │     Model Router      │
              │  (reads OPENAI_MODEL) │
              └──────────┬────────────┘
                         │
                         ▼
              ┌───────────────────────┐
              │   OpenRouter API      │
              │  openrouter.ai/api/v1 │
              │  OpenAI-compatible    │
              └───────────────────────┘
```

---

### 5. MCP Server Architecture

```
┌─────────────────────────────────────┐
│             AI Agents               │
│  Orchestrator  Market  Technical    │
│  Fundamental   Sentiment   Risk     │
└──────┬──────────────┬───────────────┘
       │              │
       ▼              ▼
┌─────────────────────────────────────────────────────────┐
│                   MCP Servers                           │
│  ┌─────────────────┐   ┌──────────────────────────┐    │
│  │ stock-data-mcp  │   │   news-sentiment-mcp      │    │
│  │ get_quote       │   │   get_news                │    │
│  │ get_history     │   │   get_sentiment_score     │    │
│  │ get_financials  │   │   get_analyst_ratings     │    │
│  └────────┬────────┘   └───────────┬──────────────┘    │
│           │                        │                    │
│  ┌────────┴────────┐   ┌───────────┴──────────────┐    │
│  │ calculator-mcp  │   │       memory-mcp          │    │
│  │ calc_rsi        │   │   save_watchlist          │    │
│  │ calc_macd       │   │   get_preferences         │    │
│  │ calc_bollinger  │   │   save_analysis           │    │
│  │ calc_atr        │   │   get_history             │    │
│  └────────┬────────┘   └───────────┬──────────────┘    │
└───────────┼────────────────────────┼───────────────────┘
            │                        │
            ▼                        ▼
  Yahoo Finance /           NewsAPI / Benzinga
  Alpha Vantage             SQLite store
  pandas-ta
```
