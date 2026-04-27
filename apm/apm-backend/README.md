# APM Backend

Node.js + TypeScript backend that receives telemetry events from **sa-ai**, stores them in SQLite, and streams them to the frontend via Server-Sent Events (SSE).

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        sa-ai (Python)                       │
│                                                             │
│  orchestrator.py ──► emit("query_start")                    │
│         │                                                   │
│         ├── market_data  ──► emit("agent_update": running)  │
│         ├── technical    ──► emit("agent_update": running)  │
│         ├── fundamental  ──► emit("agent_update": running)  │
│         ├── sentiment    ──► emit("agent_update": running)  │
│         └── risk         ──► emit("agent_update": running)  │
│                │                                            │
│         agent_runner.py ──► emit("llm_call")  (per iter)   │
│         mcp_client.py   ──► emit("tool_call") (per tool)   │
│                │                                            │
│         (agents finish) ──► emit("agent_update": done)     │
│                                                             │
│  orchestrator.py ──► emit("query_end")                      │
└──────────────────────────┬──────────────────────────────────┘
                           │ POST /api/events
                           │ (fire-and-forget, never blocks sa-ai)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                   apm-backend (Node.js)                     │
│                                                             │
│  POST /api/events                                           │
│       │                                                     │
│       ├── ingest.ts                                         │
│       │     ├── ensureQuery()   ── INSERT OR IGNORE         │
│       │     ├── handleQueryStart/End                        │
│       │     ├── handleAgentUpdate  (upsert agent_runs)      │
│       │     ├── handleToolCall     (insert tool_calls)      │
│       │     └── handleLLMCall      (insert llm_calls)       │
│       │           │                                         │
│       │           ▼                                         │
│       │     ┌──────────────────────────────────┐            │
│       │     │         SQLite (apm.db)           │            │
│       │     │  queries                         │            │
│       │     │    └── agent_runs                │            │
│       │     │          ├── tool_calls           │            │
│       │     │          └── llm_calls            │            │
│       │     └──────────────────────────────────┘            │
│       │                                                     │
│       └── sse.ts ──► broadcast() to all open SSE clients    │
│                                                             │
│  GET /api/queries     ──► paginated query list + detail     │
│  GET /api/stats/*     ──► overview / agents / tools         │
│  GET /api/stream      ──► SSE (keep-alive, 30s heartbeat)   │
└──────────────────────────┬──────────────────────────────────┘
                           │ GET /api/stream  (SSE)
                           │ GET /api/queries (REST)
                           │ GET /api/stats/* (REST)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  apm-frontend (React)                       │
│                                                             │
│  useEventSource  ──► receives live events, updates cache    │
│  TanStack Query  ──► fetches REST endpoints on demand       │
│                                                             │
│  Dashboard   QueryHistory   QueryDetail   AgentStats        │
└─────────────────────────────────────────────────────────────┘
```

### Event flow for a single query

```
sa-ai                    apm-backend              apm-frontend
  │                           │                        │
  │── query_start ──────────► │── write queries ──────►│ live feed updates
  │                           │── broadcast ──────────►│
  │                           │                        │
  │── agent_update(running) ► │── insert agent_runs ──►│ agent turns yellow
  │── agent_update(running) ► │── insert agent_runs ──►│
  │   (x5 in parallel)        │                        │
  │                           │                        │
  │── tool_call ────────────► │── insert tool_calls ──►│
  │── llm_call  ────────────► │── insert llm_calls ───►│
  │   (many, interleaved)     │                        │
  │                           │                        │
  │── agent_update(done) ───► │── update agent_runs ──►│ agent turns green
  │── agent_update(done) ───► │── update agent_runs ──►│
  │   (x5 as they finish)     │                        │
  │                           │                        │
  │── query_end ────────────► │── update queries ─────►│ query marked done
  │                           │── broadcast ──────────►│
```

---

## Stack

| Concern | Library |
|---|---|
| HTTP server | Express |
| Database | SQLite via `better-sqlite3` |
| Real-time push | SSE (native HTTP, no extra lib) |
| Language | TypeScript + `tsx` |

---

## Setup

```bash
cd apm-backend
npm install
cp .env.example .env
npm run dev
```

Server starts on `http://localhost:3001`.

---

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Port to listen on |

---

## API Reference

### Ingest

#### `POST /api/events`
Receives one event or an array of events from sa-ai.

**Request body** (single or array):
```json
{ "type": "query_start", "query_id": "abc-123", "query_text": "Buy AAPL?", "symbol": "AAPL", "ts": 1714220000000 }
```

**Event types:**

| Type | Key fields |
|---|---|
| `query_start` | `query_id`, `query_text`, `symbol`, `ts` |
| `query_end` | `query_id`, `status` (ok\|error), `duration_ms`, `ts` |
| `agent_update` | `query_id`, `agent`, `status` (running\|done\|timeout\|error), `duration_ms?`, `input_tokens?`, `output_tokens?`, `iterations?` |
| `tool_call` | `query_id`, `agent`, `tool`, `duration_ms`, `success`, `ts` |
| `llm_call` | `query_id`, `agent`, `model`, `iteration`, `input_tokens`, `output_tokens`, `duration_ms`, `finish_reason`, `ts` |

**Responses:**
- `204` — all events ingested
- `207` — partial success, body contains `{ ingested, errors }`

---

### Queries

#### `GET /api/queries`
Paginated list of queries.

| Query param | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Results per page (max 100) |
| `symbol` | string | — | Filter by ticker |
| `status` | string | — | Filter: `running`, `ok`, `error` |

**Response:**
```json
{
  "total": 142,
  "page": 1,
  "limit": 20,
  "data": [
    { "id": "abc-123", "query_text": "Buy AAPL?", "symbol": "AAPL", "status": "ok", "started_at": 1714220000000, "ended_at": 1714220006100, "duration_ms": 6100 }
  ]
}
```

#### `GET /api/queries/:id`
Full detail for one query — includes all agent runs, tool calls, and LLM calls.

```json
{
  "id": "abc-123",
  "query_text": "Buy AAPL?",
  "symbol": "AAPL",
  "status": "ok",
  "started_at": 1714220000000,
  "ended_at": 1714220006100,
  "duration_ms": 6100,
  "agents": [
    { "agent_name": "technical", "status": "done", "duration_ms": 4100, "llm_iters": 2, "input_tokens": 980, "output_tokens": 312 }
  ],
  "tool_calls": [
    { "agent_name": "technical", "tool_name": "calc_rsi", "duration_ms": 210, "success": 1 }
  ],
  "llm_calls": [
    { "agent_name": "technical", "model": "openai/gpt-4o-mini", "iteration": 1, "input_tokens": 540, "output_tokens": 180, "duration_ms": 1800 }
  ]
}
```

---

### Stats

#### `GET /api/stats/overview`
High-level system metrics.

```json
{
  "total_queries": 142,
  "successful": 138,
  "failed": 3,
  "running": 1,
  "avg_duration_ms": 5300,
  "total_input_tokens": 198400,
  "total_output_tokens": 54200
}
```

#### `GET /api/stats/agents`
Per-agent performance aggregated across all queries.

```json
[
  { "agent_name": "sentiment", "total_runs": 142, "avg_duration_ms": 5800, "p95_duration_ms": 12400, "success_rate": 94.4, "avg_tokens": 1240 }
]
```

#### `GET /api/stats/tools`
Per-MCP-tool call statistics.

```json
[
  { "tool_name": "get_analyst_ratings", "total_calls": 138, "successful": 130, "avg_duration_ms": 1340, "p95_duration_ms": 3200, "error_rate": 5.8 }
]
```

---

### Real-time

#### `GET /api/stream`
SSE endpoint. Connect once and receive all events as they are ingested.

```
Content-Type: text/event-stream

data: {"type":"query_start","query_id":"abc-123","symbol":"AAPL","ts":1714220000000}

data: {"type":"agent_update","query_id":"abc-123","agent":"technical","status":"running","ts":1714220000100}

: heartbeat
```

A heartbeat comment (`: heartbeat`) is sent every 30 seconds to keep the connection alive through proxies.

---

## Database

SQLite file at `apm.db` in the project root. Four tables:

```
queries
  └── agent_runs      (5 per query)
        ├── tool_calls
        └── llm_calls
```

---

## sa-ai Integration

Add `src/core/metrics.py` to sa-ai with a fire-and-forget HTTP emitter:

```python
import asyncio, httpx, time

APM_URL = "http://localhost:3001/api/events"

def emit(event: dict) -> None:
    asyncio.create_task(_post(event))

async def _post(event: dict) -> None:
    try:
        async with httpx.AsyncClient() as client:
            await client.post(APM_URL, json=event, timeout=2.0)
    except Exception:
        pass  # never block sa-ai
```

Then call `emit(...)` at the 4 hook points in sa-ai:

| File | Hook point | Event emitted |
|---|---|---|
| `orchestrator.py` | `run()` entry | `query_start` |
| `orchestrator.py` | `run()` exit | `query_end` |
| `orchestrator.py` | `_tracked()` wrapper | `agent_update` (running / done / timeout / error) |
| `agent_runner.py` | after each `create()` | `llm_call` |
| `mcp_client.py` | around `call_tool()` | `tool_call` |
