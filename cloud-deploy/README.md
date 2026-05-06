# AWS Deployment

This directory contains deployment configuration for deploying the Stock Analyzer AI system to AWS Lightsail.

## Prerequisites

- AWS Lightsail instance (recommended: 1 GB Memory, 2 vCPUs, 40 GB SSD)
- SSH key downloaded from Lightsail console
- Docker and Docker Compose installed on the server (handled by deployment script)

## Quick Start

### 1. Deploy to AWS Lightsail

```bash
cd cloud-deploy
./deploy-lightsail.sh <server-ip> <ssh-key-path>
```

Example:
```bash
./deploy-lightsail.sh 44.200.36.100 LightsailDefaultKey-us-east-1.pem
```

The deployment script automatically sets the production API URL for the frontend.

### 2. Configure Firewall

After deployment, you must open the required ports in the Lightsail console:

1. Go to Lightsail console → your instance → Networking tab
2. Under "Firewall", add rules for:
   - **TCP: 3040** (Stock Analyzer Backend with Socket.io)
   - **TCP: 5040** (Stock Analyzer AI Service)
   - **TCP: 4040** (Agent Monitor Backend)
   - **TCP: 6040** (Stock Analyzer Frontend)
   - **TCP: 8040** (Agent Monitor Frontend)
3. Set source to "All" (0.0.0.0/0)
4. Save

### 3. Access Services

- Stock Analyzer Frontend: http://<server-ip>:6040
- Stock Analyzer Backend: http://<server-ip>:3040/docs
- Stock Analyzer AI: http://<server-ip>:5040/docs
- Agent Monitor Frontend: http://<server-ip>:8040
- Agent Monitor Backend: http://<server-ip>:4040

## Deployment Script

The `deploy-lightsail.sh` script automates the deployment process:

- Installs Docker and Docker Compose on the server
- Copies source code to the server
- Uploads docker-compose.yml
- Builds and starts all containers
- Verifies container status

## Docker Compose

The `docker-compose.yml` file defines 5 services:

| Service | Port | Description |
|---------|------|-------------|
| sa-backend | 3040 | Stock Analyzer Node.js backend (Fastify with Socket.io) |
| sa-ai | 5040 | Stock Analyzer Python backend (FastAPI) |
| sa-frontend | 6040 | Stock Analyzer React frontend (nginx) |
| am-frontend | 8040 | Agent Monitor React frontend (nginx) |
| am-backend | 4040 | Agent Monitor Node.js backend (Express) |

All services run on the `agentic-network` Docker network and share a volume for sa-ai logs.

## Environment Variables

Required environment variables are in the `.env` files:

- `stock-analyzer/sa-backend/.env`:
  - `MONGODB_URL` - MongoDB connection string
  - `JWT_SECRET` - JWT secret for authentication
  - `SA_AI_URL` - URL to sa-ai service (http://sa-ai:5040)
  - `STRIPE_SECRET_KEY` - Stripe secret key for payments (`sk_test_...`)
  - `PLATFORM_FEE_PERCENT` - Platform fee percentage (default: 20)

- `stock-analyzer/sa-ai/.env`:
  - `OPENROUTER_API_KEY` - Required for LLM API calls
  - `OPENAI_MODEL` - Default: openai/gpt-4o-mini
  - `LOG_LEVEL` - Default: INFO
  - `LOG_FILE` - Set to /app/logs/sa-ai.log by docker-compose

- `stock-analyzer/sa-frontend/.env`:
  - `VITE_STRIPE_PUBLISHABLE_KEY` - Stripe publishable key (`pk_test_...`)

- `agent-monitor/am-backend/.env`:
  - `PORT` - Default: 4040
  - `LOG_DIRS` - Set to /logs by docker-compose
  - `CONFIG_DIR` - Set to /app/config by docker-compose

## Troubleshooting

### Check Container Status

```bash
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose ps"
```

### View Logs

```bash
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose logs -f"
```

### Restart Services

```bash
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose restart"
```

### Rebuild Services

```bash
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose up --build -d"
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    AWS Lightsail                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │ sa-frontend │  │   sa-backend│  │am-frontend  │    │
│  │   (nginx)   │  │  (Fastify)  │  │   (nginx)   │    │
│  │    :6040    │  │    :3040    │  │    :8040    │    │
│  └─────────────┘  └─────────────┘  └─────────────┘    │
│         │                │                │           │
│         └────────────────┼────────────────┘           │
│                          │                              │
│                   ┌─────────────┐                      │
│                   │   sa-ai     │                      │
│                   │  (FastAPI)  │                      │
│                   │    :5040    │                      │
│                   └─────────────┘                      │
│                          │                              │
│                   ┌─────────────┐                      │
│                   │am-backend   │                      │
│                   │  (Express)  │                      │
│                   │    :4040    │                      │
│                   └─────────────┘                      │
│                                                          │
│  Shared volume: sa-ai-logs (for agent monitoring)      │
│  Network: agentic-network (Docker bridge)              │
└─────────────────────────────────────────────────────────┘
```

## Security Notes

- SSH key file must have correct permissions: `chmod 600 key.pem`
- The deployment uses the `admin` user (not `ubuntu`)
- Docker commands run with sudo for proper permissions
- Consider setting up nginx reverse proxy with SSL for production

## Production Recommendations

1. **SSL/TLS**: Set up nginx reverse proxy with Let's Encrypt certificates
2. **Domain**: Use a custom domain instead of IP address
3. **Monitoring**: Set up log rotation and monitoring
4. **Backup**: Regular database backups (SQLite files)
5. **Updates**: Regular security updates for the OS and Docker images
