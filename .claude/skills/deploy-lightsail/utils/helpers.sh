#!/bin/bash
# deploy-lightsail skill - helper functions

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration files
CONFIG_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../config" && pwd)"
SERVERS_FILE="$CONFIG_DIR/servers.json"

# Initialize servers file if it doesn't exist
init_servers_file() {
  if [[ ! -f "$SERVERS_FILE" ]]; then
    echo '{"servers": {}}' > "$SERVERS_FILE"
  fi
}

# Get server configuration
get_server_config() {
  local server_name="$1"
  init_servers_file
  jq -r ".servers[\"$server_name\"] // empty" "$SERVERS_FILE"
}

# List all servers
list_servers() {
  init_servers_file
  echo "Configured servers:"
  echo ""

  local count=0
  local servers=$(jq -r '.servers | keys[]' "$SERVERS_FILE" 2>/dev/null)

  if [[ -z "$servers" ]]; then
    echo "  No servers configured."
    echo ""
    echo "To add a server: deploy-lightsail add-server <name> <ip> [key-path]"
    return
  fi

  for server in $servers; do
    count=$((count + 1))
    local config=$(get_server_config "$server")
    local ip=$(echo "$config" | jq -r '.ip')
    local key_path=$(echo "$config" | jq -r '.key_path // "default"')
    local last_deployed=$(echo "$config" | jq -r '.last_deployed // "never"')

    echo "  $count. $server"
    echo "     IP: $ip"
    echo "     Key: $key_path"
    echo "     Last deployed: $last_deployed"
    echo ""
  done
}

# Add a new server
add_server() {
  local name="$1"
  local ip="$2"
  local key_path="${3:-$HOME/.ssh/lightsail-key.pem}"

  if [[ -z "$name" || -z "$ip" ]]; then
    echo "Usage: add-server <name> <ip> [key-path]"
    return 1
  fi

  # Validate IP address format
  if [[ ! "$ip" =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "Error: Invalid IP address format: $ip"
    return 1
  fi

  # Check if key exists
  if [[ ! -f "$key_path" ]]; then
    echo "Warning: SSH key file not found: $key_path"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
      return 1
    fi
  fi

  init_servers_file

  # Add or update server
  jq --arg name "$name" \
     --arg ip "$ip" \
     --arg key_path "$key_path" \
     '.servers[$name] = {ip: $ip, key_path: $key_path, added: "'$(date -Iseconds)'"}' \
     "$SERVERS_FILE" > "$SERVERS_FILE.tmp" && mv "$SERVERS_FILE.tmp" "$SERVERS_FILE"

  echo "✅ Server '$name' added successfully."
  echo "   IP: $ip"
  echo "   Key: $key_path"
}

# Update server last deployed timestamp
update_last_deployed() {
  local server_name="$1"
  init_servers_file

  jq --arg name "$server_name" \
     --arg timestamp "$(date -Iseconds)" \
     '.servers[$name].last_deployed = $timestamp' \
     "$SERVERS_FILE" > "$SERVERS_FILE.tmp" && mv "$SERVERS_FILE.tmp" "$SERVERS_FILE"
}

# Check if a command exists
command_exists() {
  command -v "$1" >/dev/null 2>&1
}

# Print colored message
print_success() {
  echo -e "${GREEN}✅ $1${NC}"
}

print_error() {
  echo -e "${RED}❌ $1${NC}"
}

print_warning() {
  echo -e "${YELLOW}⚠️  $1${NC}"
}

print_info() {
  echo -e "${BLUE}ℹ️  $1${NC}"
}

# Check if required tools are installed
check_required_tools() {
  local missing_tools=()

  for tool in ssh scp rsync docker docker-compose jq; do
    if ! command_exists "$tool"; then
      missing_tools+=("$tool")
    fi
  done

  if [[ ${#missing_tools[@]} -gt 0 ]]; then
    print_error "Missing required tools: ${missing_tools[*]}"
    echo "Please install them before proceeding."
    return 1
  fi

  return 0
}

# Execute SSH command with error handling
ssh_cmd() {
  local server="$1"
  local key="$2"
  local cmd="$3"

  if ! ssh -i "$key" -o StrictHostKeyChecking=no -o ConnectTimeout=10 "$server" "$cmd"; then
    print_error "SSH command failed: $cmd"
    return 1
  fi

  return 0
}

# Execute SCP command with error handling
scp_cmd() {
  local key="$1"
  local src="$2"
  local dst="$3"

  if ! scp -i "$key" -o StrictHostKeyChecking=no -o ConnectTimeout=10 "$src" "$dst"; then
    print_error "SCP command failed: $src -> $dst"
    return 1
  fi

  return 0
}