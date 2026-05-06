#!/bin/bash
# deploy-lightsail skill - main entry point
# Usage: deploy-lightsail deploy [server-name] --mode=[full|update|config|rollback] --env=[staging|production]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/../../.." && pwd)"  # Go up to project root
CONFIG_DIR="$SCRIPT_DIR/config"
UTILS_DIR="$SCRIPT_DIR/utils"

# Load skill utilities
source "$UTILS_DIR/helpers.sh"

# Parse command line arguments
SERVER_NAME=""
DEPLOY_MODE="full"
ENVIRONMENT="production"
DOMAIN=""
KEY_PATH=""

while [[ $# -gt 0 ]]; do
  case $1 in
    --mode=*)
      DEPLOY_MODE="${1#*=}"
      shift
      ;;
    --env=*)
      ENVIRONMENT="${1#*=}"
      shift
      ;;
    --domain=*)
      DOMAIN="${1#*=}"
      shift
      ;;
    --key=*)
      KEY_PATH="${1#*=}"
      shift
      ;;
    *)
      # First non-flag argument is server name
      if [[ -z "$SERVER_NAME" ]]; then
        SERVER_NAME="$1"
      fi
      shift
      ;;
  esac
done

# Validate environment
if [[ ! "$ENVIRONMENT" =~ ^(staging|production)$ ]]; then
  echo "Error: Invalid environment '$ENVIRONMENT'. Must be 'staging' or 'production'."
  exit 1
fi

# Validate deployment mode
if [[ ! "$DEPLOY_MODE" =~ ^(full|update|config|rollback)$ ]]; then
  echo "Error: Invalid deployment mode '$DEPLOY_MODE'. Must be 'full', 'update', 'config', or 'rollback'."
  exit 1
fi

# If no server specified, show available servers
if [[ -z "$SERVER_NAME" ]]; then
  echo "Error: Server name or IP address is required."
  echo ""
  echo "Available servers:"
  "$UTILS_DIR/list-servers.sh"
  echo ""
  echo "Usage: deploy-lightsail deploy <server-name> [--mode=full|update|config|rollback] [--env=staging|production] [--domain=example.com] [--key=/path/to/key.pem]"
  exit 1
fi

# Get server configuration
SERVER_CONFIG=$(get_server_config "$SERVER_NAME")
if [[ -z "$SERVER_CONFIG" ]]; then
  # Check if SERVER_NAME is an IP address
  if [[ "$SERVER_NAME" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "Info: Using IP address directly: $SERVER_NAME"
    SERVER_IP="$SERVER_NAME"
    if [[ -z "$KEY_PATH" ]]; then
      echo "Error: SSH key path is required when using IP address directly. Use --key=/path/to/key.pem"
      exit 1
    fi
  else
    echo "Error: Server '$SERVER_NAME' not found in configuration."
    echo ""
    echo "Available servers:"
    "$UTILS_DIR/list-servers.sh"
    exit 1
  fi
else
  SERVER_IP=$(echo "$SERVER_CONFIG" | jq -r '.ip')
  KEY_PATH=$(echo "$SERVER_CONFIG" | jq -r '.key_path // empty')
fi

# Validate SSH key
if [[ -z "$KEY_PATH" ]]; then
  KEY_PATH="$HOME/.ssh/lightsail-key.pem"
  echo "Info: Using default key path: $KEY_PATH"
fi

if [[ ! -f "$KEY_PATH" ]]; then
  echo "Error: SSH key file not found: $KEY_PATH"
  exit 1
fi

# Set SSH key permissions
chmod 600 "$KEY_PATH" 2>/dev/null || true

echo ""
echo "┌─────────────────────────────────────────────────────────┐"
echo "│            AWS Lightsail Deployment                     │"
echo "├─────────────────────────────────────────────────────────┤"
echo "│ Server:        $SERVER_NAME ($SERVER_IP)               "
echo "│ Environment:   $ENVIRONMENT                             "
echo "│ Mode:          $DEPLOY_MODE                             "
if [[ -n "$DOMAIN" ]]; then
  echo "│ Domain:        $DOMAIN                                 "
fi
echo "│ Key:           $KEY_PATH                                "
echo "└─────────────────────────────────────────────────────────┘"
echo ""

# Ask for confirmation
read -p "Proceed with deployment? (y/N): " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
  echo "Deployment cancelled."
  exit 0
fi

# Run deployment based on mode
case $DEPLOY_MODE in
  full)
    echo "Starting full deployment..."
    source "$UTILS_DIR/deploy-full.sh" "$SERVER_IP" "$KEY_PATH" "$ENVIRONMENT" "$DOMAIN"
    ;;
  update)
    echo "Starting update deployment..."
    source "$UTILS_DIR/deploy-update.sh" "$SERVER_IP" "$KEY_PATH"
    ;;
  config)
    echo "Starting configuration update..."
    source "$UTILS_DIR/deploy-config.sh" "$SERVER_IP" "$KEY_PATH" "$ENVIRONMENT"
    ;;
  rollback)
    echo "Starting rollback..."
    source "$UTILS_DIR/rollback.sh" "$SERVER_IP" "$KEY_PATH"
    ;;
esac

echo ""
echo "✅ Deployment completed successfully!"
echo ""
echo "Access your services:"
echo "  Stock Analyzer Frontend: http://$SERVER_IP:6040"
echo "  Stock Analyzer Backend:  http://$SERVER_IP:3040/docs"
echo "  Stock Analyzer AI:       http://$SERVER_IP:7040/docs"
echo "  Agent Monitor Frontend:  http://$SERVER_IP:8040"
echo "  Agent Monitor Backend:   http://$SERVER_IP:4040"
echo ""
if [[ -n "$DOMAIN" ]]; then
  echo "With domain:"
  echo "  https://$DOMAIN/stock-analyzer"
  echo "  https://$DOMAIN/agent-monitor"
  echo ""
fi
echo "To check logs: ssh -i $KEY_PATH admin@$SERVER_IP 'docker compose logs -f'"
echo "To check health: deploy-lightsail check-health $SERVER_NAME"