# DigitalOcean Deployment Guide

Quick step-by-step guide to deploy the AI Agent Team to DigitalOcean.

## Prerequisites

### On Your Local Machine
- [ ] Git repository cloned
- [ ] SSH key generated: `ssh-keygen -t rsa -b 4096 -f ~/.ssh/do-key`
- [ ] Set permissions: `chmod 600 ~/.ssh/do-key`
- [ ] All `.env` files configured with API keys:
  - `stock-analyzer/sa-backend/.env`
  - `stock-analyzer/sa-ai/.env`
  - `agent-monitor/am-backend/.env`

### On DigitalOcean
- [ ] Account created at [digitalocean.com](https://digitalocean.com)
- [ ] Droplet created:
  - **Size:** 2GB RAM / 1 vCPU (minimum)
  - **OS:** Ubuntu 22.04 LTS
  - **SSH Key:** Upload your `do-key.pub`
  - **Region:** Choose closest to users
- [ ] Droplet IP address noted: `xxx.xxx.xxx.xxx`

---

## Step 1: Prepare SSH Key

```bash
# Generate if you don't have one
ssh-keygen -t rsa -b 4096 -f ~/.ssh/do-key -N ""

# Verify key
cat ~/.ssh/do-key.pub
# Upload public key to DigitalOcean console during droplet creation
```

---

## Step 2: Verify SSH Connection

```bash
# Test SSH connection
ssh -i ~/.ssh/do-key root@YOUR_DO_IP

# If successful, you'll see the Ubuntu prompt
# Type 'exit' to disconnect
```

**Troubleshooting:**
- `Permission denied`: Check key permissions with `chmod 600 ~/.ssh/do-key`
- `Connection refused`: Verify droplet is running in DigitalOcean console
- `Host key verification`: Accept the prompt with `yes`

---

## Step 3: Configure Environment Variables

Update these files with your actual API keys:

### stock-analyzer/sa-backend/.env
```env
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/stock-analyzer
JWT_SECRET=your-32-character-secret-key-here-minimum
SA_AI_URL=http://sa-ai:5040
STRIPE_SECRET_KEY=sk_test_your_stripe_test_key
PLATFORM_FEE_PERCENT=20
```

### stock-analyzer/sa-ai/.env
```env
OPENROUTER_API_KEY=sk-or-your-openrouter-api-key
OPENAI_MODEL=openai/gpt-4o-mini
LOG_LEVEL=INFO
```

### agent-monitor/am-backend/.env
```env
MONGODB_URL=mongodb+srv://username:password@cluster.mongodb.net/agent-monitor
PORT=4040
```

---

## Step 4: Deploy to DigitalOcean

### Option A: Use Default IP (if deploying to the live instance)

```bash
cd /Users/tuandang/Documents/Claude/Projects/ai-agent-team/cloud-deploy
chmod +x deploy-digitalocean.sh
./deploy-digitalocean.sh
```

This uses the default IP: `192.241.157.146`

### Option B: Specify Custom IP

```bash
cd /Users/tuandang/Documents/Claude/Projects/ai-agent-team/cloud-deploy
chmod +x deploy-digitalocean.sh
./deploy-digitalocean.sh YOUR_DO_IP root ~/.ssh/do-key
```

**Example:**
```bash
./deploy-digitalocean.sh 192.0.2.1 root ~/.ssh/do-key
```

### What the Script Does

1. **Tests SSH** — Verifies connection to droplet
2. **Installs Docker** — If not already installed
3. **Syncs Code** — Copies project files (excludes node_modules, venv, .git)
4. **Copies .env Files** — Securely transfers environment files
5. **Builds Containers** — Runs `docker compose up -d --build`
6. **Health Checks** — Tests all service endpoints
7. **Reports Status** — Shows which services are running

**Estimated Time:** 5-15 minutes (depending on network speed and droplet specs)

---

## Step 5: Verify Deployment

### Check Service Status

```bash
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose ps"
```

Expected output:
```
CONTAINER ID   IMAGE                              PORTS                     NAMES
xxx            agentic-ai-nginx                   0.0.0.0:80->80/tcp        nginx-proxy
xxx            agentic-ai-sa-frontend             0.0.0.0:6040->80/tcp      sa-frontend
xxx            agentic-ai-sa-backend              0.0.0.0:3040->3040/tcp    sa-backend
xxx            agentic-ai-sa-ai                   0.0.0.0:5040->5040/tcp    sa-ai
xxx            agentic-ai-am-frontend             0.0.0.0:8040->80/tcp      am-frontend
xxx            agentic-ai-am-backend              0.0.0.0:4040->4040/tcp    am-backend
```

All should show `Up` status.

### Test Endpoints

From your local machine:
```bash
# Stock Analyzer Frontend
curl -I http://YOUR_DO_IP:6040
# Should return: HTTP/1.1 200 OK

# Stock Analyzer Backend
curl -I http://YOUR_DO_IP:3040/docs
# Should return: HTTP/1.1 200 OK

# Stock Analyzer AI
curl -I http://YOUR_DO_IP:5040/docs
# Should return: HTTP/1.1 200 OK

# Agent Monitor Frontend
curl -I http://YOUR_DO_IP:8040
# Should return: HTTP/1.1 200 OK

# Agent Monitor Backend
curl -I http://YOUR_DO_IP:4040/health
# Should return: HTTP/1.1 200 OK
```

---

## Step 6: Configure Firewall

### Via DigitalOcean Console

1. **Go to:** Networking → Firewalls
2. **Create new firewall** (or edit existing)
3. **Inbound rules:** Add these rules
   | Protocol | Port | Source |
   |----------|------|--------|
   | TCP | 22 | Your IP (or 0.0.0.0/0) |
   | TCP | 80 | 0.0.0.0/0 |
   | TCP | 443 | 0.0.0.0/0 |
   | TCP | 3040 | 0.0.0.0/0 |
   | TCP | 5040 | 0.0.0.0/0 |
   | TCP | 4040 | 0.0.0.0/0 |
   | TCP | 6040 | 0.0.0.0/0 |
   | TCP | 8040 | 0.0.0.0/0 |

4. **Outbound rules:** Allow all (default)
5. **Apply to droplet** → Select your droplet
6. **Create firewall**

### Or Via Command Line

```bash
doctl compute firewall create \
  --inbound-rules="protocol:tcp,ports:22,sources:addresses:YOUR_IP" \
  --inbound-rules="protocol:tcp,ports:80,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:443,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:3040,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:5040,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:4040,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:6040,sources:addresses:0.0.0.0/0,::/0" \
  --inbound-rules="protocol:tcp,ports:8040,sources:addresses:0.0.0.0/0,::/0" \
  agentic-ai-firewall
```

---

## Step 7: Access Your Services

Now your services are live!

### HTTP Access (during development)
- **Frontend:** http://YOUR_DO_IP:6040
- **Backend API Docs:** http://YOUR_DO_IP:3040/docs
- **AI Service Docs:** http://YOUR_DO_IP:5040/docs
- **Agent Monitor:** http://YOUR_DO_IP:8040

### HTTPS Setup (for production)

```bash
cd /Users/tuandang/Documents/Claude/Projects/ai-agent-team/cloud-deploy
chmod +x setup-https-digitalocean.sh
./setup-https-digitalocean.sh yourdomain.com your@email.com
```

Then access via:
- **Frontend:** https://yourdomain.com
- **Backend API:** https://yourdomain.com/api/*
- **WebSocket:** wss://yourdomain.com/socket.io

---

## Monitoring & Maintenance

### View Logs

```bash
# All services
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose logs -f"

# Specific service
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose logs -f sa-ai"
```

### Restart Services

```bash
# All services
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose restart"

# Specific service
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose restart sa-backend"
```

### Update Code

```bash
# Rebuild and restart all services
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose up --build -d"
```

### Check Disk Space

```bash
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "df -h"
```

### Check Memory Usage

```bash
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "free -h"
```

---

## Test Compression Feature

After deployment, test the new compression toggle:

```bash
# Without compression
curl -X POST http://YOUR_DO_IP:3040/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{"query":"Buy AAPL?","compression_enabled":false}' | jq .compression

# With compression
curl -X POST http://YOUR_DO_IP:3040/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{"query":"Buy AAPL?","compression_enabled":true}' | jq .compression
```

Expected compression output:
```json
{
  "total_original_tokens": 8520,
  "total_compressed_tokens": 1890,
  "total_savings_percent": 77.8,
  "by_agent": {
    "market_data": 78.2,
    "technical": 76.5,
    "fundamental": 79.1,
    "sentiment": 75.3,
    "risk": 79.8
  }
}
```

---

## Troubleshooting

### Deployment Fails with "SSH connection failed"
- Verify SSH key: `ls -la ~/.ssh/do-key`
- Check permissions: `chmod 600 ~/.ssh/do-key`
- Test connection: `ssh -i ~/.ssh/do-key root@YOUR_DO_IP echo "Connected"`

### Containers won't start / crashing
```bash
# Check logs
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "cd /root/agentic-ai && docker compose logs"

# Check disk space (might be full)
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "df -h"

# Check memory (might be insufficient)
ssh -i ~/.ssh/do-key root@YOUR_DO_IP "free -h"
```

### Endpoints returning 503/502 errors
- Services might still be starting (wait 30 seconds)
- Check if services are running: `docker compose ps`
- Check logs: `docker compose logs -f`

### Can't reach services from browser
1. Verify firewall rules are correct
2. Verify droplet has public IP assigned
3. Try accessing locally on droplet: `curl http://localhost:6040`
4. Check if nginx is running: `docker compose ps nginx`

---

## Production Recommendations

1. **SSL/TLS:** Always use HTTPS in production (run `setup-https-digitalocean.sh`)
2. **Domain:** Use a custom domain instead of IP address
3. **Backups:** Regular MongoDB backups
4. **Monitoring:** Set up monitoring and alerts
5. **Updates:** Keep Docker images and OS packages updated
6. **Security:** Restrict SSH to your IP, use strong JWT secrets
7. **Logging:** Monitor logs regularly for errors

---

## Next Steps

- [ ] Test all endpoints from browser
- [ ] Create test user account
- [ ] Test stock analysis feature
- [ ] Test expert chat feature
- [ ] Test compression toggle
- [ ] Setup SSL certificate (for HTTPS)
- [ ] Configure custom domain
- [ ] Monitor logs and performance
