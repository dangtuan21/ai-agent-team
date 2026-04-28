# APM Backend

Node.js + TypeScript backend that **passively tails the monitored system's log file**, parses it with a generic config-driven state machine, stores structured events in SQLite, and streams them to the frontend via SSE.

Zero coupling — the monitored system needs no code changes beyond normal logging.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     sa-ai (Python)                           │
│                                                              │
│  agent_runner.py  ──► sa-ai.log  (normal debug logging)     │
│                                                              │
│  Only change: +1 log line for token counts                   │
│  log.debug("Token usage | input=%s output=%s", in, out)      │
└──────────────────────────────┬───────────────────────────────┘
                               │  file system (read-only)
                               ▼
┌──────────────────────────────────────────────────────────────┐
│                   apm-backend (Node.js)                      │
│                                                              │
│  log-watcher.ts                                              │
│    fs.watchFile (500ms poll) ──► reads new bytes             │
│    splits into lines ──────────► log-parser.ts               │
│                                        │                     │
│  log-parser.ts  (GENERIC ENGINE)       │                     │
│    for each line:                      │                     │
│      match rules ──────────────────────┤                     │
│      run actions (set / accumulate /   │                     │
│        timer / session / emit)         │                     │
│      return events[]  ─────────────────┤                     │
│                                        │                     │
│  parser-config.ts  (sa-ai RULES ONLY)  │                     │
│    9 rules: query_start, ticker,       │                     │
│    agent_start, iteration, tokens,     │                     │
│    tool_start, tool_end,               │                     │
│    agent_done, query_end               │                     │
│                                        ▼                     │
│  ingest.ts ──► ensureQuery() ──► SQLite (apm.db)             │
│           └──► sse.ts ─────────► broadcast() to SSE clients  │
│                                                              │
│  GET /api/queries  ──► paginated query list + detail         │
│  GET /api/stats/*  ──► overview / agents / tools             │
│  GET /api/stream   ──► SSE (keep-alive, 30s heartbeat)       │
│  POST /api/events  ──► direct ingest (optional, for testing) │
└──────────────────────────────┬───────────────────────────────┘
                               │ SSE + REST
                               ▼
┌──────────────────────────────────────────────────────────────┐
│                  apm-frontend (React)                        │
│                                                              │
│  useEventSource  ──► receives live events, updates state     │
│  TanStack Query  ──► fetches REST endpoints on demand        │
│                                                              │
│  Dashboard (live agent progress + recent queries)            │
└──────────────────────────────────────────────────────────────┘
```

### Event flow for a single query

```
sa-ai log                apm-backend                apm-frontend
   │                          │                          │
   │ "Query received: ..."     │                          │
   ├─────────────────────────►│ log-parser emits         │
   │                          │   query_start            │
   │                          ├── ingest ────────────────►│ new query appears
   │                          ├── broadcast ─────────────►│
   │                          │                          │
   │ "Starting agent | ..."   │                          │
   ├──────────────────────── ►│ log-parser emits         │
   │  (x5, parallel agents)   │   agent_update(running)  │
   │                          ├── ingest ────────────────►│ agents turn yellow
   │                          ├── broadcast ─────────────►│
   │                          │                          │
   │ "Tool call → X(...)"     │                          │
   │ "Tool result ← X: ..."   │                          │
   ├──────────────────────── ►│ log-parser emits         │
   │  (many, interleaved)     │   tool_call              │
   │                          ├── ingest ────────────────►│
   │                          ├── broadcast ─────────────►│
   │                          │                          │
   │ "Token usage | in= out=" │                          │
   │ "Agent done — ..."       │                          │
   ├──────────────────────── ►│ log-parser emits         │
   │  (x5 as agents finish)   │   agent_update(done)     │
   │                          ├── ingest ────────────────►│ agents turn green
   │                          ├── broadcast ─────────────►│
   │                          │                          │
   │ "Recommendation ready"   │                          │
   ├──────────────────────── ►│ log-parser emits         │
   │                          │   query_end              │
   │                          ├── ingest ────────────────►│ query marked done
   │                          ├── broadcast ─────────────►│
```

---

## Generic Log Parser

The parser engine (`log-parser.ts`) has zero domain knowledge. It applies a list of `Rule` objects to each log line and returns structured events. Rules are defined in a separate config file — swap the config to monitor a different system.

### Rule shape

```typescript
interface Rule {
  id: string
  pattern: RegExp
  extract?: { name: string; group: number; type?: 'string' | 'number' }[]
  sessionKeyResolver?: (captured: Record<string, any>) => string
  actions: Action[]
}
```

### Action types

| Action | Description |
|---|---|
| `generate_id` | Generate a UUID into a named field |
| `set` | Write a static or captured value into state / active session |
| `timer_start` | Record `now` under a named timer key |
| `timer_end` | Compute elapsed ms, store into a named field |
| `session_open` | Open a named session (supports N parallel sessions) |
| `session_close` | Close a session, re-focus `activeSession` on a remaining one |
| `activate_session` | Re-point `activeSession` at the current session key |
| `accumulate` | Add a captured number to a running total in the active session |
| `emit` | Build an event from merged state + session + captured fields |

### Parallel session handling

When multiple agents run simultaneously, their log lines interleave. The parser tracks up to N open sessions keyed by agent name. Tool call lines (`Tool call → calc_rsi`) unambiguously identify the owning agent, so `activate_session` re-focuses the active session on every tool boundary — keeping token and iteration counts correctly attributed.

### Adding support for a different system

Replace `parser-config.ts` with a new config file. `log-parser.ts` is unchanged.

```typescript
// my-system-config.ts
export const mySystemConfig: ParserConfig = {
  rules: [
    { id: "job_start", pattern: /Job started: (.+)/, ... },
    { id: "worker",    pattern: /Worker (\w+) picked up task/, ... },
    ...
  ]
}
```

---

## Stack

| Concern | Library |
|---|---|
| HTTP server | Express |
| Database | SQLite via `better-sqlite3` (WAL mode) |
| Real-time push | SSE (native HTTP, no extra lib) |
| Log tailing | `fs.watchFile` — works on any filesystem |
| Language | TypeScript + `tsx` |

---

## Project Structure

```
src/
├── index.ts                  # Express app + starts log watcher on boot
├── types.ts                  # Event types + DB row shapes
├── db/
│   ├── client.ts             # SQLite singleton
│   └── schema.ts             # CREATE TABLE + indexes, WAL mode
├── routes/
│   ├── events.ts             # POST /api/events  (direct ingest)
│   ├── queries.ts            # GET  /api/queries + /api/queries/:id
│   ├── stats.ts              # GET  /api/stats/overview|agents|tools
│   └── stream.ts             # GET  /api/stream  (SSE)
└── services/
    ├── ingest.ts             # Routes events to DB handlers + SSE broadcast
    ├── sse.ts                # SSE client set + broadcast + 30s heartbeat
    ├── aggregator.ts         # Stats queries (p95 computed in JS)
    ├── log-watcher.ts        # Tails SA_AI_LOG, feeds lines to parser
    ├── log-parser.ts         # Generic state machine engine
    └── parser-config.ts      # sa-ai specific rules (swappable)
```

---

## Setup

```bash
cd apm-backend
npm install
cp .env.example .env
# edit .env — set SA_AI_LOG to your log file path
npm run dev
```

Server starts on `http://localhost:3040`.

---

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3040` | Port to listen on |
| `SA_AI_LOG` | — | Absolute or relative path to the log file to tail. If unset, log tailing is disabled (events can still be POSTed directly). |

---

## API Reference

### Ingest (optional — log watcher is the primary path)

#### `POST /api/events`
Accepts one event or an array of events directly.

**Event types:**

| Type | Key fields |
|---|---|
| `query_start` | `query_id`, `query_text`, `symbol`, `ts` |
| `query_end` | `query_id`, `status` (ok\|error), `duration_ms`, `ts` |
| `agent_update` | `query_id`, `agent`, `status` (running\|done\|timeout\|error), `duration_ms?`, `input_tokens?`, `output_tokens?`, `iterations?` |
| `tool_call` | `query_id`, `agent`, `tool`, `duration_ms`, `success`, `ts` |
| `llm_call` | `query_id`, `agent`, `model`, `iteration`, `input_tokens`, `output_tokens`, `duration_ms`, `finish_reason`, `ts` |

**Responses:** `204` success · `207` partial (body: `{ ingested, errors }`)

---

### Queries

#### `GET /api/queries`

| Param | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Max 100 |
| `symbol` | string | — | Filter by symbol |
| `status` | string | — | `running` \| `ok` \| `error` |

#### `GET /api/queries/:id`
Full detail — query row + all agent runs, tool calls, and LLM calls.

---

### Stats

#### `GET /api/stats/overview`
```json
{ "total_queries": 142, "successful": 138, "failed": 3, "running": 1,
  "avg_duration_ms": 5300, "total_input_tokens": 198400, "total_output_tokens": 54200 }
```

#### `GET /api/stats/agents`
Per-agent aggregates: avg/p95 latency, success rate, avg tokens.

#### `GET /api/stats/tools`
Per-tool aggregates: total calls, success count, avg/p95 latency, error rate.

---

### Real-time

#### `GET /api/stream`
SSE endpoint. Connect once — all ingested events are broadcast here.

```
Content-Type: text/event-stream

data: {"type":"query_start","query_id":"abc-123","ts":1714220000000}
data: {"type":"agent_update","query_id":"abc-123","agent":"technical","status":"running"}

: heartbeat
```

Heartbeat every 30 s to keep connections alive through proxies.

---

## Database

SQLite at `apm.db`. WAL mode enabled for concurrent reads during writes.

```
queries
  └── agent_runs      (one per agent per query)
        ├── tool_calls
        └── llm_calls
```

Out-of-order events are safe — `ensureQuery()` uses `INSERT OR IGNORE` so child rows (agent_runs, tool_calls) can arrive before the parent query row.
