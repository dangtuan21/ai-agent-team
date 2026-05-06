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
- `VITE_API_BASE_URL`: Backend API base URL
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key (test: `pk_test_...`)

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
