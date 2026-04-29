#!/bin/bash
set -e

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "ERROR: .env not found. Copy .env.example and fill in your API keys:"
  echo "  cp .env.example .env"
  exit 1
fi

source .env
if [ -z "$OPENROUTER_API_KEY" ]; then
  echo "ERROR: OPENROUTER_API_KEY is not set in .env"
  exit 1
fi

if [ ! -d "venv" ]; then
  echo "Creating virtual environment..."
  python3 -m venv venv
fi

source venv/bin/activate

echo "Checking dependencies..."
pip install -q -r requirements.txt

echo ""
echo "Starting SA-AI API on http://localhost:8000"
echo ""
PYTHONPATH=src uvicorn api:app --host 0.0.0.0 --port 5040 "$@"
