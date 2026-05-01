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
│                             Session Tracker (In-Memory)          │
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
- **In-Memory**: Sessions stored in-memory, re-parsed from logs on restart

## Components

### AM Backend (Node.js + TypeScript)
- **Log Watcher**: Monitors log directories for changes using chokidar
- **Log Parser**: Parses log lines using configurable regex patterns
- **Team Discovery**: Loads team structures from YAML config files
- **Session Tracker**: Aggregates agent statuses to derive session status (in-memory)
- **SSE Server**: Pushes real-time updates to connected clients
- **REST API**: Provides endpoints for teams, sessions, and configuration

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
    logPatterns:
      - name: "agent_status"
        pattern: '\d{2}:\d{2}:\d{2} \[(INFO|DEBUG)\] agent\.(\w+) .*? (\w+) \|'
        agentGroup: 2
        statusGroup: 3
        statusMapping:
          done: "done"
          Done: "done"
          running: "running"
          Running: "running"
          starting: "running"
          Starting: "running"
          error: "error"
          Error: "error"
          failed: "error"
          Failed: "error"
      - name: "session_id"
        pattern: 'session_id=([a-f0-9-]{36})'
        sessionGroup: 1
      - name: "orchestrator_query"
        pattern: '\d{2}:\d{2}:\d{2} \[INFO\] agent\.orchestrator .* Query received: ([^|]+)'
        queryGroup: 1
      - name: "orchestrator_spawning"
        pattern: '\d{2}:\d{2}:\d{2} \[INFO\] agent\.orchestrator .* for (\w+)'
        queryGroup: 1
```

### Log Format

Agents should log with the following elements:
- **session_id**: UUID (v4) to track individual executions
- **agent**: Agent name (optional, for status tracking)
- **status**: Agent status (optional, for status tracking)
- **query**: Query content (optional, for display)

**Example log line**:
```
05:00:09 [INFO] agent.orchestrator — Spawning 5 agents in parallel for AMD | session_id=cd743304-9e51-42c9-a055-8ec2a97bcb2f
```

**Status values**: `pending`, `running`, `done`, `timeout`, `error`

**Pattern matching**: Configure regex patterns in `agent-teams.yml` to extract session_id, agent, status, and query from log lines. The parser accumulates information across multiple pattern matches.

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

## Integration with SA-AI

To enable monitoring for SA-AI:

1. Add session_id generation to SA-AI orchestrator:
   ```python
   import uuid
   session_id = str(uuid.uuid4())
   ```

2. Log session_id in all agent messages:
   ```
   [INFO] agent.orchestrator — Query received: tell me about AMD | session_id=abc-123...
   [INFO] agent.market_data — Starting | session_id=abc-123...
   [INFO] agent.market_data — Done | session_id=abc-123...
   ```

3. Add team config file with log patterns (see Configuration section above)

4. Mount config and log directories in docker-compose.yml:
   ```yaml
   sa-ai:
     volumes:
       - sa-ai-logs:/app/logs
       - ./stock-analyzer/sa-ai/config:/app/config:ro

   am-backend:
     volumes:
       - sa-ai-logs:/logs:ro
       - ./agent-monitor/am-backend/src/config:/app/config:ro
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
