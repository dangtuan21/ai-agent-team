#!/bin/bash
# Run the whole stack locally WITHOUT Docker.
#
#   ./startall.sh         start everything (Ctrl-C stops everything)
#   ./startall.sh stop    stop anything still running on the service ports (same as ./stopall.sh)
#   ./restartall.sh       stop, then start again
#
#   sa-ai        http://localhost:5040/docs   (Python, FastAPI)
#   sa-backend   http://localhost:3040/docs   (Node, Fastify)
#   sa-frontend  http://localhost:6040        (Vite)
#   am-backend   http://localhost:4040/health (Node, Express)
#   am-frontend  http://localhost:8040        (Vite)
#
# Service output goes to logs/<service>.log. sa-ai's agent log goes to logs/sa-ai/sa-ai.log,
# which the Agent Monitor watches. Requires Node 20+ and Python 3.12+ (pandas-ta needs 3.12).
# Written for macOS's default bash 3.2.

ROOT="$(cd "$(dirname "$0")" && pwd)"
LOGS="$ROOT/logs"
SA_AI="$ROOT/stock-analyzer/sa-ai"
SA_BE="$ROOT/stock-analyzer/sa-backend"
SA_FE="$ROOT/stock-analyzer/sa-frontend"
AM_BE="$ROOT/agent-monitor/am-backend"
AM_FE="$ROOT/agent-monitor/am-frontend"
PORTS="5040 3040 6040 4040 8040"
NAMES=""
PIDS=""

free_ports() {
  for p in $PORTS; do
    pids=$(lsof -ti tcp:"$p" -sTCP:LISTEN 2>/dev/null)
    if [ -n "$pids" ]; then
      echo "  stopping process on port $p (PID $(echo $pids | tr '\n' ' '))"
      kill $pids 2>/dev/null
    fi
  done
  sleep 1
}

if [ "${1:-}" = "stop" ]; then
  echo "==> Stopping services"
  free_ports
  exit 0
fi

STOPPING=0
cleanup() {
  [ "$STOPPING" = 1 ] && return
  STOPPING=1
  echo ""
  echo "==> Stopping all services..."
  for pid in $PIDS; do
    pkill -P "$pid" 2>/dev/null
    kill "$pid" 2>/dev/null
  done
  free_ports >/dev/null   # catch any grandchildren (vite/tsx/ts-node) still holding ports
  [ "$(cat "$LOGS/.startall.pid" 2>/dev/null)" = "$$" ] && rm -f "$LOGS/.startall.pid"
  echo "    done."
}
trap cleanup EXIT
trap 'exit 130' INT TERM

fail() { echo "ERROR: $*"; exit 1; }

# start <name> <dir> <command...> : run in background, output to logs/<name>.log
start() {
  name=$1; dir=$2; shift 2
  ( cd "$dir" && exec "$@" ) > "$LOGS/$name.log" 2>&1 &
  NAMES="$NAMES $name"
  PIDS="$PIDS $!"
  eval "PID_$(echo "$name" | tr '-' '_')=$!"
}

# wait_up <name> <url> [timeout seconds]
wait_up() {
  name=$1; url=$2; timeout=${3:-60}
  pid=$(eval echo "\$PID_$(echo "$name" | tr '-' '_')")
  for _ in $(seq 1 "$timeout"); do
    curl -s -o /dev/null "$url" && { printf "  %-12s up      %s\n" "$name" "$url"; return 0; }
    kill -0 "$pid" 2>/dev/null || break
    sleep 1
  done
  echo "  $name FAILED to start - last lines of logs/$name.log:"
  tail -20 "$LOGS/$name.log" | sed 's/^/    /'
  exit 1
}

# npm install only when node_modules is missing or package-lock.json changed
npm_deps() {
  dir=$1
  if [ ! -d "$dir/node_modules" ] || [ "$dir/package-lock.json" -nt "$dir/node_modules/.package-lock.json" ]; then
    echo "  installing npm packages in ${dir#$ROOT/}"
    ( cd "$dir" && npm install --no-audit --no-fund >/dev/null 2>&1 ) || fail "npm install failed in ${dir#$ROOT/}"
  fi
}

# ── Checks ────────────────────────────────────────────────────────────────────
echo "==> Checking prerequisites"
command -v node >/dev/null || fail "Node.js not found (need 20+)"
command -v npm  >/dev/null || fail "npm not found"
[ -f "$SA_AI/.env" ] || fail "stock-analyzer/sa-ai/.env is missing (copy .env.example and fill it in)"
[ -f "$SA_BE/.env" ] || fail "stock-analyzer/sa-backend/.env is missing (copy .env.example and fill it in)"
mkdir -p "$LOGS/sa-ai"
echo $$ > "$LOGS/.startall.pid"   # lets stopall.sh find this script

echo "==> Freeing ports $PORTS"
free_ports

# ── Python env for sa-ai ──────────────────────────────────────────────────────
echo "==> Preparing sa-ai (Python)"
cd "$SA_AI" || fail "missing $SA_AI"
if [ ! -x venv/bin/python ] || ! venv/bin/python -c 'import sys; sys.exit(sys.version_info < (3,12))' 2>/dev/null; then
  rm -rf venv
  PY=""
  for c in python3.12 python3.13 python3.14 python3; do
    command -v "$c" >/dev/null || continue
    "$c" -c 'import sys; sys.exit(sys.version_info < (3,12))' 2>/dev/null || continue
    if "$c" -m venv venv 2>/dev/null && [ -x venv/bin/pip ]; then PY=$c; break; fi
    rm -rf venv
  done
  if [ -z "$PY" ] && command -v uv >/dev/null; then uv venv -q -p 3.12 venv && PY=uv; fi
  [ -n "$PY" ] || fail "could not create a Python 3.12+ virtualenv (install it: brew install python@3.12)"
  echo "  created venv with $PY"
fi
REQ_HASH=$(cat requirements.txt | shasum | cut -d' ' -f1)
if [ "$(cat venv/.requirements-hash 2>/dev/null)" != "$REQ_HASH" ]; then
  echo "  installing Python packages"
  if [ -x venv/bin/pip ]; then venv/bin/pip install -q -r requirements.txt
  else VIRTUAL_ENV="$SA_AI/venv" uv pip install -q -r requirements.txt; fi || fail "pip install failed"
  echo "$REQ_HASH" > venv/.requirements-hash
fi

# ── Node packages ─────────────────────────────────────────────────────────────
echo "==> Checking npm packages"
for d in "$SA_BE" "$SA_FE" "$AM_BE" "$AM_FE"; do npm_deps "$d"; done

# ── Start services ────────────────────────────────────────────────────────────
echo "==> Starting services (output in logs/)"

start sa-ai "$SA_AI" env LOG_FILE="$LOGS/sa-ai/sa-ai.log" PYTHONPATH=src \
  venv/bin/uvicorn api:app --host 0.0.0.0 --port 5040
wait_up sa-ai http://localhost:5040/docs 90

start sa-backend "$SA_BE" npm run dev
wait_up sa-backend http://localhost:3040/docs 90

start sa-frontend "$SA_FE" npm run dev
wait_up sa-frontend http://localhost:6040 60

start am-backend "$AM_BE" env PORT=4040 LOG_DIRS="$LOGS/sa-ai" CONFIG_DIR="$AM_BE/src/config" \
  AGENT_TIMEOUT=300 RETENTION_DAYS=7 npm run dev
wait_up am-backend http://localhost:4040/health 60

start am-frontend "$AM_FE" npm run dev
wait_up am-frontend http://localhost:8040 60

cat <<MSG

==> All services running
    Stock Analyzer  http://localhost:6040
    Agent Monitor   http://localhost:8040
    Logs            logs/<service>.log   (agent log: logs/sa-ai/sa-ai.log)
    Press Ctrl-C to stop everything.

MSG

# Keep running; report if a service dies
while true; do
  sleep 3
  set -- $PIDS
  for name in $NAMES; do
    pid=$1; shift
    if ! kill -0 "$pid" 2>/dev/null; then
      echo "!! $name stopped unexpectedly - last lines of logs/$name.log:"
      tail -15 "$LOGS/$name.log" | sed 's/^/    /'
      PIDS=$(echo " $PIDS " | sed "s/ $pid / /")
      NAMES=$(echo " $NAMES " | sed "s/ $name / /")
    fi
  done
  [ -z "$(echo $PIDS)" ] && { echo "All services have stopped."; exit 1; }
done
