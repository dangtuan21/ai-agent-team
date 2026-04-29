#!/bin/bash
# Usage: ./deploy.sh /path/to/honey-talker-key.pem
set -e

KEY=${1:-~/.ssh/honey-talker-key.pem}
SERVER="ubuntu@23.21.145.204"
REMOTE_DIR="/home/ubuntu/stock-analyser"

echo "==> Building frontend..."
cd "$(dirname "$0")/../sa-frontend"
npm run build

echo "==> Uploading frontend to /var/www/stock..."
ssh -i "$KEY" "$SERVER" "sudo mkdir -p /var/www/stock && sudo chown ubuntu:ubuntu /var/www/stock"
rsync -az --delete -e "ssh -i $KEY" dist/ "$SERVER:/var/www/stock/"

echo "==> Uploading sa-ai backend..."
ssh -i "$KEY" "$SERVER" "mkdir -p $REMOTE_DIR/sa-ai"
rsync -az --delete \
  --exclude venv \
  --exclude __pycache__ \
  --exclude '*.pyc' \
  --exclude .env \
  -e "ssh -i $KEY" \
  ../sa-ai/ "$SERVER:$REMOTE_DIR/sa-ai/"

echo "==> Installing Python dependencies on server..."
ssh -i "$KEY" "$SERVER" "
  cd $REMOTE_DIR/sa-ai
  python3 -m venv venv
  venv/bin/pip install -q --upgrade pip
  venv/bin/pip install -q -r requirements.txt
"

echo "==> Restarting sa-ai service..."
ssh -i "$KEY" "$SERVER" "sudo systemctl restart sa-ai && sudo systemctl status sa-ai --no-pager"

echo ""
echo "Done! Visit https://stock.bibeereal.com"
