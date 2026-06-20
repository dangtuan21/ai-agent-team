#!/bin/bash
set -e

# ── Config ────────────────────────────────────────────────────────────────────
SERVER_IP=${1:-"192.241.157.146"}
SSH_USER=${2:-"root"}
KEY=${3:-""}  # Optional: pass SSH key path as argument
APP_DIR="/root/agentic-ai"

# Build SSH command
if [ -z "$KEY" ]; then
  SSH="ssh -o StrictHostKeyChecking=no $SSH_USER@$SERVER_IP"
else
  chmod 400 "$KEY"
  SSH="ssh -i $KEY -o StrictHostKeyChecking=no $SSH_USER@$SERVER_IP"
fi

# Get paths
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

# Build rsync SSH command
if [ -z "$KEY" ]; then
  RSYNC_SSH="ssh -o StrictHostKeyChecking=no"
else
  RSYNC_SSH="ssh -i $KEY -o StrictHostKeyChecking=no"
fi

# Build scp command
if [ -z "$KEY" ]; then
  SCP="scp -o StrictHostKeyChecking=no"
else
  SCP="scp -i $KEY -o StrictHostKeyChecking=no"
fi

# ── Helpers ───────────────────────────────────────────────────────────────────
log() { echo ""; echo "=== $1 ==="; }

# ── Pre-flight ────────────────────────────────────────────────────────────────
log "Testing SSH connection to $SSH_USER@$SERVER_IP"
$SSH "echo 'SSH connection successful'"

# ── Install Docker on server (idempotent) ─────────────────────────────────────
log "Ensuring Docker and Docker Compose are installed"
$SSH bash << 'ENDSSH'
if ! command -v docker &> /dev/null; then
  echo "Installing Docker..."
  curl -fsSL https://get.docker.com | sh
  systemctl enable docker
  systemctl start docker
  echo "Docker installed"
else
  echo "Docker already installed: $(docker --version)"
fi

if ! command -v docker compose &> /dev/null; then
  echo "Installing Docker Compose..."
  apt-get update -y && apt-get install -y docker-compose-plugin
  echo "Docker Compose installed"
else
  echo "Docker Compose already installed"
fi
ENDSSH

# ── Create app directory ──────────────────────────────────────────────────────
log "Creating application directory"
$SSH "mkdir -p $APP_DIR && chown -R root:root $APP_DIR"

# ── Sync project via rsync ────────────────────────────────────────────────────
log "Syncing project to server"
rsync -az \
  -e "$RSYNC_SSH" \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='venv' \
  --exclude='__pycache__' \
  --exclude='*.pyc' \
  --exclude='*.pem' \
  --exclude='.env' \
  --exclude='logs' \
  "$PROJECT_DIR/" \
  "$SSH_USER@$SERVER_IP:$APP_DIR/"

# ── Copy env files ────────────────────────────────────────────────────────────
log "Copying environment files"

echo "  Copying sa-backend/.env"
$SCP \
  "$PROJECT_DIR/stock-analyzer/sa-backend/.env" \
  "$SSH_USER@$SERVER_IP:$APP_DIR/stock-analyzer/sa-backend/.env" 2>/dev/null || echo "    Warning: sa-backend/.env not found"

echo "  Copying sa-ai/.env"
$SCP \
  "$PROJECT_DIR/stock-analyzer/sa-ai/.env" \
  "$SSH_USER@$SERVER_IP:$APP_DIR/stock-analyzer/sa-ai/.env" 2>/dev/null || echo "    Warning: sa-ai/.env not found"

echo "  Copying am-backend/.env"
$SCP \
  "$PROJECT_DIR/agent-monitor/am-backend/.env" \
  "$SSH_USER@$SERVER_IP:$APP_DIR/agent-monitor/am-backend/.env" 2>/dev/null || echo "    Warning: am-backend/.env not found"

# ── Build & start containers ──────────────────────────────────────────────────
log "Building and starting Docker containers"
$SSH bash << ENDSSH
cd $APP_DIR
docker compose down 2>/dev/null || true
docker compose up -d --build
ENDSSH

# ── Health check ──────────────────────────────────────────────────────────────
log "Waiting for services to be ready"
sleep 15

echo ""
echo "Service Status:"
$SSH "docker compose ps" || true

# Test key endpoints
SA_BACKEND=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:3040/docs" 2>/dev/null || echo "000")
SA_AI=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:5040/docs" 2>/dev/null || echo "000")
AM_BACKEND=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:4040/health" 2>/dev/null || echo "000")
SA_FRONTEND=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:6040" 2>/dev/null || echo "000")
AM_FRONTEND=$(curl -s -o /dev/null -w "%{http_code}" "http://$SERVER_IP:8040" 2>/dev/null || echo "000")

echo ""
echo "Endpoint Health:"
echo "  Stock Analyzer Frontend: http://$SERVER_IP:6040          → HTTP $SA_FRONTEND"
echo "  Stock Analyzer Backend:  http://$SERVER_IP:3040/docs     → HTTP $SA_BACKEND"
echo "  Stock Analyzer AI:       http://$SERVER_IP:5040/docs     → HTTP $SA_AI"
echo "  Agent Monitor Frontend:  http://$SERVER_IP:8040          → HTTP $AM_FRONTEND"
echo "  Agent Monitor Backend:   http://$SERVER_IP:4040/health   → HTTP $AM_BACKEND"

if [ "$SA_BACKEND" = "200" ] || [ "$SA_BACKEND" = "404" ]; then
  echo ""
  echo "✓ Deploy complete!"
else
  echo ""
  echo "⚠ Services are starting. Check logs with:"
  echo "  $SSH 'docker compose logs -f'"
  exit 1
fi
