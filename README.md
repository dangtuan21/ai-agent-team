# Agentic AI - Stock Analyzer

A multi-agent AI system for stock analysis with expert consultation features.

## Overview

This system consists of:
- **SA-AI Backend**: Python/FastAPI backend that orchestrates 5 specialist AI agents for stock analysis
- **SA-Frontend**: React frontend for stock analysis with chat interface
- **Agent Monitor Backend**: Node.js/TypeScript backend for generic agent performance monitoring
- **Agent Monitor Frontend**: React dashboard for real-time agent activity monitoring

## Quick Start

### Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (for local development without Docker)
- Python 3.11+ (for local development without Docker)
- OpenRouter API key for SA-AI backend

### Running with Docker (Recommended)

1. Clone the repository and navigate to the project root
2. Configure environment variables:
   - Create `stock-analyzer/sa-ai/.env` with:
     ```
     OPENROUTER_API_KEY=your_api_key_here
     OPENAI_MODEL=openai/gpt-4o-mini
     LOG_LEVEL=INFO
     LOG_FILE=/app/logs/sa-ai.log
     ```
   - Create `agent-monitor/am-backend/.env` with:
     ```
     PORT=4040
     MONGODB_URL=mongodb://localhost:27017/am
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
   - Stock Analyzer Backend API: http://localhost:5040/docs
   - Agent Monitor Frontend: http://localhost:8040
   - Agent Monitor Backend API: http://localhost:4040
   - Agent Monitor SSE: http://localhost:4040/api/events
   - MongoDB: mongodb://localhost:27017

### Troubleshooting

**Container name conflict error:**
If you see "Conflict. The container name is already in use", remove existing containers:
```bash
docker-compose down -v
docker-compose up --build
```

**Port already in use:**
If ports 6040, 5040, 4040, 8040, or 27017 are already in use, modify the port mappings in `docker-compose.yml`.

## Features

### Stock Analysis

- Multi-agent AI analysis (Market Data, Technical, Fundamental, Sentiment, Risk agents)
- Real-time stock data and charts
- Watchlist management
- Natural language queries about stocks
- **Chat Session Persistence**: Chat history is automatically saved to localStorage and restored on page refresh

### Expert Tagging (New)

Chat with human experts for personalized advice. Features:
- **Expert Selection**: Choose from online experts with ratings and specializations
- **Session Duration**: Select 10/15/30 minute sessions
- **Payment Escrow**: Payment held until you're satisfied
- **Session Timer**: Real-time countdown with extension options
- **Rating System**: Rate your experience after each session
- **Pay Decision**: Choose to pay or refund based on satisfaction

**How to use:**
1. Click the purple "Tag an Expert" button in the chat panel
2. Select an expert from the list
3. Choose session duration
4. Authorize payment (held in escrow)
5. Chat with the expert during the session
6. Rate and decide on payment when session ends

## Project Structure

```
agentic-ai/
├── stock-analyzer/
│   ├── sa-ai/          # Python/FastAPI backend
│   └── sa-frontend/     # React frontend
├── agent-monitor/
│   ├── am-backend/     # Node.js/TypeScript backend
│   └── am-frontend/    # React dashboard
├── aws/                # AWS Lightsail deployment
└── docker-compose.yml  # Local development
```

## Development

### Running Individual Services

**SA-AI Backend:**
```bash
cd stock-analyzer/sa-ai
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn api:app --reload --port 5040
```

**SA-Frontend:**
```bash
cd stock-analyzer/sa-frontend
npm install
npm run dev
```

**Agent Monitor Backend:**
```bash
cd agent-monitor/am-backend
npm install
cp .env.example .env
npm run dev
```

**Agent Monitor Frontend:**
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
