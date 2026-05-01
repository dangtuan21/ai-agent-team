# Agent Monitor

A generic, transparent agent monitoring system that tracks AI agent teams in real-time through log file observation.

## Overview

Agent Monitor (`am-backend` + `am-frontend`) provides real-time visibility into AI agent team executions without requiring any modifications to the agents themselves. It passively monitors log files, infers team structures from configuration, and aggregates session statuses for dashboard visualization.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                  Agent Monitor (Transparent)                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Agents (sa-ai)  →  Log Files  →  Log Watcher  →  Parser       │
│                                   ↓                              │
│                             Team Discovery                       │
│                                   ↓                              │
│                             Session Tracker                      │
│                                   ↓                              │
│                             MongoDB Storage                      │
│                                   ↓                              │
│                             SSE Server                           │
│                                   ↓                              │
│                             Frontend Dashboard                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Features

- **Zero Coupling**: Agents have NO knowledge of the monitoring system
- **Generic**: Works with any agent system via YAML configuration
- **Transparent**: Passive monitoring through log files
- **Session-Aware**: Tracks individual executions with session IDs
- **Real-time**: SSE-based live updates
- **Persistent**: MongoDB storage for metrics and history

## Components

### AM Backend (Node.js + TypeScript)
- **Log Watcher**: Monitors log directories for changes using chokidar
- **Log Parser**: Parses JSON and regex-based log formats
- **Team Discovery**: Loads team structures from YAML config files
- **Session Tracker**: Aggregates agent statuses to derive session status
- **SSE Server**: Pushes real-time updates to connected clients
- **REST API**: Provides endpoints for teams, sessions, and metrics
- **MongoDB**: Stores session history and metrics

### AM Frontend (React + Vite + TypeScript)
- **Dashboard**: Team/session hierarchy with expandable cards
- **Session Cards**: Displays session status, agent grid, timing
- **SSE Client**: EventSource for real-time updates
- **Tailwind CSS**: Modern, responsive UI

## Setup

### Prerequisites
- Node.js 18+
- MongoDB 7+
- Docker (optional)

### Backend Setup

```bash
cd agent-monitor/am-backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Update .env with your configuration
# PORT=4040
# MONGODB_URL=mongodb://localhost:27017/am
# LOG_DIRS=/logs
# CONFIG_DIR=/app/config
```

### Frontend Setup

```bash
cd agent-monitor/am-frontend

# Install dependencies
npm install

# Run development server
npm run dev
```

### Docker Setup

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f am-backend

# Stop services
docker-compose down
```

## Configuration

### Team Configuration

Create a YAML file defining your agent team structure:

```yaml
# config/agent-teams.yml
agent_teams:
  sa-ai:
    name: "sa-ai"
    orchestrator: "orchestrator"
    agents:
      - name: "market_data"
      - name: "technical"
      - name: "fundamental"
      - name: "sentiment"
      - name: "risk"
```

### Log Format

Agents should log in JSON format:

```json
{
  "timestamp": "2024-04-30T22:00:00.000Z",
  "level": "INFO",
  "team": "sa-ai",
  "session_id": "abc-123-def-456",
  "agent": "market_data",
  "status": "running",
  "message": "Starting analysis"
}
```

**Status values**: `pending`, `running`, `done`, `timeout`, `error`

## API Endpoints

- `GET /api/teams` - List all teams
- `GET /api/teams/:name/sessions` - List sessions for a team
- `GET /api/sessions/:id` - Get specific session
- `GET /api/sessions` - Get all sessions
- `GET /api/config` - Get monitoring configuration
- `GET /api/events` - SSE endpoint for real-time updates
- `GET /health` - Health check

## Session Status Aggregation

The monitor derives session status from individual agent statuses:

- **processing**: Any agent is running
- **waiting**: All agents are pending
- **completed**: All agents are done
- **error**: Any agent has an error

## Access URLs

- **Frontend**: http://localhost:8040
- **Backend API**: http://localhost:4040
- **SSE Events**: http://localhost:4040/api/events
- **MongoDB**: mongodb://localhost:27017

## Integration with SA-AI

To enable monitoring for SA-AI:

1. Add team config file to SA-AI:
   ```bash
   # stock-analyzer/sa-ai/config/agent-team.yml
   agent_teams:
     sa-ai:
       name: "sa-ai"
       orchestrator: "orchestrator"
       agents:
         - name: "market_data"
         - name: "technical"
         - name: "fundamental"
         - name: "sentiment"
         - name: "risk"
   ```

2. (Optional) Add session_id and structured logging to SA-AI for enhanced tracking

3. Mount the config directory in docker-compose.yml:
   ```yaml
   sa-ai:
     volumes:
       - ./stock-analyzer/sa-ai/config:/app/config:ro
   ```

## Development

### Backend

```bash
cd agent-monitor/am-backend
npm run dev  # Development with auto-reload
npm run build  # Production build
npm start  # Run production build
```

### Frontend

```bash
cd agent-monitor/am-frontend
npm run dev  # Development server
npm run build  # Production build
npm run preview  # Preview production build
```

## Tech Stack

**Backend:**
- Node.js + Express
- TypeScript
- MongoDB (Mongoose)
- chokidar (file watching)
- SSE (Server-Sent Events)
- js-yaml (config parsing)

**Frontend:**
- React + Vite
- TypeScript
- Tailwind CSS
- Lucide React (icons)
- Recharts (charts)
- EventSource (SSE client)

## License

Proprietary
