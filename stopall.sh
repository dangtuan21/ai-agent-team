#!/bin/bash
# Stop everything started by startall-nodocker.sh (no Docker).
#
#   ./stopall.sh
#
# 1. If startall-nodocker.sh is still running (PID in logs/.startall.pid), ask it to shut down;
#    it stops its own services.
# 2. Stop anything still listening on the service ports; force-kill if it doesn't exit within 5s.

PORTS="5040 3040 6040 4040 8040"   # sa-ai, sa-backend, sa-frontend, am-backend, am-frontend

port_pids() { lsof -ti tcp:"$1" -sTCP:LISTEN 2>/dev/null; }

echo "==> Stopping services"

ROOT="$(cd "$(dirname "$0")" && pwd)"
PIDFILE="$ROOT/logs/.startall.pid"
if [ -f "$PIDFILE" ]; then
  sup=$(cat "$PIDFILE")
  # only signal it if that PID really is startall-nodocker.sh (PIDs can be reused)
  if [ -n "$sup" ] && ps -p "$sup" -o command= 2>/dev/null | grep -q "startall-nodocker.sh"; then
    echo "  stopping startall-nodocker.sh (PID $sup)"
    kill -TERM "$sup" 2>/dev/null
    for _ in 1 2 3 4 5 6 7 8 9 10; do kill -0 "$sup" 2>/dev/null || break; sleep 1; done
  fi
  rm -f "$PIDFILE"
fi

stopped=0
for p in $PORTS; do
  pids=$(port_pids "$p")
  [ -z "$pids" ] && continue
  echo "  stopping port $p (PID $(echo $pids | tr '\n' ' '))"
  kill -TERM $pids 2>/dev/null
  stopped=1
done

if [ "$stopped" = 1 ]; then
  for _ in 1 2 3 4 5; do
    left=""
    for p in $PORTS; do [ -n "$(port_pids "$p")" ] && left="$left $p"; done
    [ -z "$left" ] && break
    sleep 1
  done
  for p in $left; do
    pids=$(port_pids "$p")
    [ -n "$pids" ] && { echo "  force-killing port $p (PID $(echo $pids | tr '\n' ' '))"; kill -KILL $pids 2>/dev/null; }
  done
fi

still=""
for p in $PORTS; do [ -n "$(port_pids "$p")" ] && still="$still $p"; done
if [ -n "$still" ]; then
  echo "  WARNING: still in use:$still"
  exit 1
fi
echo "  all ports free ($PORTS)"
