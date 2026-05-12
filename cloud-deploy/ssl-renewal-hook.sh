#!/bin/bash

# SSL Certificate Renewal Hook
# This script is called by certbot after successful certificate renewal
# It restarts nginx to load the new certificates

set -e

echo "SSL certificate renewed, restarting nginx..."

# Navigate to project directory
cd /home/admin

# Stop nginx
sudo docker compose stop nginx

# Remove nginx container
sudo docker compose rm -f nginx

# Start nginx with new certificates
sudo docker compose up -d nginx

echo "Nginx restarted successfully with new SSL certificates"
