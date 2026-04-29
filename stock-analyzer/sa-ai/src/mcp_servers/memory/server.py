"""MCP server: persistent user memory — watchlist, preferences, past analyses."""
import json
import sys
import logging
import os
import sqlite3
from datetime import datetime
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("memory")

logging.basicConfig(stream=sys.stderr, level=logging.DEBUG,
                    format="%(asctime)s [%(levelname)s] mcp.memory — %(message)s",
                    datefmt="%H:%M:%S")
log = logging.getLogger("mcp.memory")

DB_PATH = os.path.join(os.path.dirname(__file__), "memory.db")
log.info("Database path: %s", DB_PATH)


def _conn() -> sqlite3.Connection:
    con = sqlite3.connect(DB_PATH)
    con.executescript("""
        CREATE TABLE IF NOT EXISTS watchlist (
            symbol TEXT PRIMARY KEY, added_at TEXT
        );
        CREATE TABLE IF NOT EXISTS analyses (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            symbol TEXT, query TEXT, result TEXT, created_at TEXT
        );
        CREATE TABLE IF NOT EXISTS preferences (
            key TEXT PRIMARY KEY, value TEXT
        );
    """)
    return con


@mcp.tool()
def add_to_watchlist(symbol: str) -> str:
    """Add a stock symbol to the user's watchlist."""
    log.debug("add_to_watchlist | symbol=%s", symbol)
    try:
        con = _conn()
        con.execute("INSERT OR REPLACE INTO watchlist VALUES (?, ?)",
                    (symbol.upper(), datetime.now().isoformat()))
        con.commit()
        con.close()
        log.debug("add_to_watchlist OK | symbol=%s", symbol)
        return json.dumps({"status": "added", "symbol": symbol.upper()})
    except Exception as e:
        log.error("add_to_watchlist error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_watchlist() -> str:
    """Return all symbols currently on the user's watchlist."""
    log.debug("get_watchlist called")
    try:
        con = _conn()
        rows = con.execute("SELECT symbol, added_at FROM watchlist ORDER BY added_at DESC").fetchall()
        con.close()
        log.debug("get_watchlist OK | count=%d", len(rows))
        return json.dumps([{"symbol": r[0], "added_at": r[1]} for r in rows])
    except Exception as e:
        log.error("get_watchlist error | %s", e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def save_analysis(symbol: str, query: str, result: str) -> str:
    """Persist a completed stock analysis to memory for future reference."""
    log.debug("save_analysis | symbol=%s query=%s", symbol, query[:60])
    try:
        con = _conn()
        con.execute("INSERT INTO analyses (symbol, query, result, created_at) VALUES (?, ?, ?, ?)",
                    (symbol.upper(), query, result, datetime.now().isoformat()))
        con.commit()
        con.close()
        log.debug("save_analysis OK | symbol=%s", symbol)
        return json.dumps({"status": "saved", "symbol": symbol.upper()})
    except Exception as e:
        log.error("save_analysis error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_past_analyses(symbol: str, limit: int = 3) -> str:
    """Retrieve previous analyses for a symbol."""
    log.debug("get_past_analyses | symbol=%s limit=%d", symbol, limit)
    try:
        con = _conn()
        rows = con.execute(
            "SELECT query, result, created_at FROM analyses WHERE symbol=? ORDER BY created_at DESC LIMIT ?",
            (symbol.upper(), limit),
        ).fetchall()
        con.close()
        log.debug("get_past_analyses OK | symbol=%s rows=%d", symbol, len(rows))
        return json.dumps([{"query": r[0], "result": r[1], "created_at": r[2]} for r in rows])
    except Exception as e:
        log.error("get_past_analyses error | symbol=%s error=%s", symbol, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def set_preference(key: str, value: str) -> str:
    """Store a user preference (e.g. risk_tolerance=conservative)."""
    log.debug("set_preference | key=%s value=%s", key, value)
    try:
        con = _conn()
        con.execute("INSERT OR REPLACE INTO preferences VALUES (?, ?)", (key, value))
        con.commit()
        con.close()
        log.debug("set_preference OK | key=%s", key)
        return json.dumps({"status": "saved", "key": key, "value": value})
    except Exception as e:
        log.error("set_preference error | key=%s error=%s", key, e)
        return json.dumps({"error": str(e)})


@mcp.tool()
def get_preference(key: str) -> str:
    """Retrieve a stored user preference."""
    log.debug("get_preference | key=%s", key)
    try:
        con = _conn()
        row = con.execute("SELECT value FROM preferences WHERE key=?", (key,)).fetchone()
        con.close()
        value = row[0] if row else None
        log.debug("get_preference OK | key=%s value=%s", key, value)
        return json.dumps({"key": key, "value": value})
    except Exception as e:
        log.error("get_preference error | key=%s error=%s", key, e)
        return json.dumps({"error": str(e)})


if __name__ == "__main__":
    log.info("memory MCP server starting")
    mcp.run(transport="stdio")
