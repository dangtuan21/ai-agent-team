# DigitalOcean Deployment Analysis

## Current Setup

### Deployment Script: `deploy-digitalocean.sh`
**Status:** Ready, but needs minor fixes

**What it does:**
1. Tests SSH connection to DigitalOcean droplet
2. Installs Docker & Docker Compose (if not already installed)
3. Syncs project files via rsync (excludes node_modules, venv, .git, etc.)
4. Copies .env files securely
5. Builds all Docker containers
6. Runs health checks on all services
7. Reports service status

**Default Configuration:**
- **Server IP:** 192.241.157.146 (current live instance)
- **SSH User:** root
- **App Directory:** /root/agentic-ai
- **Network:** agentic-network (Docker bridge)

---

## Services Architecture

### Docker Compose Configuration
All services run in separate containers with shared network:

| Service | Port | Container | Tech Stack | Purpose |
|---------|------|-----------|-----------|---------|
| **nginx** | 80, 443 | nginx-proxy | Nginx Alpine | Reverse proxy + SSL/TLS |
| **sa-frontend** | 6040 | sa-frontend | React + Nginx | Stock Analyzer UI |
| **sa-backend** | 3040 | sa-backend | Fastify + Node.js | Stock Analyzer API + WebSocket |
| **sa-ai** | 5040 | sa-ai | FastAPI + Python | AI Agent Orchestration |
| **am-frontend** | 8040 | am-frontend | React + Nginx | Agent Monitor Dashboard |
| **am-backend** | 4040 | am-backend | Express + Node.js | Agent Monitor API |

---

## Issues Found & Fixes

### ⚠️ Issue 1: Port Mismatch in Health Check
**File:** `deploy-digitalocean.sh` (line 121)

**Problem:**
```bash
SA_AI=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:7040/docs"
```
Health check tries port **7040**, but Dockerfile exposes **5040**.

**Fix:**
```bash
SA_AI=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:5040/docs"
```

### ⚠️ Issue 2: sa-ai Port in Docker Compose
**File:** `cloud-deploy/docker-compose.yml` (line 57)

**Current (Correct):**
```yaml
sa-ai:
  ports:
    - "5040:5040"  # ✓ Matches Dockerfile EXPOSE 5040
```

**Status:** This is correct ✓

### ⚠️ Issue 3: README Documentation Inconsistency
**File:** `README.md` (lines 104-106)

**Current:**
```
Stock Analyzer AI: http://<server-ip>:5040/docs  ✓ Correct
```

**Status:** Already correct ✓

---

## Deployment Checklist

### Pre-Deployment
- [ ] SSH key prepared: `~/.ssh/do-key` or similar
- [ ] SSH key permissions: `chmod 600 ~/.ssh/do-key`
- [ ] DigitalOcean Droplet running (2GB RAM minimum recommended)
- [ ] Ubuntu 22.04+ OS
- [ ] All `.env` files configured locally:
  - `stock-analyzer/sa-backend/.env` with MONGODB_URL, JWT_SECRET, STRIPE_SECRET_KEY
  - `stock-analyzer/sa-ai/.env` with OPENROUTER_API_KEY
  - `agent-monitor/am-backend/.env` configured

### Deployment Command
```bash
cd cloud-deploy
chmod +x deploy-digitalocean.sh
./deploy-digitalocean.sh 192.241.157.146 root ~/.ssh/do-key
```

### Post-Deployment
- [ ] Verify all services running: Check http://192.241.157.146:6040
- [ ] Configure DigitalOcean firewall (TCP ports: 22, 80, 443, 3040, 5040, 4040, 6040, 8040)
- [ ] Setup SSL/TLS: `./setup-https-digitalocean.sh yourdomain.com your@email.com`
- [ ] Test HTTPS: https://yourdomain.com

---

## Service Verification After Deployment

### Check Container Status
```bash
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose ps"
```

### View Logs
```bash
# All services
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose logs -f"

# Specific service
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose logs -f sa-ai"
```

### Restart Services
```bash
# All services
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose restart"

# Specific service
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose restart sa-backend"
```

### Rebuild & Restart
```bash
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose up --build -d"
```

---

## Environment Variables Required

### stock-analyzer/sa-backend/.env
```env
MONGODB_URL=mongodb+srv://user:pass@cluster.mongodb.net/dbname
JWT_SECRET=your-super-secret-key-min-32-chars
STRIPE_SECRET_KEY=sk_test_xxxxxxxxxxxxx
PLATFORM_FEE_PERCENT=20
```

### stock-analyzer/sa-ai/.env
```env
OPENROUTER_API_KEY=sk-or-xxxxxxxxxxxxx
OPENAI_MODEL=openai/gpt-4o-mini
LOG_LEVEL=INFO
```

### agent-monitor/am-backend/.env
```env
PORT=4040
MONGODB_URL=mongodb+srv://user:pass@cluster.mongodb.net/dbname
LOG_DIRS=/logs
CONFIG_DIR=/app/config
```

---

## Network Architecture

```
Internet (80/443)
    ↓
┌─────────────────────┐
│   Nginx Container   │ (Reverse Proxy + SSL/TLS)
│   Port: 80, 443     │
└──────────┬──────────┘
           ↓
    ┌──────────────────────────────────────────┐
    │     Docker Bridge Network: agentic-network
    ├──────────────────────────────────────────┤
    │  ┌─────────────┐  ┌─────────────┐       │
    │  │sa-frontend  │  │ am-frontend │       │
    │  │   :6040     │  │   :8040     │       │
    │  └─────────────┘  └─────────────┘       │
    │         ↓                ↓               │
    │  ┌─────────────┐  ┌─────────────┐       │
    │  │ sa-backend  │  │ am-backend  │       │
    │  │   :3040     │  │   :4040     │       │
    │  └──────┬──────┘  └──────┬──────┘       │
    │         └────────┬───────┘              │
    │              ↓                          │
    │         ┌─────────────┐               │
    │         │   sa-ai     │               │
    │         │   :5040     │               │
    │         └─────────────┘               │
    └──────────────────────────────────────────┘
```

---

## Firewall Configuration (DigitalOcean)

### Required Rules
| Protocol | Port | Source | Purpose |
|----------|------|--------|---------|
| TCP | 22 | Your IP | SSH |
| TCP | 80 | 0.0.0.0/0 | HTTP (auto-redirect to HTTPS) |
| TCP | 443 | 0.0.0.0/0 | HTTPS (secure) |
| TCP | 3040 | 0.0.0.0/0 | Stock Analyzer Backend |
| TCP | 5040 | 0.0.0.0/0 | Stock Analyzer AI |
| TCP | 4040 | 0.0.0.0/0 | Agent Monitor Backend |
| TCP | 6040 | 0.0.0.0/0 | Stock Analyzer Frontend |
| TCP | 8040 | 0.0.0.0/0 | Agent Monitor Frontend |

### Setup via DigitalOcean UI
1. Dashboard → Networking → Firewalls
2. Create firewall → Select droplet
3. Add above rules
4. Apply

---

## HTTPS/SSL Setup

### One-Command Setup
```bash
cd cloud-deploy
chmod +x setup-https-digitalocean.sh
./setup-https-digitalocean.sh yourdomain.com your@email.com
```

**What it does:**
- Obtains Let's Encrypt certificate
- Configures nginx with SSL
- Enables auto-renewal via certbot
- Redirects HTTP → HTTPS
- Configures WebSocket (wss://) for Socket.io

### Verify SSL
```bash
curl -v https://yourdomain.com
# Should show certificate details
```

---

## Compression Feature Integration

The new compression feature (added in this session) is automatically included:

### Code Changes Deployed
- `stock-analyzer/sa-ai/src/compression/headroom_manager.py` (NEW)
- `stock-analyzer/sa-ai/src/api.py` (UPDATED - accepts `compression_enabled` param)
- `stock-analyzer/sa-ai/src/agents/orchestrator.py` (UPDATED - uses compression)
- `stock-analyzer/sa-backend/src/services/ai.service.ts` (UPDATED - passes param)

### Test Compression on Deployed Server
```bash
curl -X POST http://192.241.157.146:3040/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "query": "Buy AAPL?",
    "compression_enabled": true
  }' | jq '.compression'
```

---

## Troubleshooting

### Containers Won't Start
**Check logs:**
```bash
ssh root@192.241.157.146 "cd /root/agentic-ai && docker compose logs"
```

**Common issues:**
1. Missing .env files → Copy them to server
2. Port conflicts → Check `docker ps` for bound ports
3. Build failures → Check Docker build logs

### Services Starting but Health Checks Fail
**Symptoms:** Services running but can't reach them

**Fixes:**
1. Check firewall rules (DigitalOcean console)
2. Check droplet can reach itself: `ssh ... "curl http://localhost:6040"`
3. Check Docker network: `ssh ... "docker network ls && docker inspect agentic-network"`

### SSL Certificate Issues
**Check cert status:**
```bash
ssh root@192.241.157.146 "certbot certificates"
```

**Renew manually:**
```bash
ssh root@192.241.157.146 "certbot renew"
```

---

## Next Steps

1. **Fix deploy script** (port 7040 → 5040)
2. **Prepare DigitalOcean droplet** (create if needed)
3. **Configure .env files** (with real API keys)
4. **Run deployment script**
5. **Configure firewall**
6. **Setup SSL/HTTPS** (recommended for production)
7. **Test all endpoints**
