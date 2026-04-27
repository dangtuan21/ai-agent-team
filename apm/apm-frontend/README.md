# APM Frontend

React + TypeScript dashboard for monitoring multi-agent AI systems in real time.

Generic by design — works with any backend that follows the APM event schema. No domain knowledge is hardcoded into the UI. Agent names, tool names, and query text all come from the backend as-is.

---

## What it looks like

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  Agent Monitor                                              ● LIVE          │
├────────────┬────────────┬────────────┬─────────────────────────────────────┤
│  38 total  │  4.8s avg  │  96% ok    │  198k tokens                        │
├────────────┴────────────┴────────────┴─────────────────────────────────────┤
│                                                                             │
│  RUNNING NOW                                                                │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  "What price should I buy AAPL at?"                              1.4s ago  │
│                                                                             │
│   market_data   ██████████░░░░░░░░░░  running  ·  get_history…             │
│   technical     ██████████████░░░░░░  running  ·  calc_macd…               │
│   fundamental   ████████████████████  done ✓   3.9s                        │
│   sentiment     ████████████████████  done ✓   3.2s                        │
│   risk          ██████░░░░░░░░░░░░░░  running  ·  calc_atr…                │
│                                                                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  RECENT                                                                     │
│  ─────────────────────────────────────────────────────────────────────────  │
│                                                                             │
│  ✓  "Should I sell TSLA now?"               5 agents  5.1s   14:28        │
│  ✗  "Is NVDA overvalued?"                   5 agents  3.4s   14:20  err   │
│  ✓  "What is MSFT fair value?"              5 agents  6.2s   14:15        │
│  ✓  "Analyse GOOGL earnings impact"         5 agents  4.8s   14:08        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

The progress bars in **Running Now** update live via SSE as each agent advances. When all agents finish, the query moves to **Recent**.

---

## Architecture

```
apm-backend (Node.js :3001)
       │
       ├── GET /api/stream      SSE — live events pushed as they happen
       ├── GET /api/queries     REST — paginated query history
       ├── GET /api/queries/:id REST — full query detail
       └── GET /api/stats/*     REST — overview / per-agent / per-tool


apm-frontend (React :5173)
       │
       ├── useSSE()             subscribes to /api/stream
       │     └── on each event → update in-memory query cache
       │
       ├── useTanStackQuery()   fetches REST endpoints on demand
       │
       └── Dashboard
             ├── StatsBar        — 4 top-level numbers
             ├── RunningNow      — live agent progress bars (SSE-driven)
             └── RecentList      — last N completed queries (click → detail)
```

### Data flow

```
SSE event arrives          React state update         UI re-render
─────────────────          ──────────────────         ────────────
agent_update(running)  →   query.agents[x].status   → progress bar appears
agent_update(done)     →   query.agents[x].duration  → bar fills, shows time
query_end              →   query moves to recent list → Running Now clears
```

REST is only used for:
- Initial page load (fetch last 20 queries)
- Click-through to full query detail

Everything live comes through SSE — no polling.

---

## Stack

| Concern | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS |
| Real-time | `EventSource` (native browser SSE) |
| Server state | TanStack Query v5 |
| Routing | React Router v6 |

---

## Project Structure

```
src/
├── main.tsx
├── App.tsx                    # router root
├── api/
│   └── client.ts              # base URL + TanStack Query helpers
├── hooks/
│   ├── useSSE.ts              # EventSource wrapper, merges events into cache
│   └── useQueries.ts          # TanStack Query hooks (queries, stats, detail)
├── types.ts                   # mirrors apm-backend types (AnyEvent, QueryRow…)
├── pages/
│   ├── Dashboard.tsx          # the one main screen
│   └── QueryDetail.tsx        # drill-down (linked from Recent list)
└── components/
    ├── StatsBar.tsx            # 4 metric tiles
    ├── RunningNow.tsx          # live active query + agent rows
    ├── AgentRow.tsx            # single agent progress bar + status
    └── RecentList.tsx          # completed query rows
```

---

## Setup

```bash
cd apm-frontend
npm install
npm run dev
```

Expects apm-backend at `http://localhost:3001`. Override with:

```bash
VITE_API_URL=http://your-backend:3001 npm run dev
```

---

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3001` | apm-backend base URL |

---

## Generic design

The frontend renders whatever agents, tools, and query text the backend reports. To point it at a different multi-agent system:

1. Run your system with an apm-backend instance configured with a matching `parser-config.ts`
2. Set `VITE_API_URL` to that backend
3. No frontend code changes needed

Agent names appear as labels on progress bars. Tool names appear as the active tool hint while an agent is running. Query text is shown verbatim. Nothing is hardcoded for stock analysis or any other domain.

---

## Connection to apm-backend

```
Dashboard mounts
    │
    ├── fetch GET /api/queries        → seed RecentList with last 20 queries
    ├── fetch GET /api/stats/overview → seed StatsBar
    └── open  GET /api/stream (SSE)   → subscribe to live events
              │
              ├── query_start   → add query to RunningNow
              ├── agent_update  → update agent status / progress in place
              ├── tool_call     → update agent's current tool label
              └── query_end     → move query from RunningNow → RecentList
                                  update StatsBar totals
```
