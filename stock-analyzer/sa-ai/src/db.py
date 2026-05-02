"""MongoDB database connection."""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URL", os.getenv("MONGODB_URI", "mongodb://localhost:27017"))
client = AsyncIOMotorClient(MONGODB_URI)

# Extract database name from connection string or use default
db_name = "stock_analyzer"
if "stock-analyzer-db" in MONGODB_URI:
    db_name = "stock-analyzer-db"
elif "/stock_analyzer" in MONGODB_URI:
    db_name = "stock_analyzer"

database = client[db_name]

async def get_db():
    return database

async def init_db():
    """Initialize database indexes."""
    db = await get_db()
    await db.users.create_index("email", unique=True)
    await db.works.create_index("userEmail", unique=True)
    await db.priceRates.create_index("userEmail", unique=True)
