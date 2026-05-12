#!/bin/bash

# Let's Encrypt SSL Setup Script for ai-agent-team
# This script sets up SSL certificates using certbot

set -e

DOMAIN=$1
if [ -z "$DOMAIN" ]; then
    echo "Usage: $0 <domain>"
    echo "Example: $0 your-domain.com"
    exit 1
fi

echo "Setting up SSL for domain: $DOMAIN"

# Install certbot
echo "Installing certbot..."
sudo apt update
sudo apt install certbot -y

# Create certbot directories
echo "Creating certbot directories..."
sudo mkdir -p /home/admin/certbot/www
sudo mkdir -p /home/admin/certbot/conf

# Stop nginx to free up port 80
echo "Stopping nginx..."
cd /home/admin
sudo docker compose stop nginx

# Get certificate using standalone mode
echo "Obtaining SSL certificate..."
sudo certbot certonly --standalone -d $DOMAIN -d www.$DOMAIN --email your-email@example.com --agree-tos --non-interactive

# Copy certificates to certbot directories
echo "Copying certificates..."
sudo cp -L /etc/letsencrypt/live/$DOMAIN/fullchain.pem /home/admin/certbot/conf/
sudo cp -L /etc/letsencrypt/live/$DOMAIN/privkey.pem /home/admin/certbot/conf/
sudo cp -L /etc/letsencrypt/live/$DOMAIN/chain.pem /home/admin/certbot/conf/

# Set proper permissions
sudo chmod 644 /home/admin/certbot/conf/*.pem

# Update nginx config with actual domain
echo "Updating nginx configuration..."
sed -i "s/your-domain.com/$DOMAIN/g" /home/admin/nginx-https.conf

# Restart nginx
echo "Restarting nginx..."
sudo docker compose up -d nginx

# Verify certificate
echo "Verifying certificate..."
sudo ls -la /etc/letsencrypt/live/$DOMAIN/

echo "SSL setup complete!"
echo "Your site should now be accessible at https://$DOMAIN"
