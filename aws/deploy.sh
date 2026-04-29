#!/bin/bash
# Usage: ./deploy.sh [/path/to/key.pem]
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
KEY=${1:-"$SCRIPT_DIR/stock-analyzer-key.pem"}
SERVER="ubuntu@23.21.145.204"

# ── Stock Analyzer ────────────────────────────────────────────────────────────

echo "==> [stock] Building frontend..."
cd "$PROJECT_DIR/stock-analyzer/sa-frontend"
npm run build

echo "==> [stock] Uploading frontend to /var/www/stock..."
ssh -i "$KEY" "$SERVER" "sudo mkdir -p /var/www/stock && sudo chown ubuntu:ubuntu /var/www/stock"
rsync -az --delete -e "ssh -i $KEY" dist/ "$SERVER:/var/www/stock/"

echo "==> [stock] Uploading sa-ai backend..."
ssh -i "$KEY" "$SERVER" "mkdir -p /home/ubuntu/stock-analyzer/sa-ai"
rsync -az --delete \
  --exclude venv \
  --exclude __pycache__ \
  --exclude '*.pyc' \
  --exclude .env \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/stock-analyzer/sa-ai/" "$SERVER:/home/ubuntu/stock-analyzer/sa-ai/"

echo "==> [stock] Installing Python dependencies..."
ssh -i "$KEY" "$SERVER" "
  cd /home/ubuntu/stock-analyzer/sa-ai
  python3 -m venv venv
  venv/bin/pip install -q --upgrade pip
  venv/bin/pip install -q -r requirements.txt
"

echo "==> [stock] Restarting sa-ai service..."
ssh -i "$KEY" "$SERVER" "sudo systemctl restart sa-ai && sudo systemctl status sa-ai --no-pager"

# ── APM ───────────────────────────────────────────────────────────────────────

echo "==> [apm] Building frontend..."
cd "$PROJECT_DIR/apm/apm-frontend"
npm run build

echo "==> [apm] Uploading frontend to /var/www/apm..."
ssh -i "$KEY" "$SERVER" "sudo mkdir -p /var/www/apm && sudo chown ubuntu:ubuntu /var/www/apm"
rsync -az --delete -e "ssh -i $KEY" dist/ "$SERVER:/var/www/apm/"

echo "==> [apm] Uploading apm-backend..."
ssh -i "$KEY" "$SERVER" "mkdir -p /home/ubuntu/apm/apm-backend"
rsync -az --delete \
  --exclude node_modules \
  --exclude dist \
  --exclude '*.db' \
  --exclude .env \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/apm/apm-backend/" "$SERVER:/home/ubuntu/apm/apm-backend/"

echo "==> [apm] Installing Node dependencies and building..."
ssh -i "$KEY" "$SERVER" "
  cd /home/ubuntu/apm/apm-backend
  npm install --omit=dev
  npm run build
"

echo "==> [apm] Restarting apm-backend service..."
ssh -i "$KEY" "$SERVER" "sudo systemctl restart apm-backend && sudo systemctl status apm-backend --no-pager"

echo ""
echo "Done!"
echo "  https://stock.bibeereal.com"
echo "  https://apm.bibeereal.com"
