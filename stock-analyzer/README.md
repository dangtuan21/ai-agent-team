# Stock Analyzer

Full-stack application with AI-powered stock analysis plus an **Expert Marketplace** that connects users with human analysts for real-time chat — with optional hourly paid sessions.

**Example query:** _"What price should I buy AAPL at?"_ → Buy zone, stop-loss, price target, key reasons.

---

## System Architecture

```
                    ┌──────────────┐
                    │  sa-frontend  │  React + TypeScript + Vite
                    │  Port 6040    │  4-column resizable dashboard
                    └──────┬───────┘
                           │ HTTP + WebSocket
                           ▼
               ┌───────────────────────┐
               │     sa-backend         │  Fastify + TypeScript
               │     Port 3040          │  Auth, Expert mgmt, Proxy
               └───────────┬───────────┘
                           │
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
      ┌──────────┐  ┌──────────┐  ┌──────────┐
      │ MongoDB   │  │ sa-ai     │  │ Socket.IO │
      │           │  │ Port 7040 │  │ Real-time  │
      └──────────┘  └──────────┘  └──────────┘
```

### Services

| Service | Stack | Port | Role |
|---|---|---|---|
| **sa-frontend** | React 18, TypeScript, Vite, Tailwind CSS | 6040 | Dashboard UI, expert chat |
| **sa-backend** | Fastify (Node.js), TypeScript, Socket.IO, MongoDB | 3040 | Auth, expert management, AI proxy, real-time signaling |
| **sa-ai** | Python 3.11, FastAPI, OpenRouter | 7040 | Multi-agent AI stock analysis |

---

## Features

### AI Stock Analysis (via sa-ai)
Multi-agent pipeline running in parallel — 5 specialized agents analyze different dimensions and the orchestrator synthesizes a final recommendation.

| Agent | What it does |
|---|---|
| **Market Data** | Current price, volume, price history |
| **Technical** | RSI, MACD, moving averages, support/resistance |
| **Fundamental** | P/E ratio, EPS, market cap, 52-week range |
| **Sentiment** | News articles, analyst ratings, sentiment score |
| **Risk** | Volatility, entry zone, stop-loss level |

### Expert Marketplace
Users can request a human expert for live chat. Experts set their availability (Active/Busy/Away) and pricing modes (free or hourly rate).

```
User clicks "Talk to an Expert"
  → Selects expert + pricing mode (free or $X/hr)
    → Socket request sent to expert
      → Expert accepts → Real-time chat begins
        → Expert ends session → "Session Complete" dialog
          → User reviews, rates, decides on payment (if hourly)
```

### Expert Chat & Session Billing
- **Stripe Integration** — real credit card processing for paid expert sessions
- **Session Timer** — tracks elapsed time during active expert conversations
- **Session Complete Dialog** — when the expert ends the chat, the user sees a summary with star rating and payment decision (Happy to pay / Not for now)
- **Secure Checkout** — Stripe PaymentElement handles card entry; card details never touch our servers
- Payments processed via `PaymentIntent` with immediate confirmation
- Pricing modes saved per conversation, stored in MongoDB

### UI
- **Landing page** — centered input with example chips, transitions to dashboard on first query
- **4-column resizable dashboard** — Chat | AI Insights | Technical/Fundamental/News tabs | Watchlist
- **Dark mode** toggle
- **Expert view** — waiting queue, work status controls, settings page for nickname & pricing

---

## Project Structure

```
stock-analyzer/
├── docker-compose.yml
├── sa-frontend/          # React SPA (Vite + Tailwind)
│   ├── src/
│   │   ├── App.tsx                   # Route gating
│   │   ├── types.ts                  # Shared TypeScript types
│   │   ├── config.ts                 # API base URL
│   │   ├── pages/
│   │   │   ├── LandingPage.tsx       # First-visit UI
│   │   │   ├── UserChatPage.tsx      # 4-column dashboard + expert chat
│   │   │   ├── ExpertChatPage.tsx    # Expert waiting queue + active chat
│   │   │   ├── ExpertSettingsPage.tsx # Nickname & pricing config
│   │   │   ├── LoginPage.tsx
│   │   │   └── RegisterPage.tsx
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx          # Message list + input + "Tag an Expert"
│   │   │   ├── ExpertsSelectionModal.tsx # Expert list with pricing selection
│   │   │   ├── SessionCompletionModal.tsx # End-of-session review & payment
│   │   │   ├── SessionTimer.tsx       # Elapsed time tracker
│   │   │   ├── RealTimeChat.tsx       # Socket-based expert chat
│   │   │   ├── SymbolDetail.tsx       # AI Insights panel
│   │   │   ├── SymbolTabs.tsx         # Technical/Fundamental/News/Chart tabs
│   │   │   ├── SymbolList.tsx         # Watchlist sidebar
│   │   │   └── CandlestickChart.tsx   # lightweight-charts integration
│   │   ├── contexts/
│   │   │   └── AuthContext.tsx         # Auth state provider
│   │   ├── hooks/
│   │   │   ├── useChatHistory.ts      # localStorage session persistence
│   │   │   └── useTheme.ts            # Dark/light mode
│   │   └── services/
│   │       └── socket.service.ts      # Socket.IO client wrapper
│   └── ...
├── sa-backend/           # Fastify API server
│   ├── src/
│   │   ├── server.ts                  # Fastify bootstrap
│   │   ├── socket.ts                  # Socket.IO handler (chat signaling)
│   │   ├── routes/
│   │   │   ├── auth.ts                # Register, login, JWT
│   │   │   ├── expert.ts              # Work status, pricing rates
│   │   │   └── ai.ts                  # Proxy to sa-ai
│   │   ├── services/
│   │   ├── schemas/
│   │   │   ├── user.schema.ts         # User model (role, email, nickname)
│   │   │   ├── work.schema.ts         # WorkStatus model
│   │   │   ├── price-rate.schema.ts   # Pricing modes
│   │   │   └── user-settings.schema.ts
│   │   ├── models/
│   │   │   └── conversation.model.ts  # Chat sessions (status, messages, pricingMode)
│   │   └── types/
│   └── ...
└── sa-ai/                # Python AI orchestration
    ├── src/
    │   ├── api.py                     # FastAPI app + /analyze endpoint
    │   ├── agents/
    │   │   ├── orchestrator.py        # Extracts ticker, delegates, synthesizes
    │   │   ├── market_data.py
    │   │   ├── technical.py
    │   │   ├── fundamental.py
    │   │   ├── sentiment.py
    │   │   └── risk.py
    │   ├── core/
    │   │   ├── model_router.py        # OpenRouter client
    │   │   ├── agent_runner.py        # Tool-use loop
    │   │   └── mcp_client.py          # MCP protocol client
    │   └── mcp_servers/
    │       ├── stock_data/
    │       ├── calculator/
    │       ├── news_sentiment/
    │       └── memory/
    └── ...
```

---

## Local Setup

### Prerequisites
- Node.js 20+, Python 3.11+, MongoDB running locally

### 1. sa-ai (Python AI service)

```bash
cd sa-ai
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # fill in OPENROUTER_API_KEY
uvicorn src.api:app --reload --port 7040
```

### 2. sa-backend (API server)

```bash
cd sa-backend
npm install
cp .env.example .env   # fill in MONGODB_URL and JWT_SECRET
npm run dev            # → http://localhost:3040
```

### 3. sa-frontend (UI)

```bash
cd sa-frontend
npm install
npm run dev            # → http://localhost:6040
```

### Docker (all at once)

```bash
docker compose up -d
```

---

## Key API Endpoints

### sa-backend (Port 3040)

| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register (Member or Expert) |
| `/api/auth/login` | POST | Login, returns JWT |
| `/api/auth/me` | GET | Current user info |
| `/api/expert/workstatus` | GET/PUT | Get/set expert work status |
| `/api/expert/all` | GET | List all experts |
| `/api/expert/pricerates` | GET/PUT | Get/set pricing modes |
| `/api/ai/analyze` | POST | Proxy AI analysis to sa-ai |
| `/api/payment/setup` | POST | Setup payment method via Stripe |
| `/api/payment/methods` | GET | Check if user has payment method on file |
| `/api/payment/webhook` | POST | Stripe webhook endpoint |

### sa-ai (Port 7040)

| Endpoint | Method | Description |
|---|---|---|
| `/analyze` | POST | Full multi-agent stock analysis |
| `/api/price-history` | GET | OHLCV candle data |

---

## Environment Variables

### sa-ai

| Variable | Required | Description |
|---|---|---|
| `OPENROUTER_API_KEY` | Yes | openrouter.ai/keys |
| `OPENAI_MODEL` | No | Default: `openai/gpt-4o-mini` |
| `AGENT_TIMEOUT` | No | Per-agent timeout in seconds (default: 60) |

### sa-backend

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URL` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | JWT signing secret |
| `SA_AI_URL` | No | sa-ai URL (default: `http://sa-ai:8000` for Docker) |
| `STRIPE_SECRET_KEY` | Yes* | Stripe secret key (`sk_test_...` for test mode) |
| `STRIPE_WEBHOOK_SECRET` | No | Stripe webhook signing secret |
| `PLATFORM_FEE_PERCENT` | No | Platform fee % (default: 20) |

*Required for paid expert sessions

### sa-frontend

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3040` | Backend base URL |
| `VITE_STRIPE_PUBLISHABLE_KEY` | — | Stripe publishable key (`pk_test_...` for test mode) |
