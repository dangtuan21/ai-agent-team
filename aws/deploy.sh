#!/bin/bash
# Usage: ./deploy.sh [/path/to/key.pem]
# Deploys all 4 components to 23.21.145.204
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
KEY=${1:-"$HOME/.ssh/honey-talker-key.pem"}
SERVER="ubuntu@23.21.145.204"

echo "==> Syncing source code..."

# sa-ai backend
rsync -az --delete \
  --exclude venv --exclude __pycache__ --exclude '*.pyc' --exclude .env --exclude logs \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/stock-analyzer/sa-ai/" "$SERVER:/home/ubuntu/stock-analyzer/sa-ai/"
scp -i "$KEY" "$PROJECT_DIR/stock-analyzer/sa-ai/.env" "$SERVER:/home/ubuntu/stock-analyzer/sa-ai/.env"

# sa-frontend
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/stock-analyzer/sa-frontend/" "$SERVER:/home/ubuntu/stock-analyzer/sa-frontend/"

# apm-backend
rsync -az --delete \
  --exclude node_modules --exclude dist --exclude '*.db' --exclude .env \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/apm/apm-backend/" "$SERVER:/home/ubuntu/apm/apm-backend/"
scp -i "$KEY" "$PROJECT_DIR/apm/apm-backend/.env" "$SERVER:/home/ubuntu/apm/apm-backend/.env"

# apm-frontend
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY" \
  "$PROJECT_DIR/apm/apm-frontend/" "$SERVER:/home/ubuntu/apm/apm-frontend/"

echo "==> Uploading docker-compose.yml..."
scp -i "$KEY" "$SCRIPT_DIR/docker-compose.yml" "$SERVER:/home/ubuntu/docker-compose.yml"

echo "==> Building and starting containers..."
ssh -i "$KEY" "$SERVER" "cd /home/ubuntu && docker compose up --build -d"

echo ""
echo "Done!"
echo "  https://stock.bibeereal.com"
echo "  https://apm.bibeereal.com"
