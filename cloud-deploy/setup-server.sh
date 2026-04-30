#!/bin/bash
# First-time server setup: nginx config + SSL certs
# Usage: ./setup-server.sh [/path/to/key.pem]
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
KEY=${1:-"$HOME/.ssh/honey-talker-key.pem"}
SERVER="ubuntu@23.21.145.204"
NGINX_CONF="/home/ubuntu/honey-talker/nginx/nginx.conf"

echo "==> Step 1: Add HTTP-only server blocks (for ACME challenge)..."
ssh -i "$KEY" "$SERVER" "sudo cp $NGINX_CONF ${NGINX_CONF}.bak"
ssh -i "$KEY" "$SERVER" "
  if ! grep -q 'stock.bibeereal.com' $NGINX_CONF; then
    sudo tee -a $NGINX_CONF > /dev/null <<'EOF'

server {
    listen 80;
    server_name stock.bibeereal.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://\$host\$request_uri; }
}
EOF
    echo 'stock HTTP block added'
  fi

  if ! grep -q 'apm.bibeereal.com' $NGINX_CONF; then
    sudo tee -a $NGINX_CONF > /dev/null <<'EOF'

server {
    listen 80;
    server_name apm.bibeereal.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://\$host\$request_uri; }
}
EOF
    echo 'apm HTTP block added'
  fi
"

echo "==> Step 2: Reload nginx..."
ssh -i "$KEY" "$SERVER" "sudo docker kill -s HUP ht-nginx"

echo "==> Step 3: Get SSL certificates..."
ssh -i "$KEY" "$SERVER" "
  sudo certbot certonly --webroot -w /var/www/certbot \
    -d stock.bibeereal.com --non-interactive --agree-tos -m dangtuan21@gmail.com
  sudo certbot certonly --webroot -w /var/www/certbot \
    -d apm.bibeereal.com --non-interactive --agree-tos -m dangtuan21@gmail.com
"

echo "==> Step 4: Upload and append HTTPS server blocks..."
scp -i "$KEY" "$SCRIPT_DIR/nginx-stock.conf" "$SCRIPT_DIR/nginx-apm.conf" "$SERVER:~"
ssh -i "$KEY" "$SERVER" "
  # Replace the plain HTTP blocks with full HTTP+HTTPS configs
  sudo cp $NGINX_CONF ${NGINX_CONF}.pre-https

  # Remove the temporary HTTP-only blocks we added in step 1
  sudo python3 -c \"
import re
with open('$NGINX_CONF') as f:
    content = f.read()
# Remove the temporary HTTP-only blocks for our subdomains
content = re.sub(r'\nserver \{[^}]*server_name stock\.bibeereal\.com[^}]*\}\n', '', content, flags=re.DOTALL)
content = re.sub(r'\nserver \{[^}]*server_name apm\.bibeereal\.com[^}]*\}\n', '', content, flags=re.DOTALL)
with open('$NGINX_CONF', 'w') as f:
    f.write(content)
\"

  # Append the full configs (HTTP redirect + HTTPS)
  cat ~/nginx-stock.conf | sudo tee -a $NGINX_CONF > /dev/null
  cat ~/nginx-apm.conf   | sudo tee -a $NGINX_CONF > /dev/null
"

echo "==> Step 5: Reload nginx with HTTPS config..."
ssh -i "$KEY" "$SERVER" "sudo docker kill -s HUP ht-nginx"

echo ""
echo "Server setup complete. Now run ./deploy.sh"
