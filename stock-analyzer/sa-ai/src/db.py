"""MongoDB database connection."""
import os
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = os.getenv("MONGODB_URL", os.getenv("MONGODB_URI", "mongodb://localhost:27017"))
client = AsyncIOMotorClient(MONGODB_URI)
database = client.stock_analyzer

async def get_db():
    return database

async def init_db():
    """Initialize database indexes."""
    db = await get_db()
    await db.users.create_index("email", unique=True)
