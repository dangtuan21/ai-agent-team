# APM Frontend

React + TypeScript dashboard for monitoring multi-agent AI systems in real time.

Generic by design — works with any backend that follows the APM event schema. No domain knowledge is hardcoded into the UI. Agent names, tool names, and query text all come from the backend as-is.

---

## What it looks like

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│  Agent Monitor                                                   ☀  ● LIVE           │
├────────────┬────────────┬────────────┬────────────────────────────────────────────────┤
│  38 total  │  4.8s avg  │  96% ok    │  198k tokens                                   │
├────────────┴────────────┴────────────┴────────────────────────────────────────────────┤
│                          │                                                             │
│  RUNNING                 │  running  NVDA  14:32:01                          4.12s    │
│  ─────────────────────── │  "Should I buy NVDA before earnings?"                      │
│  ● "Should I buy NVDA…"  │                                                             │
│    market_data  ████░░░  │  AGENTS                                                     │
│    technical    ████████  │  ────────────────────────────────────────────────────────  │
│                          │  market_data   running    2.1s    3 iters  1.2k  0.4k      │
│  RECENT                  │  technical     running    1.8s    2 iters  0.9k  0.3k      │
│  ─────────────────────── │  fundamental   done ✓     3.9s    4 iters  2.1k  0.8k      │
│  ✓ "Sell TSLA now?"      │  sentiment     done ✓     3.2s    3 iters  1.8k  0.6k      │
│  ✗ "Is NVDA overvalued?" │                                                             │
│  ✓ "MSFT fair value?"    │  TOOL CALLS                                                 │
│  ✓ "GOOGL earnings?"     │  ────────────────────────────────────────────────────────  │
│                          │  market_data  get_price_history     1.2s    ✓               │
│                          │  technical    calc_moving_averages  0.9s    ✓               │
│                          │  fundamental  get_financials        1.4s    ✓               │
│                          │                                                             │
│                          │  LLM CALLS                                                  │
│                          │  ────────────────────────────────────────────────────────  │
│                          │  market_data  claude-sonnet-4-6  iter 1  1.2k  0.4k  1.1s  │
│                          │  fundamental  claude-sonnet-4-6  iter 1  2.1k  0.8k  1.8s  │
└──────────────────────────┴─────────────────────────────────────────────────────────────┘
```

**Left sidebar** — running queries (live agent progress bars) + recent query history. Click any item to load its detail.

**Right panel** — full breakdown of the selected query: per-agent stats, every tool call, every LLM call.

**Header** — live/offline indicator + light/dark mode toggle (persists to `localStorage`, respects OS preference on first visit).

---

## Architecture

```
apm-backend (Node.js :3040)
       │
       ├── GET /api/stream      SSE — live events pushed as they happen
       ├── GET /api/queries     REST — paginated query history
       ├── GET /api/queries/:id REST — full query detail (agents, tools, LLM calls)
       └── GET /api/stats/*     REST — overview / per-agent / per-tool

apm-frontend (React :2040)
       │
       ├── useSSE()             subscribes to /api/stream
       │     └── on each event → update in-memory running-query cache
       │
       ├── useTanStackQuery()   fetches REST endpoints on demand
       │
       └── Dashboard
             ├── StatsBar        — 4 top-level numbers (queries, avg dur, success %, tokens)
             ├── Sidebar         — running queries (live bars) + recent history list
             └── DetailPanel     — agents table + tool calls table + LLM calls table
```

### Data flow

```
SSE event arrives           React state update            UI re-render
─────────────────           ──────────────────            ────────────
query_start             →   add to runningQueries     →   sidebar shows new running item
agent_update(running)   →   query.agents[x].status    →   progress bar appears
tool_call               →   agent.currentTool label   →   "calc_macd… 1.4s"
agent_update(done)      →   query.agents[x].duration  →   bar fills green, shows time
query_end               →   move to recentFromSSE      →   sidebar running → recent
```

REST is used for:
- Initial page load (seed recent list and stats)
- Click-through to full query detail (agents, tools, LLM calls)

Everything live comes through SSE — no polling.

---

## Stack

| Concern | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS v3 (`darkMode: "class"`) |
| Real-time | `EventSource` (native browser SSE) |
| Server state | TanStack Query v5 |
| Routing | React Router v6 |

---

## Project structure

```
src/
├── main.tsx
├── App.tsx                    # router root — single route /* → Dashboard
├── index.css                  # Tailwind directives + bar-running animation
├── api/
│   └── client.ts              # base URL + fetch helpers
├── hooks/
│   ├── useSSE.ts              # EventSource wrapper, merges events into running cache
│   ├── useQueries.ts          # TanStack Query hooks (queries, stats, detail)
│   └── useTheme.ts            # dark/light toggle, persists to localStorage
├── types.ts                   # SSE event types, LiveQuery, LiveAgent, REST row types
├── pages/
│   └── Dashboard.tsx          # root layout: header + stats + sidebar + detail panel
└── components/
    ├── StatsBar.tsx            # 4 metric tiles across the top
    ├── Sidebar.tsx             # running items + recent list, click to select
    ├── AgentRow.tsx            # single agent progress bar (compact + full variants)
    └── DetailPanel.tsx         # query detail: AgentTable + ToolTable + LLMTable
```

---

## Setup

```bash
cd apm-frontend
npm install
npm run dev
```

Expects apm-backend at `http://localhost:3040`. Override with:

```bash
VITE_API_URL=http://your-backend:3040 npm run dev
```

---

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3040` | apm-backend base URL |

---

## Theming

The UI supports light and dark mode. Toggle via the sun/moon button in the header.

- Default: follows OS `prefers-color-scheme`
- Persists: saved to `localStorage` under key `theme`
- Implementation: `dark` class toggled on `<html>`; all color classes use `dark:` variants

An inline `<script>` in `index.html` applies the stored theme before first paint to avoid a flash.

---

## Generic design

The frontend renders whatever agents, tools, and query text the backend reports. To point it at a different multi-agent system:

1. Run your system with an apm-backend instance configured with a matching `parser-config.ts`
2. Set `VITE_API_URL` to that backend
3. No frontend code changes needed

Agent names appear as row labels and progress bar identifiers. Tool names appear as the active-tool hint while an agent is running. Query text is shown verbatim. Nothing is hardcoded for stock analysis or any other domain.
