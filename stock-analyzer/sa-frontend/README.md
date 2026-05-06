# SA Frontend — Stock Analyzer UI

React + TypeScript single-page app. Shows a landing page on first visit, then a 4-column resizable dashboard after the first query.

---

## UI Layout

```
┌──────────────────────────────────────────────────────────────────────┐
│  S  Stock Analyzer                          [ Tag an Expert ]  ☀    │
├──────────┬──────────────────┬──────────────────────────┬─────────────┤
│  Chat    │  AI Insights     │  Technical / Fundamental │  Watchlist  │
│          │                  │  News / Chart tabs       │             │
│  [msg]   │  Verdict: BUY    │  RSI: 42  MACD: bullish  │  AAPL  ▲   │
│  [msg]   │  Buy: $205–$212  │  [Candlestick chart]     │  NVDA  ▼   │
│          │  Stop: $198      │                          │             │
│  [input] │  Target: $240    │                          │             │
└──────────┴──────────────────┴──────────────────────────┴─────────────┘
```

- **Landing page** — centered input with example chips; transitions to dashboard on first query
- **Chat panel** — conversation history with markdown-rendered AI responses
- **AI Insights** — markdown-rendered recommendation (verdict, buy range, stop-loss, target, reasons, risks)
- **Tabs panel** — Technical indicators, Fundamentals, News feed, Candlestick chart
- **Watchlist** — previously analyzed symbols, click to switch view

All 4 columns are resizable via drag splitters.

---

## Stack

| Concern | Library |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS v3 |
| Charts | lightweight-charts |
| Markdown | react-markdown + remark-gfm |
| HTTP | native `fetch` |

---

## Project Structure

```
src/
├── main.tsx
├── App.tsx                  # gates LandingPage ↔ Home
├── index.css                # Tailwind + Google Fonts import
├── types.ts
├── hooks/
│   └── useTheme.ts
├── pages/
│   ├── LandingPage.tsx      # first-visit UI
│   └── Home.tsx             # 4-column resizable dashboard
└── components/
    ├── ChatPanel.tsx
    ├── SymbolDetail.tsx      # AI Insights with react-markdown
    ├── SymbolTabs.tsx        # Technical / Fundamental / News / Chart tabs
    ├── SymbolList.tsx        # Watchlist sidebar
    ├── CandlestickChart.tsx
    └── BottomToolbar.tsx
```

---

## Local Setup

```bash
cd stock-analyzer/sa-frontend
npm install
npm run dev
# → http://localhost:6040
```

Expects sa-backend at `http://localhost:5040` (Vite proxy handles `/api/*` in dev).

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:5040` | sa-backend base URL for authentication and AI proxy |
| `VITE_STRIPE_PUBLISHABLE_KEY` | — | Stripe publishable key for secure card entry (`pk_test_...`) |

## Stripe Integration

The app uses **Stripe PaymentElement** for secure card processing:
- `PaymentSetupModal.tsx` renders Stripe's hosted iframe — card numbers never touch our servers
- On session complete, users enter card details once and pay instantly
- Frontend confirms payment via `stripe.confirmPayment()`, backend verifies via Stripe API

---

## Docker

```bash
docker build -t sa-frontend .
docker run -p 80:80 sa-frontend
```

The Dockerfile does a multi-stage build (Node → nginx:alpine). The built `dist/` is served by nginx with SPA fallback (`try_files $uri /index.html`).

---

## Running the Full Stack Locally

| Service | Command | Port |
|---|---|---|
| sa-backend | `uvicorn src.api:app --reload --port 5040` (in `sa-backend/`) | 5040 |
| sa-ai | `uvicorn src.api:app --reload --port 7040` (in `sa-ai/`) | 7040 |
| sa-frontend | `npm run dev` | 6040 |
| am-backend | `npm run dev` (in `agent-monitor/am-backend/`) | 4040 |
| am-frontend | `npm run dev` (in `agent-monitor/am-frontend/`) | 8040 |
