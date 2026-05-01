# Agent Monitor Backend

Real-time agent monitoring service with log-based tracking.

## Features

- **Log-based monitoring**: Watches log files for agent status updates
- **Team discovery**: Loads team structure from YAML config files
- **Session tracking**: Tracks individual agent team executions
- **SSE real-time updates**: Server-Sent Events for live dashboard updates
- **MongoDB storage**: Persistent metrics and session history
- **TypeScript**: Fully typed for reliability

## Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Update .env with your configuration
```

## Environment Variables

```bash
PORT=4040                    # Update .env with your configuration
# PORT=4040
# MONGODB_URL=mongodb://localhost:27017/am
# LOG_DIRS=/logs
# CONFIG_DIR=/app/config
LOG_DIRS=/logs              # Log directories to watch (comma-separated)
CONFIG_DIR=./config         # Directory containing agent-teams.yml
AGENT_TIMEOUT=300           # Seconds before agent considered inactive
RETENTION_DAYS=7            # Data retention period
```

## Development

```bash
# Run with auto-reload
npm run dev

# Build for production
npm run build

# Run production build
npm start
```

## API Endpoints

- `GET /api/teams` - List all teams
- `GET /api/teams/:name/sessions` - List sessions for a team
- `GET /api/sessions/:id` - Get specific session
- `GET /api/sessions` - Get all sessions
- `GET /api/config` - Get monitoring configuration
- `GET /api/events` - SSE endpoint for real-time updates
- `GET /health` - Health check

## Log Format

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

## Team Config File

Example `config/agent-teams.yml`:

```yaml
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
