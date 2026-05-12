# HTTPS Deployment Guide for ai-agent-team

This guide explains how to deploy the ai-agent-team to AWS Lightsail with HTTPS support using Let's Encrypt SSL certificates.

## Overview

The HTTPS deployment uses:
- **Nginx reverse proxy** with SSL/TLS termination
- **Let's Encrypt** for free SSL certificates
- **Certbot** for certificate management and auto-renewal
- **Docker Compose** for container orchestration

## Prerequisites

- AWS Lightsail instance (recommended: 1 GB Memory, 2 vCPUs, 40 GB SSD)
- SSH key downloaded from Lightsail console
- Custom domain name (e.g., `your-domain.com`)
- DNS configured to point to your Lightsail instance IP
- Environment files configured for all services

## Architecture

```
Internet (Port 443/80)
    |
    v
Nginx (Reverse Proxy with SSL)
    |
    +-- /                    → sa-frontend     (React)          :6040
    +-- /api/                → sa-backend      (Fastify)        :3040
    +-- /socket.io/          → sa-backend      (Socket.io)      :3040
    +-- /monitor/            → am-frontend     (React)          :8040
    +-- /api/monitor/        → am-backend      (Express)        :4040

Internal services (no external ports):
    sa-backend  ──►  sa-ai       (FastAPI)       :5040
    am-backend  ──►  sa-ai logs  (volume mount)
```

## Quick Start

### 1. Configure DNS

At your domain registrar, add these records:

| Type | Name | Value |
|------|------|-------|
| A    | @    | <your-lightsail-ip> |
| A    | www  | <your-lightsail-ip> |

Wait 5-10 minutes for DNS to propagate.

### 2. Deploy with HTTPS

```bash
cd cloud-deploy
chmod +x deploy-lightsail-https.sh
./deploy-lightsail-https.sh <server-ip> <domain> [ssh-key-path]
```

Example:
```bash
./deploy-lightsail-https.sh 44.200.36.100 stockanalyzer.com ~/.ssh/lightsail-key.pem
```

The script will:
- Install Docker and Docker Compose
- Install Certbot
- Copy source code to the server
- Build and start all containers
- Obtain SSL certificates from Let's Encrypt
- Configure nginx with SSL
- Set up automatic SSL renewal

### 3. Configure Firewall

After deployment, open ports in the Lightsail console:

1. Go to Lightsail console → your instance → Networking tab
2. Under "Firewall", add rules for:
   - **TCP: 22** (SSH)
   - **TCP: 80** (HTTP)
   - **TCP: 443** (HTTPS)
3. Set source to "All" (0.0.0.0/0)
4. Save

### 4. Access Services

- Stock Analyzer Frontend: `https://your-domain.com`
- Stock Analyzer Backend API: `https://your-domain.com/api/`
- Stock Analyzer AI: Internal (no direct access)
- Agent Monitor Frontend: `https://your-domain.com/monitor/`
- Agent Monitor Backend: `https://your-domain.com/api/monitor/`

## Manual SSL Setup (Alternative)

If you prefer to set up SSL manually after initial deployment:

### Step 1: Deploy without SSL

```bash
./deploy-lightsail.sh <server-ip> <ssh-key-path>
```

### Step 2: SSH into the server

```bash
ssh -i <key.pem> admin@<server-ip>
```

### Step 3: Install certbot

```bash
sudo apt update
sudo apt install certbot -y
```

### Step 4: Obtain SSL certificate

```bash
# Stop nginx to free port 80
cd /home/admin
sudo docker compose stop nginx

# Get certificate
sudo certbot certonly --standalone -d your-domain.com -d www.your-domain.com

# Copy certificates to certbot directories
sudo cp -L /etc/letsencrypt/live/your-domain.com/fullchain.pem /home/admin/certbot/conf/
sudo cp -L /etc/letsencrypt/live/your-domain.com/privkey.pem /home/admin/certbot/conf/
sudo cp -L /etc/letsencrypt/live/your-domain.com/chain.pem /home/admin/certbot/conf/

# Set permissions
sudo chmod 644 /home/admin/certbot/conf/*.pem
```

### Step 5: Update nginx config

Edit `/home/admin/nginx-https.conf` and replace `your-domain.com` with your actual domain.

### Step 6: Restart nginx

```bash
sudo docker compose stop nginx
sudo docker compose rm -f nginx
sudo docker compose up -d nginx
```

### Step 7: Set up auto-renewal

```bash
# Create renewal hook
sudo mkdir -p /etc/letsencrypt/renewal-hooks/post
sudo bash -c 'cat > /etc/letsencrypt/renewal-hooks/post/restart-nginx.sh << EOF
#!/bin/bash
cd /home/admin
sudo docker compose stop nginx
sudo docker compose rm -f nginx
sudo docker compose up -d nginx
EOF'
sudo chmod +x /etc/letsencrypt/renewal-hooks/post/restart-nginx.sh

# Test renewal
sudo certbot renew --dry-run
```

## SSL Certificate Renewal

Let's Encrypt certificates are valid for 90 days. Certbot automatically renews them.

### Check renewal status

```bash
ssh -i <key.pem> admin@<server-ip> "sudo certbot certificates"
```

### Manually renew

```bash
ssh -i <key.pem> admin@<server-ip> "sudo certbot renew"
```

### Test renewal

```bash
ssh -i <key.pem> admin@<server-ip> "sudo certbot renew --dry-run"
```

## Updating Deployments

### Update code and redeploy

```bash
# Make changes locally
git add <files>
git commit -m "your message"
git push origin main

# Redeploy
cd cloud-deploy
./deploy-lightsail-https.sh <server-ip> <domain> <ssh-key-path>
```

### Update specific service only

```bash
ssh -i <key.pem> admin@<server-ip>
cd /home/admin

# Rebuild specific service
sudo docker compose up -d --no-deps --build sa-frontend
sudo docker compose up -d --no-deps --build sa-backend
sudo docker compose up -d --no-deps --build sa-ai
sudo docker compose up -d --no-deps --build am-frontend
sudo docker compose up -d --no-deps --build am-backend

# Restart nginx (config changes)
sudo docker compose stop nginx
sudo docker compose rm -f nginx
sudo docker compose up -d nginx
```

## Troubleshooting

### Certificate not working

```bash
# Check certificate files
ssh -i <key.pem> admin@<server-ip> "ls -la /home/admin/certbot/conf/"

# Check nginx logs
ssh -i <key.pem> admin@<server-ip> "sudo docker compose logs nginx"

# Restart nginx
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose restart nginx"
```

### Port 80 already in use

```bash
# Check what's using port 80
ssh -i <key.pem> admin@<server-ip> "sudo netstat -tlnp | grep :80"

# Stop the service and retry SSL setup
```

### Container won't start

```bash
# Check logs
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose logs -f"

# Check container status
ssh -i <key.pem> admin@<server-ip> "cd /home/admin && sudo docker compose ps"
```

### SSL renewal not working

```bash
# Check certbot timer
ssh -i <key.pem> admin@<server-ip> "sudo systemctl status certbot.timer"

# Manually enable timer
ssh -i <key.pem> admin@<server-ip> "sudo systemctl enable certbot.timer"
ssh -i <key.pem> admin@<server-ip> "sudo systemctl start certbot.timer"
```

## Security Best Practices

1. **Keep SSH keys secure**: Never commit them to git
2. **Use strong passwords**: For all environment variables
3. **Regular updates**: Keep Docker and OS packages updated
4. **Monitor logs**: Regularly check application and nginx logs
5. **Backup data**: Regularly backup MongoDB data
6. **Firewall rules**: Only open necessary ports (22, 80, 443)

## Cost Estimation

- Lightsail instance (medium_2_0): ~$10/month
- Static IP: Free
- MongoDB Atlas (free tier): Free
- SSL certificates: Free (Let's Encrypt)
- **Total**: ~$10/month

## File Structure

```
cloud-deploy/
├── deploy-lightsail.sh          # HTTP deployment (original)
├── deploy-lightsail-https.sh    # HTTPS deployment (new)
├── docker-compose.yml           # Docker services config
├── nginx-https.conf             # Nginx HTTPS config
├── nginx-domain.conf            # Nginx HTTP config (original)
├── setup-ssl.sh                 # Manual SSL setup script
├── ssl-renewal-hook.sh          # SSL renewal hook
├── certbot/                     # SSL certificates (created on server)
│   ├── www/                     # ACME challenge directory
│   └── conf/                    # Certificate files
└── HTTPS-DEPLOYMENT.md          # This file
```

## Comparison with honey-talker Deployment

The ai-agent-team deployment follows the same pattern as honey-talker (bibeereal.com):

- Both use nginx reverse proxy with Let's Encrypt
- Both use certbot for SSL management
- Both have auto-renewal hooks
- Both use Docker Compose for orchestration

Key differences:
- ai-agent-team has more services (5 vs 6 in honey-talker)
- ai-agent-team uses different port mappings
- ai-agent-team has agent monitor services
