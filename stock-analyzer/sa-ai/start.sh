#!/bin/bash
set -e

cd "$(dirname "$0")"

# Check .env exists
if [ ! -f .env ]; then
  echo "ERROR: .env not found. Copy .env.example and fill in your API key:"
  echo "  cp .env.example .env"
  exit 1
fi

# Check OPENROUTER_API_KEY is set
source .env
if [ -z "$OPENROUTER_API_KEY" ]; then
  echo "ERROR: OPENROUTER_API_KEY is not set in .env"
  exit 1
fi

# Create venv if it doesn't exist
if [ ! -d "venv" ]; then
  echo "Creating virtual environment..."
  python3 -m venv venv
fi

# Activate venv
source venv/bin/activate

# Install / sync dependencies
echo "Checking dependencies..."
pip install -q -r requirements.txt

# Run
echo ""
PYTHONPATH=src python src/main.py "$@"
