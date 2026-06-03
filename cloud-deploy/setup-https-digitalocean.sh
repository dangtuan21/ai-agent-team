#!/bin/bash
# Let's Encrypt HTTPS Setup for DigitalOcean
# Usage: ./setup-https-digitalocean.sh <domain> <email>
# Example: ./setup-https-digitalocean.sh gogreenerday.com admin@example.com

set -e

DOMAIN=${1:-"gogreenerday.com"}
EMAIL=${2:-"admin@example.com"}
APP_DIR="/root/agentic-ai"

echo "=== Setting up HTTPS for $DOMAIN ==="
echo ""

# Install certbot
echo "Step 1: Installing certbot..."
apt-get update -y
apt-get install -y certbot python3-certbot-nginx

# Create certificate directories
echo "Step 2: Creating certificate directories..."
mkdir -p /root/certbot/conf
mkdir -p /root/certbot/www

# Temporarily stop the frontend to free port 80
echo "Step 3: Stopping frontend temporarily..."
cd $APP_DIR && docker compose stop sa-frontend

# Get certificate using standalone mode
echo "Step 4: Obtaining Let's Encrypt certificate for $DOMAIN..."
certbot certonly \
  --standalone \
  -d $DOMAIN \
  -d www.$DOMAIN \
  --email $EMAIL \
  --agree-tos \
  --non-interactive \
  --preferred-challenges http

# Copy certificates
echo "Step 5: Copying certificates..."
cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem /root/certbot/conf/fullchain.pem
cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem /root/certbot/conf/privkey.pem
cp -L /etc/letsencrypt/live/$DOMAIN/chain.pem /root/certbot/conf/chain.pem
chmod 644 /root/certbot/conf/*.pem

# Create nginx config for reverse proxy
echo "Step 6: Creating nginx reverse proxy configuration..."
cat > /root/nginx-https.conf << 'NGINX_CONFIG'
upstream sa_frontend {
    server sa-frontend:80;
}

upstream sa_backend {
    server sa-backend:3040;
}

upstream sa_ai {
    server sa-ai:5040;
}

upstream am_frontend {
    server am-frontend:80;
}

upstream am_backend {
    server am-backend:4040;
}

# Redirect HTTP to HTTPS
server {
    listen 80;
    server_name _;
    return 301 https://$host$request_uri;
}

# HTTPS for Stock Analyzer Frontend
server {
    listen 443 ssl http2;
    server_name gogreenerday.com www.gogreenerday.com;

    ssl_certificate /etc/nginx/conf.d/fullchain.pem;
    ssl_certificate_key /etc/nginx/conf.d/privkey.pem;
    ssl_chain_certificate /etc/nginx/conf.d/chain.pem;

    # SSL Configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Frontend
    location / {
        proxy_pass http://sa_frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Backend API
    location /api/ {
        proxy_pass http://sa_backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Socket.IO
    location /socket.io {
        proxy_pass http://sa_backend/socket.io;
        proxy_http_version 1.1;
        proxy_buffering off;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "Upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # AI Service
    location /ai/ {
        proxy_pass http://sa_ai/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Agent Monitor on same domain (optional)
server {
    listen 443 ssl http2;
    server_name gogreenerday.com www.gogreenerday.com;

    ssl_certificate /etc/nginx/conf.d/fullchain.pem;
    ssl_certificate_key /etc/nginx/conf.d/privkey.pem;

    # Agent Monitor on different port approach or subdomain
    # For now, access via separate ports: am-frontend:8040, am-backend:4040
}
NGINX_CONFIG

# Update domain in config
sed -i "s/gogreenerday.com/$DOMAIN/g" /root/nginx-https.conf

# Add nginx service to docker-compose
echo "Step 7: Adding nginx reverse proxy to docker-compose..."
cd $APP_DIR

# Create docker-compose override for nginx
cat > docker-compose.override.yml << 'COMPOSE_CONFIG'
version: '3.8'
services:
  nginx-reverse-proxy:
    image: nginx:alpine
    container_name: nginx-reverse-proxy
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - /root/nginx-https.conf:/etc/nginx/conf.d/default.conf:ro
      - /root/certbot/conf:/etc/nginx/conf.d:ro
    depends_on:
      - sa-frontend
      - sa-backend
      - sa-ai
      - am-frontend
      - am-backend
    networks:
      - stock-network
    restart: unless-stopped
COMPOSE_CONFIG

# Restart docker-compose with nginx
echo "Step 8: Starting nginx reverse proxy..."
docker compose up -d nginx-reverse-proxy

# Wait for nginx to start
sleep 3

# Restart frontend
echo "Step 9: Restarting frontend..."
docker compose up -d sa-frontend

# Setup certificate renewal
echo "Step 10: Setting up certificate auto-renewal..."
cat > /root/renew-certs.sh << 'RENEWAL_SCRIPT'
#!/bin/bash
certbot renew --quiet
docker compose -f /root/agentic-ai/docker-compose.yml restart nginx-reverse-proxy
RENEWAL_SCRIPT
chmod +x /root/renew-certs.sh

# Add to crontab (renew at 2 AM daily)
(crontab -l 2>/dev/null | grep -v "renew-certs.sh"; echo "0 2 * * * /root/renew-certs.sh") | crontab -

echo ""
echo "=== HTTPS Setup Complete! ==="
echo ""
echo "✅ Certificate installed for: $DOMAIN"
echo "✅ Nginx reverse proxy running"
echo "✅ Auto-renewal configured"
echo ""
echo "Access your app:"
echo "  https://$DOMAIN"
echo "  https://$DOMAIN:443"
echo ""
echo "Agent Monitor (direct):"
echo "  http://$DOMAIN:8040 (Agent Monitor Frontend)"
echo "  http://$DOMAIN:4040 (Agent Monitor Backend)"
echo ""
echo "Certificate details:"
certbot certificates
