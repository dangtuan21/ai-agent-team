#!/bin/bash

# Test script for compression feature
# This script demonstrates the difference between compressed and non-compressed API calls

API_URL="http://localhost:3040/api/ai/analyze"
SYMBOL="AAPL"
QUERY="What price should I buy $SYMBOL at?"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${BLUE}Testing Headroom Compression Toggle${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""

# Test 1: WITHOUT Compression
echo -e "${GREEN}Test 1: WITHOUT Compression${NC}"
echo "Sending request with compression_enabled=false..."
echo ""

curl -X POST $API_URL \
  -H "Content-Type: application/json" \
  -d '{
    "query": "'"$QUERY"'",
    "compression_enabled": false
  }' | jq '.compression // {status: "disabled"}'

echo ""
echo ""

# Test 2: WITH Compression
echo -e "${GREEN}Test 2: WITH Compression${NC}"
echo "Sending request with compression_enabled=true..."
echo ""

curl -X POST $API_URL \
  -H "Content-Type: application/json" \
  -d '{
    "query": "'"$QUERY"'",
    "compression_enabled": true
  }' | jq '.compression'

echo ""
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}✓ Comparison complete!${NC}"
echo -e "${BLUE}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
