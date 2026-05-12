#!/bin/bash
# Deploy to AWS Lightsail with HTTPS support
# Usage: ./deploy-lightsail-https.sh <server-ip> <domain> [/path/to/key.pem]
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
SERVER_IP=${1:-"your-server-ip"}
DOMAIN=${2:-"your-domain.com"}
KEY=${3:-"$HOME/.ssh/lightsail-key.pem"}
SERVER="admin@$SERVER_IP"

echo "==> Deploying to $SERVER with HTTPS for $DOMAIN"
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

  # Install certbot for SSL
  if ! command -v certbot &> /dev/null; then
    sudo apt-get install -y certbot
    echo "Certbot installed"
  else
    echo "Certbot already installed"
  fi
EOF

# Step 2: Create project directory structure
echo "==> Step 2: Creating directory structure..."
ssh -i "$KEY" "$SERVER" "mkdir -p /home/admin/stock-analyzer/sa-backend /home/admin/stock-analyzer/sa-ai /home/admin/stock-analyzer/sa-frontend /home/admin/agent-monitor/am-backend /home/admin/agent-monitor/am-frontend /home/admin/certbot/www /home/admin/certbot/conf"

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

# Step 4: Upload docker-compose.yml and nginx config
echo "==> Step 4: Uploading docker-compose.yml and nginx config..."
scp -i "$KEY" -o StrictHostKeyChecking=no "$SCRIPT_DIR/docker-compose.yml" "$SERVER:/home/admin/docker-compose.yml"

# Update nginx config with domain and upload
sed "s/your-domain.com/$DOMAIN/g" "$SCRIPT_DIR/nginx-https.conf" > /tmp/nginx-https.conf.tmp
scp -i "$KEY" -o StrictHostKeyChecking=no /tmp/nginx-https.conf.tmp "$SERVER:/home/admin/nginx-https.conf"
rm /tmp/nginx-https.conf.tmp

# Step 5: Build and start containers (without nginx first)
echo "==> Step 5: Building and starting containers (without nginx)..."
# Read Stripe publishable key from local .env (if exists)
STRIPE_KEY=$(grep VITE_STRIPE_PUBLISHABLE_KEY "$PROJECT_DIR/stock-analyzer/sa-frontend/.env" 2>/dev/null | cut -d'=' -f2 || echo "")
ssh -i "$KEY" "$SERVER" "cd /home/admin && sudo docker compose build --build-arg API_BASE_URL=https://$DOMAIN --build-arg VITE_STRIPE_PUBLISHABLE_KEY=${STRIPE_KEY:-pk_test_TYooMQauvdEDq54NiTphI7jx}"
ssh -i "$KEY" "$SERVER" "cd /home/admin && sudo docker compose up -d --no-deps sa-backend sa-ai sa-frontend am-backend am-frontend"

# Step 6: Wait for containers to be healthy
echo "==> Step 6: Waiting for containers to start..."
sleep 10

# Step 7: Setup SSL certificates
echo "==> Step 7: Setting up SSL certificates..."
ssh -i "$KEY" "$SERVER" << EOF
  cd /home/admin
  
  # Stop any existing nginx
  sudo docker compose stop nginx 2>/dev/null || true
  sudo docker compose rm -f nginx 2>/dev/null || true
  
  # Get SSL certificate using certbot
  sudo certbot certonly --standalone -d $DOMAIN -d www.$DOMAIN --email admin@$DOMAIN --agree-tos --non-interactive
  
  # Copy certificates to certbot directories
  sudo cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem /home/admin/certbot/conf/
  sudo cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem /home/admin/certbot/conf/
  sudo cp -L /etc/letsencrypt/live/$DOMAIN/chain.pem /home/admin/certbot/conf/
  
  # Set proper permissions
  sudo chmod 644 /home/admin/certbot/conf/*.pem
  
  # Setup auto-renewal hook
  sudo mkdir -p /etc/letsencrypt/renewal-hooks/post
  sudo bash -c 'cat > /etc/letsencrypt/renewal-hooks/post/restart-nginx.sh << '"'"'HOOKEOF'"'"'
#!/bin/bash
cd /home/admin
sudo docker compose stop nginx
sudo docker compose rm -f nginx
sudo docker compose up -d nginx
HOOKEOF'
  sudo chmod +x /etc/letsencrypt/renewal-hooks/post/restart-nginx.sh
  
  # Test renewal
  sudo certbot renew --dry-run
EOF

# Step 8: Start nginx with SSL
echo "==> Step 8: Starting nginx with SSL..."
ssh -i "$KEY" "$SERVER" "cd /home/admin && sudo docker compose up -d nginx"

# Step 9: Wait for nginx to start
echo "==> Step 9: Waiting for nginx to start..."
sleep 5

# Step 10: Check container status
echo "==> Step 10: Checking container status..."
ssh -i "$KEY" "$SERVER" "sudo docker compose ps"

echo ""
echo "==> Deployment complete!"
echo ""
echo "Access your services:"
echo "  Stock Analyzer Frontend: https://$DOMAIN"
echo "  Stock Analyzer Backend:  https://$DOMAIN/api/"
echo "  Agent Monitor Frontend:  https://$DOMAIN/monitor/"
echo "  Agent Monitor Backend:   https://$DOMAIN/api/monitor/"
echo ""
echo "To check logs: ssh -i $KEY $SERVER 'docker compose logs -f'"
echo "To renew SSL manually: ssh -i $KEY $SERVER 'sudo certbot renew'"
