#!/bin/bash

PORTS=(3040 5040 6040 4040 8040)

echo "==> Checking ports..."
for port in "${PORTS[@]}"; do
  # Kill OS-level processes
  pids=$(lsof -ti :$port 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "    Killing process on port $port (PID $pids)"
    echo "$pids" | xargs kill -9 2>/dev/null || true
  fi
  # Stop Docker containers holding the port
  containers=$(docker ps --format '{{.Names}} {{.Ports}}' 2>/dev/null | grep ":${port}->" | awk '{print $1}' || true)
  if [ -n "$containers" ]; then
    echo "    Stopping Docker container on port $port: $containers"
    echo "$containers" | xargs docker stop 2>/dev/null || true
  fi
  if [ -z "$pids" ] && [ -z "$containers" ]; then
    echo "    Port $port is free"
  fi
done

echo ""
echo "==> Waiting for Docker to be ready..."
until docker ps &>/dev/null; do
  echo "    Docker not ready yet, retrying in 3s..."
  sleep 3
done
echo "    Docker is ready"

echo ""
echo "==> Starting all services..."
cd "$(dirname "$0")"
docker compose up --build
