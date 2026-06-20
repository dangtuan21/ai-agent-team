# Headroom Compression Testing Guide

This guide explains how to test the Headroom compression feature and see the before/after token differences.

## Quick Start

### Option 1: Run the Test Script
```bash
cd /Users/tuandang/Documents/Claude/Projects/ai-agent-team
chmod +x test-compression.sh
./test-compression.sh
```

### Option 2: Manual CURL Commands

#### WITHOUT Compression
```bash
curl -X POST http://localhost:3040/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What price should I buy AAPL at?",
    "compression_enabled": false
  }' | jq .
```

**Expected Response:**
```json
{
  "symbol": "AAPL",
  "recommendation": "...",
  "price": 195.50,
  "compression": null
}
```

#### WITH Compression
```bash
curl -X POST http://localhost:3040/api/ai/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "query": "What price should I buy AAPL at?",
    "compression_enabled": true
  }' | jq .
```

**Expected Response:**
```json
{
  "symbol": "AAPL",
  "recommendation": "...",
  "price": 195.50,
  "compression": {
    "total_original_tokens": 8520,
    "total_compressed_tokens": 1890,
    "total_savings_percent": 77.8,
    "by_agent": {
      "market_data": 78.2,
      "technical": 76.5,
      "fundamental": 79.1,
      "sentiment": 75.3,
      "risk": 79.8
    }
  }
}
```

## What's Being Measured

### Token Estimates
- **original_tokens**: Approximate tokens before compression (~1 token per 4 characters)
- **compressed_tokens**: Approximate tokens after compression
- **savings_percent**: Percentage reduction (original - compressed) / original × 100

### By Agent
Shows compression savings for each of the 5 agents:
- `market_data`: Price, volume, historical data
- `technical`: RSI, MACD, moving averages, support/resistance
- `fundamental`: P/E ratio, EPS, market cap, 52-week range
- `sentiment`: News articles, analyst ratings, sentiment score
- `risk`: Volatility, entry zone, stop-loss levels

## How It Works

### Compression Pipeline
```
Agent Output (text)
    ↓
Convert to JSON dict
    ↓
Remove verbose/low-value keys
    ↓
Keep important fields (symbol, recommendation, price, etc)
    ↓
Convert back to text
    ↓
Estimate token reduction
```

### Important Fields Preserved
When compressing, these fields are always kept:
- `symbol`
- `recommendation`
- `confidence`
- `price`
- `action`
- `rsi`, `macd` (technical)
- `support`, `resistance` (technical)
- `pe_ratio`, `eps` (fundamental)
- `sentiment_score` (sentiment)
- `volatility`, `entry_zone`, `stop_loss` (risk)

## Expected Results

### Typical Savings
- **Per Agent**: 75-80% token reduction
- **All Agents Combined**: 70-80% token reduction
- **Final Synthesis**: Proportional to input reduction

### Quality
- Answer quality: **Identical or nearly identical**
- Latency: **Same or slightly faster** (fewer tokens = faster API calls)
- Cost: **Proportional savings** (e.g., 75% fewer tokens ≈ 75% lower cost)

## Implementation Details

### Files Modified
1. **Python Backend (sa-ai)**
   - `src/compression/headroom_manager.py` - New compression module
   - `src/api.py` - Updated to accept `compression_enabled` parameter
   - `src/agents/orchestrator.py` - Integrated compression into the orchestration pipeline

2. **Node Backend (sa-backend)**
   - `src/routes/ai.ts` - Routes remain the same
   - `src/services/ai.service.ts` - Passes compression flag to Python
   - `src/validators/ai.validator.ts` - Updated schema with compression parameter
   - `src/types/index.ts` - Added CompressionMetrics type

### Default Behavior
- **Default**: `compression_enabled=true` (enabled by default)
- To disable: Pass `"compression_enabled": false` in request body

## Performance Benchmarks

Run multiple tests to establish baselines:

```bash
# Test 1: Run 5 times with compression
for i in {1..5}; do
  echo "Run $i (with compression)"
  curl -s -X POST http://localhost:3040/api/ai/analyze \
    -H "Content-Type: application/json" \
    -d '{"query":"Buy AAPL?","compression_enabled":true}' \
    | jq '.compression.total_savings_percent'
done

# Test 2: Run 5 times without compression
for i in {1..5}; do
  echo "Run $i (no compression)"
  curl -s -X POST http://localhost:3040/api/ai/analyze \
    -H "Content-Type: application/json" \
    -d '{"query":"Buy AAPL?","compression_enabled":false}' \
    | jq '.compression // "disabled"'
done
```

## Troubleshooting

### No compression metrics in response
- Ensure `compression_enabled: true` in request
- Check logs in `sa-ai` for compression errors
- Verify HeadroomManager is imported correctly

### Token counts seem off
- Token estimate uses `len(text) // 4` (1 token ≈ 4 characters)
- This is approximate; OpenRouter's actual tokenization may differ
- For exact counts, use OpenRouter's token counting API

### Compression making output worse
- This is a simple rule-based compressor
- If quality issues arise, consider tuning `preserve_keys` in HeadroomManager
- Can disable globally by setting `compression_enabled=false` in requests

## Next Steps

1. **A/B Testing**: Run both versions on the same stock and compare outputs
2. **Cost Analysis**: Track actual API costs with and without compression
3. **Fine-tuning**: Adjust `preserve_keys` based on your data patterns
4. **Production**: Consider making compression opt-in vs opt-out
