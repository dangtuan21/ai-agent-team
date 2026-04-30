"""MongoDB client helper for sa-ai."""
import os
import urllib.parse
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")

# Auto-escape username and password in connection string if needed
if "@" in MONGODB_URL:
    # Parse the connection string
    if "mongodb+srv://" in MONGODB_URL:
        prefix = "mongodb+srv://"
        rest = MONGODB_URL[len(prefix):]
    else:
        prefix = "mongodb://"
        rest = MONGODB_URL[len(prefix):]
    
    # Split at the first @ to separate credentials from host
    if "@" in rest:
        credentials, host_part = rest.split("@", 1)
        if ":" in credentials:
            username, password = credentials.split(":", 1)
            # URL encode the password
            encoded_password = urllib.parse.quote_plus(password)
            MONGODB_URL = f"{prefix}{username}:{encoded_password}@{host_part}"
            print(f"[mongodb] Password URL-encoded for connection")

# Extract database name from connection string or use default
if "/" in MONGODB_URL and "?" in MONGODB_URL:
    # Extract database name between last / and ?
    parts = MONGODB_URL.split("/")
    if len(parts) > 3:
        db_part = parts[-1].split("?")[0]
        if db_part:
            DB_NAME = db_part
        else:
            DB_NAME = "stock-analyzer"
    else:
        DB_NAME = "stock-analyzer"
else:
    DB_NAME = "stock-analyzer"

_client = None
_db = None


async def get_client() -> AsyncIOMotorClient:
    """Get or create MongoDB client."""
    global _client
    if _client is None:
        _client = AsyncIOMotorClient(MONGODB_URL)
    return _client


async def get_db():
    """Get or create database connection."""
    global _db
    if _db is None:
        client = await get_client()
        _db = client[DB_NAME]
    return _db


async def close_connection():
    """Close MongoDB connection."""
    global _client, _db
    if _client:
        _client.close()
        _client = None
        _db = None
