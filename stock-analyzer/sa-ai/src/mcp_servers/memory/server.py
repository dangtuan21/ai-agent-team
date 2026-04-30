"""MCP server: persistent user memory — watchlist, preferences, past analyses."""
import json
import sys
import logging
import os
import urllib.parse
from datetime import datetime
from mcp.server.fastmcp import FastMCP
from core.mongodb import get_db

mcp = FastMCP("memory")

logging.basicConfig(stream=sys.stderr, level=logging.DEBUG,
                    format="%(asctime)s [%(levelname)s] mcp.memory — %(message)s",
                    datefmt="%H:%M:%S")
log = logging.getLogger("mcp.memory")

log.info("Memory MCP server using MongoDB")


async def _ensure_indexes():
    """Ensure MongoDB indexes are created."""
    db = await get_db()
    await db.watchlist.create_index([("symbol", 1)])
    await db.analyses.create_index([("symbol", 1), ("created_at", -1)])


@mcp.tool()
async def add_to_watchlist(symbol: str) -> str:
    """Add a stock symbol to the user's watchlist."""
    log.debug("add_to_watchlist | symbol=%s", symbol)
    try:
        db = await get_db()
        await db.watchlist.update_one(
            {"symbol": symbol.upper()},
            {"$set": {"symbol": symbol.upper(), "added_at": datetime.now().isoformat()}},
            upsert=True
        )
        log.debug("add_to_watchlist OK | symbol=%s", symbol)
        return json.dumps({"status": "added", "symbol": symbol.upper()})
    except Exception as e:
        log.error("add_to_watchlist error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
async def get_watchlist() -> str:
    """Return all symbols currently on the user's watchlist."""
    log.debug("get_watchlist called")
    try:
        db = await get_db()
        cursor = db.watchlist.find().sort("added_at", -1)
        results = []
        async for doc in cursor:
            results.append({"symbol": doc["symbol"], "added_at": doc["added_at"]})
        log.debug("get_watchlist OK | count=%d", len(results))
        return json.dumps(results)
    except Exception as e:
        log.error("get_watchlist error | %s", e)
        return json.dumps({"error": str(e)})


@mcp.tool()
async def save_analysis(symbol: str, query: str, result: str) -> str:
    """Persist a completed stock analysis to memory for future reference."""
    log.debug("save_analysis | symbol=%s query=%s", symbol, query[:60])
    try:
        db = await get_db()
        await db.analyses.insert_one({
            "symbol": symbol.upper(),
            "query": query,
            "result": result,
            "created_at": datetime.now().isoformat()
        })
        log.debug("save_analysis OK | symbol=%s", symbol)
        return json.dumps({"status": "saved", "symbol": symbol.upper()})
    except Exception as e:
        log.error("save_analysis error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
async def get_past_analyses(symbol: str, limit: int = 3) -> str:
    """Retrieve previous analyses for a symbol."""
    log.debug("get_past_analyses | symbol=%s limit=%d", symbol, limit)
    try:
        db = await get_db()
        cursor = db.analyses.find(
            {"symbol": symbol.upper()}
        ).sort("created_at", -1).limit(limit)
        results = []
        async for doc in cursor:
            results.append({
                "query": doc["query"],
                "result": doc["result"],
                "created_at": doc["created_at"]
            })
        log.debug("get_past_analyses OK | symbol=%s rows=%d", symbol, len(results))
        return json.dumps(results)
    except Exception as e:
        log.error("get_past_analyses error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
async def set_preference(key: str, value: str) -> str:
    """Store a user preference (e.g. risk_tolerance=conservative)."""
    log.debug("set_preference | key=%s value=%s", key, value)
    try:
        db = await get_db()
        await db.preferences.update_one(
            {"key": key},
            {"$set": {"key": key, "value": value}},
            upsert=True
        )
        log.debug("set_preference OK | key=%s", key)
        return json.dumps({"status": "saved", "key": key, "value": value})
    except Exception as e:
        log.error("set_preference error | key=%s error=%s", key, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
async def get_preference(key: str) -> str:
    """Retrieve a stored user preference."""
    log.debug("get_preference | key=%s", key)
    try:
        db = await get_db()
        doc = await db.preferences.find_one({"key": key})
        value = doc["value"] if doc else None
        log.debug("get_preference OK | key=%s value=%s", key, value)
        return json.dumps({"key": key, "value": value})
    except Exception as e:
        log.error("get_preference error | key=%s error=%s", key, e)
        return json.dumps({"error": str(e)})


if __name__ == "__main__":
    log.info("memory MCP server starting")
    mcp.run(transport="stdio")
