# Cloud Deployment

This directory contains deployment configuration for deploying the Stock Analyzer AI system to cloud providers (AWS Lightsail or DigitalOcean).

## Prerequisites

### For DigitalOcean (Recommended)
- DigitalOcean Droplet with **2GB RAM minimum** (1GB not sufficient for parallel Docker builds)
- Ubuntu 22.04 or later
- SSH key configured for root or non-root user

### For AWS Lightsail
- AWS Lightsail instance (recommended: 2GB+ Memory, 2 vCPUs, 40 GB SSD)
- SSH key downloaded from Lightsail console

Docker and Docker Compose are installed automatically by the deployment script.

## Quick Start

### Deploy to DigitalOcean (Recommended)

```bash
cd cloud-deploy
./deploy-digitalocean.sh [server-ip] [user] [ssh-key-path]
```

**Default IP:** 192.241.157.146 (live instance)

Examples:
```bash
# Use default IP (live droplet)
./deploy-digitalocean.sh

# Custom IP, custom user
./deploy-digitalocean.sh 192.x.x.x root ~/.ssh/do-key

# With SSH key file
./deploy-digitalocean.sh 192.x.x.x root ~/.ssh/id_rsa
```

**Important:** Use at least 2GB RAM. 1GB will cause Docker builds to hang/timeout due to memory swapping.

### Deploy to AWS Lightsail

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

#### DigitalOcean Firewall

1. Go to DigitalOcean console → your Droplet → Networking tab
2. Add a firewall or configure the droplet's built-in firewall:
   - Allow **TCP: 22** (SSH)
   - Allow **TCP: 3040** (Stock Analyzer Backend with Socket.io)
   - Allow **TCP: 5040** (Stock Analyzer AI Service)
   - Allow **TCP: 4040** (Agent Monitor Backend)
   - Allow **TCP: 6040** (Stock Analyzer Frontend)
   - Allow **TCP: 8040** (Agent Monitor Frontend)
3. Set source to "All" (0.0.0.0/0)

#### AWS Lightsail Firewall

1. Go to Lightsail console → your instance → Networking tab
2. Under "Firewall", add rules for:
   - **TCP: 3040** (Stock Analyzer Backend with Socket.io)
   - **TCP: 5040** (Stock Analyzer AI Service)
   - **TCP: 4040** (Agent Monitor Backend)
   - **TCP: 6040** (Stock Analyzer Frontend)
   - **TCP: 8040** (Agent Monitor Frontend)
3. Set source to "All" (0.0.0.0/0)
4. Save

### 3. Setup HTTPS/SSL (Recommended for Production)

For secure HTTPS with Let's Encrypt:
```bash
cd cloud-deploy
./setup-https-digitalocean.sh <domain> <email@example.com>
```

This script:
- Obtains Let's Encrypt certificate for your domain
- Sets up nginx reverse proxy with SSL
- Configures WebSocket (WSS) support for Socket.io
- Sets up automatic certificate renewal

After setup, add firewall rules:
- **TCP: 80** (HTTP → HTTPS redirect)
- **TCP: 443** (HTTPS)

### 4. Access Services

**HTTP (development):**
- Stock Analyzer Frontend: http://<server-ip>:6040
- Stock Analyzer Backend: http://<server-ip>:3040/docs
- Stock Analyzer AI: http://<server-ip>:5040/docs
- Agent Monitor Frontend: http://<server-ip>:8040
- Agent Monitor Backend: http://<server-ip>:4040

**HTTPS (production with reverse proxy):**
- Stock Analyzer Frontend: https://<domain>
- Stock Analyzer Backend API: https://<domain>/api/*
- Socket.io: wss://<domain>/socket.io (auto-upgraded from WSS)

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

### Build Arguments

The `docker-compose.yml` passes build arguments to frontend services:

**sa-frontend:**
- `API_BASE_URL`: Backend API base URL (default: `https://gogreenerday.com`)
  - Set this to your domain/IP for the frontend to connect to the correct backend
  - For HTTPS deployment: use `https://your-domain.com`
  - For development: use `http://localhost:3040`
- `VITE_STRIPE_PUBLISHABLE_KEY`: Stripe publishable test key

Set these via environment variables:
```bash
export VITE_API_BASE_URL=https://your-domain.com
export VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_key
docker-compose build sa-frontend
```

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

### Real-time Chat Not Working

**Symptoms:** Expert sees "Waiting, tap to chat" but nothing happens when clicked, or user doesn't receive messages from expert.

**Causes & Fixes:**
1. **WebSocket Connection Failed**: Check nginx reverse proxy configuration includes WebSocket upgrade headers
   ```
   proxy_http_version 1.1;
   proxy_set_header Upgrade $http_upgrade;
   proxy_set_header Connection "Upgrade";
   ```
2. **Socket.io Connection Uses Wrong URL**: Verify `API_BASE_URL` build argument matches your domain
   - Frontend should connect to `wss://your-domain.com` (not `ws://localhost:3040`)
3. **CORS Issues**: Ensure nginx proxy includes proper headers:
   ```
   proxy_set_header X-Forwarded-Proto $scheme;
   ```

### Stripe Payment Errors (400 Bad Request)

**Symptoms:** Stripe payment element fails with "Failed to load payment manifest" or 400 errors.

**Causes & Fixes:**
1. **Key Mismatch**: Ensure `STRIPE_SECRET_KEY` (backend) matches `VITE_STRIPE_PUBLISHABLE_KEY` (frontend)
   - Both must be from the same Stripe account
   - Both must be test keys (`sk_test_...` and `pk_test_...`)
2. **API_BASE_URL Not Set**: Frontend build must include correct `API_BASE_URL`
   - This is required for Stripe to validate the origin

### Missing `/api/price-history` Endpoint

**Symptoms:** 404 error when loading stock price charts.

**Cause:** Backend must proxy sa-ai endpoints. Ensure sa-backend has routes for:
- `/api/price-history`
- `/api/history`
- `/api/watchlist`

These are forwarded to sa-ai service on port 5040.

### DigitalOcean (root user)

```bash
# Check Container Status
ssh root@<server-ip> "cd /root/agentic-ai && docker compose ps"

# View Logs
ssh root@<server-ip> "cd /root/agentic-ai && docker compose logs -f"

# Restart Services
ssh root@<server-ip> "cd /root/agentic-ai && docker compose restart"

# Rebuild Services
ssh root@<server-ip> "cd /root/agentic-ai && docker compose up --build -d"

# Restart specific service
ssh root@<server-ip> "cd /root/agentic-ai && docker compose restart sa-backend"
```

### AWS Lightsail (admin user)

```bash
# Check Container Status
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose ps"

# View Logs
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose logs -f"

# Restart Services
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose restart"

# Rebuild Services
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

### DigitalOcean
- Root user has full access (no sudo needed)
- SSH key file must have correct permissions: `chmod 600 key.pem`
- Consider creating non-root user for better security in production
- Droplet must have at least 2GB RAM for stable Docker builds

### AWS Lightsail
- SSH key file must have correct permissions: `chmod 600 key.pem`
- The deployment uses the `admin` user (not `ubuntu`)
- Docker commands run with sudo for proper permissions

### General
- Consider setting up nginx reverse proxy with SSL for production
- Use strong passwords for MongoDB and JWT secrets
- Enable firewall rules to restrict access by IP if possible
- Regularly update Docker images and OS packages

## Production Recommendations

1. **SSL/TLS**: Set up nginx reverse proxy with Let's Encrypt certificates
2. **Domain**: Use a custom domain instead of IP address
3. **Monitoring**: Set up log rotation and monitoring
4. **Backup**: Regular database backups (SQLite files)
5. **Updates**: Regular security updates for the OS and Docker images
