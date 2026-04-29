# APM Frontend — Agent Monitor Dashboard

React + TypeScript real-time dashboard for monitoring multi-agent AI systems. Generic by design — no domain knowledge hardcoded.

---

## UI Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│  Agent Monitor                                        ● LIVE   ☀    │
├───────────┬────────────┬──────────────────────────────────────────────┤
│  38 total │  4.8s avg  │  96% ok  │  198k tokens                     │
├───────────┴────────────┴──────────────────────────────────────────────┤
│                       │                                               │
│  RUNNING              │  NVDA · running · 14:32:01                   │
│  ● "Buy NVDA before…" │  "Should I buy NVDA before earnings?"         │
│    market_data ████░  │                                               │
│    technical   █████  │  AGENTS                                       │
│                       │  market_data   running   2.1s  3 iters        │
│  RECENT               │  technical     running   1.8s  2 iters        │
│  ✓ "Sell TSLA now?"   │  fundamental   done ✓    3.9s  4 iters        │
│  ✗ "NVDA overvalued?" │                                               │
│  ✓ "MSFT fair value?" │  TOOL CALLS                                   │
│                       │  get_price_history    1.2s  ✓                 │
│                       │  calc_moving_averages 0.9s  ✓                 │
└───────────────────────┴───────────────────────────────────────────────┘
```

- **Stats bar** — total queries, avg duration, success rate, token usage
- **Sidebar** — live running queries with per-agent progress bars + recent history
- **Detail panel** — agents table, tool calls, LLM calls for selected query

---

## Stack

| Concern | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS v3 |
| Real-time | `EventSource` (native SSE) |
| Server state | TanStack Query v5 |

---

## Project Structure

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── types.ts
├── api/
│   └── client.ts
├── hooks/
│   ├── useSSE.ts            # SSE subscription + running query cache
│   ├── useQueries.ts        # TanStack Query hooks
│   └── useTheme.ts
├── pages/
│   └── Dashboard.tsx        # root layout
└── components/
    ├── StatsBar.tsx
    ├── Sidebar.tsx
    ├── AgentRow.tsx
    └── DetailPanel.tsx
```

---

## Local Setup

```bash
cd apm/apm-frontend
npm install
npm run dev
# → http://localhost:2040
```

Expects apm-backend at `http://localhost:3040` (Vite proxy handles `/api/*` in dev).

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `""` | apm-backend base URL. Empty = relative URLs (nginx proxies in prod) |

---

## Docker

```bash
docker build -t apm-frontend .
docker run -p 80:80 apm-frontend
```

Multi-stage build (Node → nginx:alpine) with SPA fallback routing.

---

## Running the Full Stack Locally

| Service | Command | Port |
|---|---|---|
| sa-ai | `./start_web.sh` (in `sa-ai/`) | 5040 |
| sa-frontend | `npm run dev` (in `sa-frontend/`) | 6040 |
| apm-backend | `npm run dev` (in `apm-backend/`) | 3040 |
| apm-frontend | `npm run dev` | 2040 |
