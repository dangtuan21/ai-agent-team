#!/bin/bash
# deploy-lightsail skill - full deployment script

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UTILS_DIR="$SCRIPT_DIR/utils"
source "$UTILS_DIR/helpers.sh"

SERVER_IP="$1"
KEY_PATH="$2"
ENVIRONMENT="$3"
DOMAIN="${4:-}"
SERVER="admin@$SERVER_IP"

# Source environment file for the specified environment
ENV_FILE="$SCRIPT_DIR/config/$ENVIRONMENT.env"
if [[ -f "$ENV_FILE" ]]; then
  print_info "Loading $ENVIRONMENT environment variables from $ENV_FILE"
  source "$ENV_FILE"
else
  print_warning "No $ENVIRONMENT.env file found, using defaults"
fi

echo ""
print_info "Starting full deployment to server: $SERVER_IP"
print_info "Environment: $ENVIRONMENT"
echo ""

# Step 1: Check required tools
print_info "Step 1: Checking required tools..."
check_required_tools || exit 1

# Step 2: Install Docker and Docker Compose on server
print_info "Step 2: Installing Docker and Docker Compose on server..."
ssh_cmd "$SERVER" "$KEY_PATH" << 'EOF'
  # Update packages
  sudo apt-get update -y

  # Install Docker
  if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sudo sh get-docker.sh
    sudo usermod -aG docker admin
    rm get-docker.sh
    echo "✅ Docker installed"
  else
    echo "ℹ️ Docker already installed"
    # Add admin user to docker group if not already
    if ! groups admin | grep -q docker; then
      sudo usermod -aG docker admin
      echo "✅ Added admin user to docker group"
    fi
  fi

  # Install Docker Compose
  if ! command -v docker compose &> /dev/null; then
    sudo apt-get install -y docker-compose-plugin
    echo "✅ Docker Compose installed"
  else
    echo "ℹ️ Docker Compose already installed"
  fi

  # Enable Docker to start on boot
  sudo systemctl enable docker
  sudo systemctl start docker
EOF

# Step 3: Create project directory structure
print_info "Step 3: Creating directory structure on server..."
ssh_cmd "$SERVER" "$KEY_PATH" "mkdir -p /home/admin/stock-analyzer/sa-backend \
  /home/admin/stock-analyzer/sa-ai \
  /home/admin/stock-analyzer/sa-frontend \
  /home/admin/agent-monitor/am-backend \
  /home/admin/agent-monitor/am-frontend \
  /home/admin/config \
  /home/admin/logs"

# Step 4: Copy source code
print_info "Step 4: Copying source code to server..."

# Check if we're in the correct project directory
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../../.." && pwd)"

# sa-backend
print_info "  - Copying sa-backend..."
rsync -az --delete \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-backend/" "$SERVER:/home/admin/stock-analyzer/sa-backend/"

# Copy .env file if it exists
if [[ -f "$PROJECT_ROOT/stock-analyzer/sa-backend/.env" ]]; then
  scp_cmd "$KEY_PATH" "$PROJECT_ROOT/stock-analyzer/sa-backend/.env" "$SERVER:/home/admin/stock-analyzer/sa-backend/.env"
else
  print_warning "sa-backend/.env file not found, will need to be created manually"
fi

# sa-ai
print_info "  - Copying sa-ai..."
rsync -az --delete \
  --exclude venv --exclude __pycache__ --exclude '*.pyc' --exclude logs \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-ai/" "$SERVER:/home/admin/stock-analyzer/sa-ai/"

# Copy .env file if it exists
if [[ -f "$PROJECT_ROOT/stock-analyzer/sa-ai/.env" ]]; then
  scp_cmd "$KEY_PATH" "$PROJECT_ROOT/stock-analyzer/sa-ai/.env" "$SERVER:/home/admin/stock-analyzer/sa-ai/.env"
else
  print_warning "sa-ai/.env file not found, will need to be created manually"
fi

# sa-frontend
print_info "  - Copying sa-frontend..."
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/stock-analyzer/sa-frontend/" "$SERVER:/home/admin/stock-analyzer/sa-frontend/"

# Build frontend with production API URL
print_info "  - Building frontend for production..."
ssh_cmd "$SERVER" "$KEY_PATH" << 'EOF'
  cd /home/admin/stock-analyzer/sa-frontend
  if [[ -f package.json ]]; then
    npm config set fund false
    npm config set audit false
    npm ci --only=production
    VITE_API_BASE_URL=http://''EOF''$SERVER_IP:3040 npm run build
  fi
EOF

# am-backend
print_info "  - Copying am-backend..."
rsync -az --delete \
  --exclude node_modules --exclude dist --exclude .env \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/agent-monitor/am-backend/" "$SERVER:/home/admin/agent-monitor/am-backend/"

# Copy .env file if it exists
if [[ -f "$PROJECT_ROOT/agent-monitor/am-backend/.env" ]]; then
  scp_cmd "$KEY_PATH" "$PROJECT_ROOT/agent-monitor/am-backend/.env" "$SERVER:/home/admin/agent-monitor/am-backend/.env"
else
  print_warning "am-backend/.env file not found, will need to be created manually"
fi

# am-frontend
print_info "  - Copying am-frontend..."
rsync -az --delete \
  --exclude node_modules --exclude dist \
  -e "ssh -i $KEY_PATH -o StrictHostKeyChecking=no -o ConnectTimeout=10" \
  "$PROJECT_ROOT/agent-monitor/am-frontend/" "$SERVER:/home/admin/agent-monitor/am-frontend/"

# Build monitor frontend
print_info "  - Building monitor frontend..."
ssh_cmd "$SERVER" "$KEY_PATH" << 'EOF'
  cd /home/admin/agent-monitor/am-frontend
  if [[ -f package.json ]]; then
    npm config set fund false
    npm config set audit false
    npm ci --only=production
    npm run build
  fi
EOF

# Step 5: Upload docker-compose.yml
print_info "Step 5: Uploading docker-compose.yml..."

# Select appropriate docker-compose template
if [[ -n "$DOMAIN" ]]; then
  TEMPLATE="$SCRIPT_DIR/templates/docker-compose-domain.yml.template"
  if [[ -f "$TEMPLATE" ]]; then
    # Replace domain placeholder in template
    sed "s/{{DOMAIN}}/$DOMAIN/g" "$TEMPLATE" > /tmp/docker-compose.yml
    scp_cmd "$KEY_PATH" "/tmp/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"
    rm /tmp/docker-compose.yml
  else
    print_warning "Domain template not found, using default docker-compose.yml"
    if [[ -f "$PROJECT_ROOT/docker-compose.yml" ]]; then
      scp_cmd "$KEY_PATH" "$PROJECT_ROOT/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"
    else
      print_error "No docker-compose.yml found!"
      exit 1
    fi
  fi
else
  # Use default docker-compose from cloud-deploy
  if [[ -f "$PROJECT_ROOT/cloud-deploy/docker-compose.yml" ]]; then
    scp_cmd "$KEY_PATH" "$PROJECT_ROOT/cloud-deploy/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"
  elif [[ -f "$PROJECT_ROOT/docker-compose.yml" ]]; then
    scp_cmd "$KEY_PATH" "$PROJECT_ROOT/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"
  else
    print_error "No docker-compose.yml found!"
    exit 1
  fi
fi

# Step 6: Upload configuration files
print_info "Step 6: Uploading configuration files..."

# Upload nginx configuration if using domain
if [[ -n "$DOMAIN" ]]; then
  NGINX_TEMPLATE="$SCRIPT_DIR/templates/nginx-domain.conf.template"
  if [[ -f "$NGINX_TEMPLATE" ]]; then
    # Replace domain placeholder
    sed "s/{{DOMAIN}}/$DOMAIN/g" "$NGINX_TEMPLATE" > /tmp/nginx.conf
    scp_cmd "$KEY_PATH" "/tmp/nginx.conf" "$SERVER:/home/admin/nginx.conf"
    rm /tmp/nginx.conf
    print_info "  - Uploaded nginx configuration for domain: $DOMAIN"
  fi
fi

# Step 7: Build and start containers
print_info "Step 7: Building and starting containers..."
ssh_cmd "$SERVER" "$KEY_PATH" << EOF
  cd /home/admin
  echo "Building Docker images..."
  sudo docker compose build --build-arg API_BASE_URL=http://$SERVER_IP:3040

  echo "Starting containers..."
  sudo docker compose up -d

  echo "Waiting for containers to initialize..."
  sleep 10
EOF

# Step 8: Check container status
print_info "Step 8: Checking container status..."
ssh_cmd "$SERVER" "$KEY_PATH" "cd /home/admin && sudo docker compose ps"

# Step 9: Setup SSL certificates if domain provided
if [[ -n "$DOMAIN" ]]; then
  print_info "Step 9: Setting up SSL certificates for domain: $DOMAIN"

  # Check if certbot is available
  if command_exists certbot; then
    ssh_cmd "$SERVER" "$KEY_PATH" << EOF
      # Install certbot if not installed
      if ! command -v certbot &> /dev/null; then
        sudo apt-get update -y
        sudo apt-get install -y certbot python3-certbot-nginx
      fi

      # Setup nginx with domain configuration if we uploaded it
      if [[ -f /home/admin/nginx.conf ]]; then
        sudo cp /home/admin/nginx.conf /etc/nginx/sites-available/$DOMAIN
        sudo ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/
        sudo nginx -t && sudo systemctl reload nginx
      fi

      # Get SSL certificate
      sudo certbot --nginx -d $DOMAIN --non-interactive --agree-tos --email admin@$DOMAIN
EOF
  else
    print_warning "certbot not available locally, skipping SSL setup"
    print_info "To setup SSL manually, run: sudo certbot --nginx -d $DOMAIN"
  fi
fi

print_success "Full deployment completed successfully!"