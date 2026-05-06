#!/bin/bash
# Deploy to AWS Lightsail
# Usage: ./deploy-lightsail.sh <server-ip> [/path/to/key.pem]
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
SERVER_IP=${1:-"your-server-ip"}
KEY=${2:-"$HOME/.ssh/lightsail-key.pem"}
SERVER="admin@$SERVER_IP"

echo "==> Deploying to $SERVER"
echo ""

# Step 1: Install Docker and Docker Compose on server
echo "==> Step 1: Installing Docker and Docker Compose..."
ssh -i "$KEY" "$SERVER" << 'EOF'
  # Update packages
  sudo apt-get update -y

  # Install Docker
  if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker admin
    rm get-docker.sh
    echo "Docker installed"
  else
    echo "Docker already installed"
    # Add admin user to docker group if not already
    if ! groups $USER | grep -q docker; then
      sudo usermod -aG docker admin
      echo "Added admin user to docker group"
    fi
  fi

  # Install Docker Compose
  if ! command -v docker compose &> /dev/null; then
    sudo apt-get install -y docker-compose-plugin
    echo "Docker Compose installed"
  else
    echo "Docker Compose already installed"
  fi
EOF

# Step 2: Create project directory structure
echo "==> Step 2: Creating directory structure..."
ssh -i "$KEY" "$SERVER" "mkdir -p /home/admin/stock-analyzer/sa-backend /home/admin/stock-analyzer/sa-ai /home/admin/stock-analyzer/sa-frontend /home/admin/agent-monitor/am-backend /home/admin/agent-monitor/am-frontend"

# Step 3: Copy source code
echo "==> Step 3: Copying source code..."

# sa-backend
rsync -az --delete \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/stock-analyzer/sa-backend/" "$SERVER:/home/admin/stock-analyzer/sa-backend/"
scp -i "$KEY" -o StrictHostKeyChecking=no "$PROJECT_DIR/stock-analyzer/sa-backend/.env" "$SERVER:/home/admin/stock-analyzer/sa-backend/.env"

# sa-ai backend
rsync -az --delete \
  --exclude venv --exclude __pycache__ --exclude '*.pyc' --exclude logs \
  -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/stock-analyzer/sa-ai/" "$SERVER:/home/admin/stock-analyzer/sa-ai/"
scp -i "$KEY" -o StrictHostKeyChecking=no "$PROJECT_DIR/stock-analyzer/sa-ai/.env" "$SERVER:/home/admin/stock-analyzer/sa-ai/.env"

# sa-frontend
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/stock-analyzer/sa-frontend/" "$SERVER:/home/admin/stock-analyzer/sa-frontend/"

# am-backend
rsync -az --delete \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/agent-monitor/am-backend/" "$SERVER:/home/admin/agent-monitor/am-backend/"
scp -i "$KEY" -o StrictHostKeyChecking=no "$PROJECT_DIR/agent-monitor/am-backend/.env" "$SERVER:/home/admin/agent-monitor/am-backend/.env"

# am-frontend
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY -o StrictHostKeyChecking=no" \
  "$PROJECT_DIR/agent-monitor/am-frontend/" "$SERVER:/home/admin/agent-monitor/am-frontend/"

# Step 4: Upload docker-compose.yml
echo "==> Step 4: Uploading docker-compose.yml..."
scp -i "$KEY" -o StrictHostKeyChecking=no "$SCRIPT_DIR/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"

# Step 5: Build and start containers
echo "==> Step 5: Building and starting containers..."
# Read Stripe publishable key from local .env (if exists)
STRIPE_KEY=$(grep VITE_STRIPE_PUBLISHABLE_KEY "$PROJECT_DIR/stock-analyzer/sa-frontend/.env" 2>/dev/null | cut -d'=' -f2 || echo "")
ssh -i "$KEY" "$SERVER" "cd /home/admin && sudo docker compose build --build-arg API_BASE_URL=http://$SERVER_IP:3040 --build-arg VITE_STRIPE_PUBLISHABLE_KEY=${STRIPE_KEY:-pk_test_TYooMQauvdEDq54NiTphI7jx} && sudo docker compose up -d"

# Step 6: Wait for containers to be healthy
echo "==> Step 6: Waiting for containers to start..."
sleep 10

# Step 7: Check container status
echo "==> Step 7: Checking container status..."
ssh -i "$KEY" "$SERVER" "sudo docker compose ps"

echo ""
echo "==> Deployment complete!"
echo ""
echo "Access your services:"
echo "  Stock Analyzer Frontend: http://$SERVER_IP:6040"
echo "  Stock Analyzer Backend:  http://$SERVER_IP:3040/docs"
echo "  Stock Analyzer AI:      http://$SERVER_IP:7040/docs"
echo "  Agent Monitor Frontend:  http://$SERVER_IP:8040"
echo "  Agent Monitor Backend:   http://$SERVER_IP:4040"
echo ""
echo "To check logs: ssh -i $KEY $SERVER 'docker compose logs -f'"
