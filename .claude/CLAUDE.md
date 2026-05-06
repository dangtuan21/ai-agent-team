# AI Agent Team - Multi-Agent Stock Analysis System

This is a sophisticated multi-agent AI system for stock analysis with expert consultation features. The system consists of two main components: Stock Analyzer and Agent Monitor.

## 📋 Overview

**Agentic AI - Stock Analyzer**: A full-stack application with AI-powered stock analysis plus an **Expert Marketplace** that connects users with human analysts for real-time chat — with optional hourly paid sessions.

**Agent Monitor**: A generic, transparent agent monitoring system that tracks AI agent teams in real-time through log file observation without requiring any modifications to the agents themselves.

### Quick Example Query
_"What price should I buy AAPL at?"_ → Buy zone, stop-loss, price target, key reasons.

## 🏗️ System Architecture

### Stock Analyzer Services
```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  sa-frontend │────▶│  sa-backend  │────▶│    sa-ai     │
│  React SPA   │     │  Fastify API │     │  Python AI   │
│  Port 6040   │     │  Port 3040   │     │  Port 7040   │
└──────────────┘     └──────────────┘     └──────────────┘
                          │                       │
                          ▼                       ▼
                    ┌──────────────┐     ┌─────────────────┐
                    │   MongoDB    │     │ 5 AI Agents     │
                    │   Database   │     │ (Parallel)      │
                    └──────────────┘     └─────────────────┘
```

### Agent Monitor Services
```
┌──────────────┐     ┌──────────────┐
│am-frontend   │────▶│  am-backend  │
│React Dashboard│    │  Express API │
│Port 8040     │     │  Port 4040   │
└──────────────┘     └──────────────┘
                          │
                          ▼          File Watching
                    ┌──────────────┐    ╱
                    │ Agent Logs   │───╱
                    │ (Read-Only)  │
                    └──────────────┘
```

## 🚀 Services Breakdown

### Stock Analyzer Component
| Service | Tech Stack | Port | Description |
|---------|------------|------|-------------|
| **sa-frontend** | React 18, TypeScript, Vite, Tailwind CSS | 6040 | 4-column resizable dashboard, expert chat interface |
| **sa-backend** | Fastify (Node.js), TypeScript, Socket.IO, MongoDB | 3040 | Authentication, expert management, AI proxy, real-time signaling |
| **sa-ai** | Python 3.11+, FastAPI, OpenRouter | 7040 | Multi-agent AI stock analysis orchestration |

### Agent Monitor Component
| Service | Tech Stack | Port | Description |
|---------|------------|------|-------------|
| **am-frontend** | React, TypeScript, Vite, Tailwind CSS | 8040 | Real-time agent activity dashboard |
| **am-backend** | Node.js, Express, TypeScript, MongoDB | 4040 | Log file monitoring, session tracking, SSE events |

## 🎯 Key Features

### AI Stock Analysis Pipeline
5 specialized AI agents running in parallel:

1. **Market Data Agent** - Current price, volume, price history
2. **Technical Agent** - RSI, MACD, moving averages, support/resistance levels
3. **Fundamental Agent** - P/E ratio, EPS, market cap, 52-week range
4. **Sentiment Agent** - News articles, analyst ratings, sentiment scoring
5. **Risk Agent** - Volatility, entry zone, stop-loss levels

**Orchestrator** synthesizes all inputs into a final recommendation.

### Expert Marketplace
- **Real-time Expert Chat**: Users can request live sessions with human analysts
- **Pricing Modes**: Experts can offer free or hourly-rate sessions
- **Stripe Payments**: Real credit card processing via Stripe PaymentIntents (test mode: `pk_test_...`/`sk_test_...`)
- **Session Timer**: Tracks elapsed time with extension options
- **Payment Flow**: User says "yes" to pay → Stripe PaymentElement appears → card entered once → `confirmPayment` charges instantly → backend verifies via Stripe API
- **Rating System**: Post-session feedback and ratings
- **Socket.IO Integration**: Real-time chat with expert availability status

### Agent Monitor
- **Zero Coupling**: Agents have NO knowledge of the monitoring system
- **Generic Design**: Works with any agent system via YAML configuration
- **Transparent Monitoring**: Passive monitoring through log files only
- **Session-Aware Tracking**: Tracks individual executions with session IDs
- **Real-time Updates**: SSE-based live dashboard updates

## 🛠️ Development Setup

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local development)
- Python 3.11+ (for local development)
- MongoDB connection string
- OpenRouter API key for sa-ai service

### Running with Docker (Recommended)
```bash
# Clone and navigate to project root
cd /Users/tuandang/Documents/Claude/Projects/ai-agent-team

# Configure environment variables
# See .env.example files in each service directory

# Start all services
docker-compose up --build
```

### Access URLs with Docker
- Stock Analyzer Frontend: http://localhost:6040
- Stock Analyzer Backend API: http://localhost:3040/docs
- Stock Analyzer AI Service: http://localhost:7040
- Agent Monitor Frontend: http://localhost:8040
- Agent Monitor Backend API: http://localhost:4040
- Agent Monitor SSE: http://localhost:4040/api/events

### Running Services Individually

#### Stock Analyzer Backend (Port 3040)
```bash
cd stock-analyzer/sa-backend
npm install
cp .env.example .env  # Edit with MONGODB_URL and JWT_SECRET
npm run dev
```

#### Stock Analyzer AI (Port 7040)
```bash
cd stock-analyzer/sa-ai
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn src.api:app --reload --port 7040
```

#### Stock Analyzer Frontend (Port 6040)
```bash
cd stock-analyzer/sa-frontend
npm install
npm run dev
```

#### Agent Monitor Backend (Port 4040)
```bash
cd agent-monitor/am-backend
npm install
cp .env.example .env
npm run dev
```

#### Agent Monitor Frontend (Port 8040)
```bash
cd agent-monitor/am-frontend
npm install
npm run dev
```

## 🗂️ Project Structure
```
agentic-ai/
├── stock-analyzer/
│   ├── sa-backend/      # Node.js/TypeScript + Fastify backend
│   │   ├── src/
│   │   │   ├── server.ts        # Fastify bootstrap
│   │   │   ├── socket.ts        # Socket.IO handler
│   │   │   ├── routes/          # API endpoints
│   │   │   ├── services/        # Business logic
│   │   │   ├── schemas/         # Data validation schemas
│   │   │   ├── models/          # MongoDB models
│   │   │   └── types/           # TypeScript types
│   ├── sa-ai/           # Python/FastAPI AI service
│   │   ├── src/
│   │   │   ├── api.py           # FastAPI app + endpoints
│   │   │   ├── agents/          # 5 specialized AI agents
│   │   │   ├── core/            # Model router, agent runner
│   │   │   └── mcp_servers/     # Stock data, calculator tools
│   └── sa-frontend/     # React frontend
│       ├── src/
│       │   ├── pages/           # Landing, UserChat, ExpertChat
│       │   ├── components/      # ChatPanel, ExpertsSelectionModal
│       │   ├── contexts/        # AuthContext
│       │   ├── hooks/           # useChatHistory, useTheme
│       │   └── services/        # Socket service
├── agent-monitor/
│   ├── am-backend/      # Node.js/TypeScript monitoring backend
│   └── am-frontend/     # React monitoring dashboard
├── cloud-deploy/        # AWS Lightsail deployment
├── docker-compose.yml   # Local development
└── .claude/             # Claude Code configuration
```

## 🔑 Environment Variables

### Stock Analyzer Backend (sa-backend)
- `MONGODB_URL`: MongoDB connection string
- `SA_AI_URL`: sa-ai service URL (default: http://sa-ai:8000 for Docker)
- `JWT_SECRET`: Secret key for JWT token signing
- `STRIPE_SECRET_KEY`: Stripe secret key for payment processing
- `PLATFORM_FEE_PERCENT`: Platform fee percentage (default: 20)

### Stock Analyzer Frontend (sa-frontend)
- `VITE_API_BASE_URL`: Backend API base URL
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key for secure card entry

### Stock Analyzer AI (sa-ai)
- `OPENROUTER_API_KEY`: Required for LLM API calls
- `OPENAI_MODEL`: Default model (default: openai/gpt-4o-mini)
- `LOG_LEVEL`: Logging level (default: INFO)
- `LOG_FILE`: Log file path

### Agent Monitor Backend (am-backend)
- `PORT`: Server port (default: 4040)
- `MONGODB_URL`: MongoDB connection string
- `LOG_DIRS`: Log directories to watch (comma-separated, default: /logs)
- `CONFIG_DIR`: Directory containing agent-teams.yml (default: /app/config)
- `AGENT_TIMEOUT`: Seconds before agent considered inactive (default: 300)
- `RETENTION_DAYS`: Data retention period (default: 7)

## 🌐 API Endpoints

### Stock Analyzer Backend (Port 3040)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/register` | POST | Register (Member or Expert) |
| `/api/auth/login` | POST | Login, returns JWT |
| `/api/auth/me` | GET | Current user info |
| `/api/expert/workstatus` | GET/PUT | Get/set expert work status |
| `/api/expert/all` | GET | List all experts |
| `/api/expert/pricerates` | GET/PUT | Get/set pricing modes |
| `/api/ai/analyze` | POST | Proxy AI analysis to sa-ai |
| `/api/payment/setup` | POST | Setup payment method via Stripe |
| `/api/payment/methods` | GET | Check if user has payment method |
| `/api/payment/webhook` | POST | Stripe webhook events |

### Stock Analyzer AI (Port 7040)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/analyze` | POST | Full multi-agent stock analysis |
| `/api/price-history` | GET | OHLCV candle data |
| `/api/history` | GET | Past analyses from memory |
| `/api/watchlist` | GET | Saved watchlist from memory |

### Agent Monitor Backend (Port 4040)
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/teams` | GET | List all teams |
| `/api/teams/:name/sessions` | GET | List sessions for a team |
| `/api/sessions/:id` | GET | Get specific session |
| `/api/sessions` | GET | Get all sessions |
| `/api/config` | GET | Get monitoring configuration |
| `/api/events` | GET | SSE endpoint for real-time updates |
| `/health` | GET | Health check |

## ☁️ Deployment

### AWS Lightsail Deployment
```bash
cd cloud-deploy
./deploy-lightsail.sh <server-ip> <ssh-key-path>
```

**Required Ports to Open:**
- TCP: 3040 (Stock Analyzer Backend with Socket.io)
- TCP: 5040 (Stock Analyzer AI Service)
- TCP: 4040 (Agent Monitor Backend)
- TCP: 6040 (Stock Analyzer Frontend)
- TCP: 8040 (Agent Monitor Frontend)

## 🧪 Testing & Monitoring

### Agent Monitor Configuration
To enable monitoring for SA-AI:

1. Add session_id generation to SA-AI orchestrator
2. Log session_id in all agent messages
3. Add team config file with log patterns (`agent-teams.yml`)
4. Mount config and log directories in docker-compose.yml

**Example log line:**
```
05:00:09 [INFO] agent.orchestrator — Spawning 5 agents in parallel for AMD | session_id=cd743304-9e51-42c9-a055-8ec2a97bcb2f
```

**Session Status Aggregation:**
- **processing**: Any agent is running
- **waiting**: All agents are pending
- **completed**: All agents are done
- **error**: Any agent has an error

## 🔄 Development Workflow

### Standard Workflow
1. Make changes to specific service
2. Test locally with `npm run dev` or `uvicorn`
3. Update docker-compose.yml if needed
4. Run `docker-compose up --build` to test integration
5. Deploy to AWS Lightsail for staging/production

### Code Quality
- TypeScript strict mode enabled for all Node.js services
- ESLint and Prettier configuration in place
- Python type hints and mypy for sa-ai service
- Husky pre-commit hooks for code quality

## 🐛 Troubleshooting

### Common Issues

**Container name conflict error:**
```bash
docker-compose down && docker-compose up --build
```

**Port already in use:**
Modify port mappings in `docker-compose.yml` if ports 6040, 3040, 7040, 4040, or 8040 are already in use.

**Docker Build Issues:**
```bash
docker system prune -a  # Clean Docker cache
docker-compose build --no-cache
```

**MongoDB Connection Issues:**
- Verify MONGODB_URL in .env files
- Check MongoDB service is running
- Ensure correct network configuration in docker-compose

## 📈 Future Enhancements

### Planned Features
1. **Advanced Analytics**: More technical indicators and predictive models
2. **Portfolio Management**: Portfolio tracking and rebalancing suggestions
3. **Multi-Platform Support**: Mobile apps and desktop applications
4. **Advanced Expert Features**: Video calls, screen sharing, document sharing
5. **Enterprise Features**: Team collaboration, compliance reporting

### Technical Improvements
1. **Microservices Enhancement**: Service mesh with Istio
2. **Event Sourcing**: CQRS pattern for better scalability
3. **Real-time Data Pipeline**: Kafka/Redis for real-time data processing
4. **ML Model Serving**: Dedicated model inference service
5. **Advanced Monitoring**: Prometheus/Grafana integration

## 📚 Resources

- **Main Documentation**: See individual service README.md files
- **API Documentation**: Available at `/docs` endpoints for FastAPI/Fastify services
- **Docker Configuration**: `docker-compose.yml` for service orchestration
- **Deployment Scripts**: `cloud-deploy/` for AWS Lightsail deployment

## 📄 License

Proprietary

---

*Last Updated: 2026-05-05*
*Source: Compiled from all README.md files in the project*