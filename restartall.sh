#!/bin/bash
# Restart the whole local stack (no Docker): ./stopall.sh, then ./startall.sh.
#
#   ./restartall.sh       (Ctrl-C stops everything, same as startall.sh)

cd "$(dirname "$0")" || exit 1

./stopall.sh || { echo "Some ports are still in use - not starting. Check with: lsof -i :3040"; exit 1; }
echo ""
exec ./startall.sh "$@"
