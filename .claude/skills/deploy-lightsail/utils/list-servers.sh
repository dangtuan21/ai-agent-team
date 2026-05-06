#!/bin/bash
# deploy-lightsail skill - list servers script

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UTILS_DIR="$SCRIPT_DIR/utils"
source "$UTILS_DIR/helpers.sh"

echo ""
echo "📋 Configured AWS Lightsail Servers"
echo "==================================="
echo ""

list_servers

echo "Commands:"
echo "  deploy-lightsail add-server <name> <ip> [key-path]  - Add a new server"
echo "  deploy-lightsail deploy <server-name>               - Deploy to server"
echo "  deploy-lightsail check-health <server-name>         - Check server health"
echo "  deploy-lightsail view-logs <server-name> [service]  - View service logs"