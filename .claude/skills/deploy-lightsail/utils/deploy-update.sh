#!/bin/bash
# deploy-lightsail skill - update deployment script

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UTILS_DIR="$SCRIPT_DIR/utils"
source "$UTILS_DIR/helpers.sh"

SERVER_IP="$1"
KEY_PATH="$2"
SERVER="admin@$SERVER_IP"

echo ""
print_info "Starting update deployment to server: $SERVER_IP"
echo ""

# Step 1: Check required tools
print_info "Step 1: Checking required tools..."
check_required_tools || exit 1

# Step 2: Check if services are running
print_info "Step 2: Checking current deployment status..."
if ! ssh_cmd "$SERVER" "$KEY_PATH" "cd /home/admin && sudo docker compose ps --format json" | jq -e '. | length > 0' >/dev/null 2>&1; then
  print_error "No running containers found. Consider running a full deployment instead."
  exit 1
fi

# Step 3: Copy updated source code
print_info "Step 3: Copying updated source code to server..."

PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

# sa-backend (update only)
print_info "  - Updating sa-backend..."
rsync -az \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-backend/" "$SERVER:/home/admin/stock-analyzer/sa-backend/"

# sa-ai (update only)
print_info "  - Updating sa-ai..."
rsync -az \
  --exclude venv --exclude __pycache__ --exclude '*.pyc' --exclude logs \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-ai/" "$SERVER:/home/admin/stock-analyzer/sa-ai/"

# sa-frontend (update only)
print_info "  - Updating sa-frontend..."
rsync -az \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-frontend/" "$SERVER:/home/admin/stock-analyzer/sa-frontend/"

# Rebuild frontend if needed
print_info "  - Rebuilding frontend..."
ssh_cmd "$SERVER" "$KEY_PATH" << EOF
  cd /home/admin/stock-analyzer/sa-frontend
  if [[ -f package.json ]]; then
    npm config set fund false
    npm config set audit false
    npm ci --only=production
    VITE_API_BASE_URL=http://$SERVER_IP:3040 npm run build
  fi
EOF

# am-backend (update only)
print_info "  - Updating am-backend..."
rsync -az \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/agent-monitor/am-backend/" "$SERVER:/home/admin/agent-monitor/am-backend/"

# am-frontend (update only)
print_info "  - Updating am-frontend..."
rsync -az \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/agent-monitor/am-frontend/" "$SERVER:/home/admin/agent-monitor/am-frontend/"

# Rebuild monitor frontend if needed
print_info "  - Rebuilding monitor frontend..."
ssh_cmd "$SERVER" "$KEY_PATH" << 'EOF'
  cd /home/admin/agent-monitor/am-frontend
  if [[ -f package.json ]]; then
    npm config set fund false
    npm config set audit false
    npm ci --only=production
    npm run build
  fi
EOF

# Step 4: Update docker-compose.yml if changed
print_info "Step 4: Checking for docker-compose updates..."
LOCAL_COMPOSE="$PROJECT_ROOT/cloud-deploy/docker-compose.yml"
if [[ ! -f "$LOCAL_COMPOSE" ]]; then
  LOCAL_COMPOSE="$PROJECT_ROOT/docker-compose.yml"
fi

if [[ -f "$LOCAL_COMPOSE" ]]; then
  # Check if docker-compose.yml has changed
  LOCAL_HASH=$(md5sum "$LOCAL_COMPOSE" | awk '{print $1}')
  REMOTE_HASH=$(ssh_cmd "$SERVER" "$KEY_PATH" "md5sum /home/admin/docker-compose.yml 2>/dev/null | awk '{print \$1}' || echo ''")

  if [[ "$LOCAL_HASH" != "$REMOTE_HASH" ]]; then
    print_info "  - Uploading updated docker-compose.yml..."
    scp_cmd "$KEY_PATH" "$LOCAL_COMPOSE" "$SERVER:/home/admin/docker-compose.yml"
  else
    print_info "  - docker-compose.yml unchanged"
  fi
fi

# Step 5: Rebuild and restart containers
print_info "Step 5: Rebuilding and restarting containers..."
ssh_cmd "$SERVER" "$KEY_PATH" << EOF
  cd /home/admin
  echo "Rebuilding Docker images..."
  sudo docker compose build --build-arg API_BASE_URL=http://$SERVER_IP:3040

  echo "Restarting containers..."
  sudo docker compose up -d --force-recreate

  echo "Waiting for containers to restart..."
  sleep 10
EOF

# Step 6: Check container status
print_info "Step 6: Checking container status..."
ssh_cmd "$SERVER" "$KEY_PATH" "cd /home/admin && sudo docker compose ps"

# Step 7: Verify services are healthy
print_info "Step 7: Verifying service health..."

# Check sa-backend
print_info "  - Checking sa-backend..."
if ssh_cmd "$SERVER" "$KEY_PATH" "curl -s -f http://localhost:3040/health 2>/dev/null || echo 'FAIL'"; then
  print_success "  sa-backend is healthy"
else
  print_warning "  sa-backend health check failed"
fi

# Check sa-ai
print_info "  - Checking sa-ai..."
if ssh_cmd "$SERVER" "$KEY_PATH" "curl -s -f http://localhost:7040/health 2>/dev/null || echo 'FAIL'"; then
  print_success "  sa-ai is healthy"
else
  print_warning "  sa-ai health check failed"
fi

# Check am-backend
print_info "  - Checking am-backend..."
if ssh_cmd "$SERVER" "$KEY_PATH" "curl -s -f http://localhost:4040/health 2>/dev/null || echo 'FAIL'"; then
  print_success "  am-backend is healthy"
else
  print_warning "  am-backend health check failed"
fi

print_success "Update deployment completed successfully!"