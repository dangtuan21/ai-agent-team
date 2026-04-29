# SA Frontend

React + TypeScript user interface for the stock analysis system. Accepts a natural language question, sends it to the sa-ai API, and displays the structured recommendation.

---

## What it looks like

```
┌──────────────────────────────────────────────────┐
│  Stock Analyst                               ☀   │
├──────────────────────────────────────────────────┤
│                                                  │
│         Ask about any stock                      │
│   5 specialist agents analyze it in parallel     │
│                                                  │
│  ┌────────────────────────────────────────────┐  │
│  │ What price should I buy AAPL at?           │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
│  "What price…AAPL?"  "Is NVDA a good buy?"       │
│  "Should I sell TSLA?"  "Full analysis MSFT"     │
│                                                  │
│              [ Analyze → ]                       │
│                                                  │
├──────────────────────────────────────────────────┤
│  AAPL  ·  6.2s                                   │
│  "What price should I buy AAPL at?"              │
│                                                  │
│  **Verdict:** BUY                                │
│  **Buy Range:** $205–$212                        │
│  **Stop-Loss:** $198                             │
│  **Price Target:** $235–$240                     │
│                                                  │
│  **Key Reasons:**                                │
│  - Technical support confirmed at $205           │
│  - Fundamentals sound, 9% EPS growth             │
│  - 18/25 analysts rate Buy, target $240          │
│                                                  │
│  **Key Risks:**                                  │
│  - Broader market correction risk                │
│  - Fed rate decision uncertainty                 │
│                                                  │
│          [ Ask another question ]                │
│                                                  │
│  PAST ANALYSES — AAPL                            │
│  ▸ "Should I hold AAPL long term?"   2026-04-20  │
│  ▸ "Is AAPL overvalued at $220?"     2026-04-15  │
└──────────────────────────────────────────────────┘
```

**Four states:**
- **Idle** — textarea + example chips + Analyze button (Enter to submit)
- **Loading** — spinner + query text (typically 5–10s)
- **Result** — recommendation card + past analyses for that ticker (collapsible)
- **Error** — error message + Retry / Start over

Light/dark mode toggle in the header — follows OS preference on first visit, persists to `localStorage`.

---

## Architecture

```
sa-frontend (React :6040)
       │
       └── POST /api/query   →  sa-ai API (:5040)
           GET  /api/history →  sa-ai API (:5040)
```

sa-frontend talks only to sa-ai. It has no direct connection to apm-backend or apm-frontend — those are monitoring tools.

---

## Stack

| Concern | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS v3 (`darkMode: "class"`) |
| HTTP | native `fetch` |

---

## Project structure

```
src/
├── main.tsx
├── App.tsx
├── index.css
├── vite-env.d.ts
├── hooks/
│   └── useTheme.ts       # dark/light toggle, persists to localStorage
└── pages/
    └── Home.tsx           # single page: idle → loading → result → error
```

---

## Setup

```bash
cd sa-frontend
npm install
npm run dev
# → http://localhost:6040
```

Expects sa-ai API at `http://localhost:5040`. Override with:

```bash
VITE_API_URL=http://your-sa-ai:5040 npm run dev
```

---

## Environment variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5040` | sa-ai API base URL |

---

## Running the full stack

| Service | Command | Port |
|---|---|---|
| sa-ai API | `./start_web.sh` (in `sa-ai/`) | 5040 |
| sa-frontend | `npm run dev` | 6040 |
| apm-backend | `npm run dev` (in `apm-backend/`) | 3040 |
| apm-frontend | `npm run dev` (in `apm-frontend/`) | 2040 |
