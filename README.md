# Agentic AI - Stock Analyzer

A multi-agent AI system for stock analysis with expert consultation features.

## Overview

This system consists of:
- **SA-Backend**: Node.js/TypeScript + Fastify backend for user authentication, expert management, and AI request proxy
- **SA-AI**: Python/FastAPI service dedicated to AI orchestration and stock analysis
- **SA-Frontend**: React frontend for stock analysis with chat interface
- **Agent Monitor Backend**: Node.js/TypeScript backend for generic agent performance monitoring
- **Agent Monitor Frontend**: React dashboard for real-time agent activity monitoring

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Node.js 20+ (for local development without Docker)
- Python 3.12+ (for local development without Docker)
- OpenRouter API key for SA-AI service
- MongoDB connection string (MONGODB_URL) for database

### Running with Docker (Recommended)

1. Clone the repository and navigate to the project root
2. Configure environment variables:
   - Create `stock-analyzer/.env` with:
     ```
     MONGODB_URL=mongodb+srv://your-mongodb-connection-string
     JWT_SECRET=your-jwt-secret-key
     ```
   - Create `stock-analyzer/sa-backend/.env` (copy from `.env.example`):
     ```
     MONGODB_URL=mongodb+srv://your-mongodb-connection-string
     SA_AI_URL=http://sa-ai:8000
     JWT_SECRET=your-jwt-secret-key
     ```
   - Create `agent-monitor/am-backend/.env` with:
     ```
     PORT=4040
     MONGODB_URL=mongodb+srv://your-mongodb-connection-string
     LOG_DIRS=/logs
     CONFIG_DIR=/app/config
     AGENT_TIMEOUT=300
     RETENTION_DAYS=7
     ```

3. Start all services:
   ```bash
   docker-compose up --build
   ```

4. Access the services:
   - Stock Analyzer Frontend: http://localhost:6040
   - Stock Analyzer Backend API: http://localhost:3040/docs
   - Stock Analyzer AI Service: http://localhost:7040
   - Agent Monitor Frontend: http://localhost:8040
   - Agent Monitor Backend API: http://localhost:4040
   - Agent Monitor SSE: http://localhost:4040/api/events

### Troubleshooting

**Container name conflict error:**
If you see "Conflict. The container name is already in use", remove existing containers:
```bash
docker-compose down && docker-compose up --build
```

**Port already in use:**
If ports 6040, 3040, 7040, 4040, or 8040 are already in use, modify the port mappings in `docker-compose.yml`.

## Features

### Stock Analysis

- Multi-agent AI analysis (Market Data, Technical, Fundamental, Sentiment, Risk agents)
- Real-time stock data and charts
- Watchlist management
- Natural language queries about stocks
- **Chat Session Persistence**: Chat history is automatically saved to localStorage and restored on page refresh

### Authentication & User Management

- JWT-based authentication system
- User registration and login
- Role-based access control (member, expert)
- User profile management with settings

### Expert Tagging

Chat with human experts for personalized advice. Features:
- **Expert Selection**: Choose from online experts with ratings and specializations
- **Session Duration**: Select 10/15/30 minute sessions
- **Stripe Payments**: Real credit card processing via Stripe for paid expert sessions
- **Session Timer**: Real-time countdown with extension options
- **Rating System**: Rate your experience after each session
- **Pay Decision**: Choose to pay or skip — payment processed instantly via Stripe

**How to use:**
1. Click the purple "Tag an Expert" button in the chat panel
2. Select an expert with hourly rate
3. Chat with the expert during the session
4. When session ends, rate your experience
5. Choose "Happy to pay" — enter card details in the secure Stripe form
6. Payment processed instantly

### Payment Flow & Stripe Fees

When a user pays $100 for an expert session (with `PLATFORM_FEE_PERCENT=20`):

| Party | Amount | Notes |
|-------|--------|-------|
| User A pays | $100.00 | Charged to card via Stripe |
| Stripe processing fee | -$3.20 | 2.9% + $0.30, deducted from platform cut |
| Expert B receives | $80.00 | 80% — transferred to Expert's Stripe balance |
| Platform nets | $16.80 | $20 fee minus $3.20 Stripe cost |

**At other price points:**

| Session price | Stripe fee | Platform net (20%) | Expert gets (80%) |
|--------------|------------|-------------------|-------------------|
| $50 | $1.75 | $8.25 | $40.00 |
| $100 | $3.20 | $16.80 | $80.00 |
| $200 | $6.10 | $33.90 | $160.00 |
| $500 | $14.80 | $85.20 | $400.00 |

**Notes:**
- Stripe Connect Express: additional $2/month per active expert (expert received a payout that month)
- Expert bank payout: free via standard ACH (2 business days) or 1.5% for instant payout (30 min)
- Stripe Connect implementation required for automatic expert payouts — without it, all funds land in the platform account and expert payouts must be done manually
- Platform fee percentage is configurable via `PLATFORM_FEE_PERCENT` env var (default: 20)

## Project Structure

```
agentic-ai/
├── stock-analyzer/
│   ├── sa-backend/      # Node.js/TypeScript + Fastify backend (auth, expert management, AI proxy)
│   ├── sa-ai/          # Python/FastAPI service (AI orchestration, stock analysis)
│   └── sa-frontend/     # React frontend
├── agent-monitor/
│   ├── am-backend/     # Node.js/TypeScript backend
│   └── am-frontend/    # React dashboard
├── aws/                # AWS Lightsail deployment
└── docker-compose.yml  # Local development
```

## Important Implementation Notes

### Socket.io Real-Time Communication
- **Listener Registration**: Socket.io event listeners for real-time chat are registered with a pending queue system. Listeners registered before the socket connects are queued and flushed once authentication succeeds. This ensures listeners work correctly even when components mount before the socket is ready.
- **HTTPS/WSS**: When deployed with HTTPS, Socket.io automatically upgrades to secure WebSockets (WSS). Ensure nginx reverse proxy is configured with proper WebSocket upgrade headers.

### Backend API Proxy Routes
The backend proxies the following sa-ai endpoints:
- `/api/price-history` - Fetches OHLCV candle data
- `/api/history` - Retrieves past analyses 
- `/api/watchlist` - Gets saved watchlist

These routes forward to the sa-ai service, allowing the frontend to call them through the backend consistently.

### Stripe Integration
- Ensure `STRIPE_SECRET_KEY` (backend) and `VITE_STRIPE_PUBLISHABLE_KEY` (frontend) are from the same Stripe account
- Build argument `API_BASE_URL` must be set correctly for frontend to initialize Stripe with proper origin
- Test keys format: `sk_test_...` for secret, `pk_test_...` for publishable

## Development

### Running Individual Services

**SA-Backend (Port 3040):**
```bash
cd stock-analyzer/sa-backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URL and JWT_SECRET
npm run dev
```

**SA-AI (Port 7040):**
```bash
cd stock-analyzer/sa-ai
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn src.api:app --reload --port 7040
```

**SA-Frontend (Port 6040):**
```bash
cd stock-analyzer/sa-frontend
npm install
npm run dev
```

**Agent Monitor Backend (Port 4040):**
```bash
cd agent-monitor/am-backend
npm install
cp .env.example .env
npm run dev
```

**Agent Monitor Frontend (Port 8040):**
```bash
cd agent-monitor/am-frontend
npm install
npm run dev
```

## Deployment

### AWS Lightsail

See `aws/README.md` for detailed deployment instructions to AWS Lightsail.

Quick deployment:
```bash
cd aws
./deploy-lightsail.sh <server-ip> <ssh-key-path>
```

## Environment Variables

### SA-Backend
- `MONGODB_URL`: MongoDB connection string
- `SA_AI_URL`: sa-ai service URL (default: http://sa-ai:8000 for Docker)
- `JWT_SECRET`: Secret key for JWT token signing
- `STRIPE_SECRET_KEY`: Stripe secret key for payment processing (test: `sk_test_...`)
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signing secret (optional for local dev)
- `PLATFORM_FEE_PERCENT`: Platform fee percentage (default: 20)

### SA-Frontend
- `VITE_API_BASE_URL`: Backend API base URL (passed to Docker build as `API_BASE_URL` arg)
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key (test: `pk_test_...`; passed to Docker build)

### SA-AI Backend
- `OPENROUTER_API_KEY`: Required for LLM API calls
- `OPENAI_MODEL`: Default model (default: openai/gpt-4o-mini)
- `LOG_LEVEL`: Logging level (default: INFO)
- `LOG_FILE`: Log file path

### Agent Monitor Backend
- `PORT`: Server port (default: 4040)
- `MONGODB_URL`: MongoDB connection string (default: mongodb://localhost:27017/am)
- `LOG_DIRS`: Log directories to watch (comma-separated, default: /logs)
- `CONFIG_DIR`: Directory containing agent-teams.yml (default: /app/config)
- `AGENT_TIMEOUT`: Seconds before agent considered inactive (default: 300)
- `RETENTION_DAYS`: Data retention period (default: 7)

## License

Proprietary
