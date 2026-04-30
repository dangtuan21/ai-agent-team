import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URL = process.env.MONGODB_URL || "mongodb://localhost:27017";

// Extract database name from connection string or use default
let DB_NAME = "apm-ai-db";
if (MONGODB_URL.includes("/") && MONGODB_URL.includes("?")) {
  const parts = MONGODB_URL.split("/");
  if (parts.length > 3) {
    const dbPart = parts[parts.length - 1].split("?")[0];
    if (dbPart) {
      DB_NAME = dbPart;
    }
  }
}

let _connection: mongoose.Connection | null = null;

export async function connectToMongoDB(): Promise<mongoose.Connection> {
  if (_connection) {
    return _connection;
  }

  try {
    const connection = await mongoose.connect(MONGODB_URL);
    _connection = connection.connection;
    console.log(`[mongodb] Connected to database: ${DB_NAME}`);
    return _connection;
  } catch (error) {
    console.error("[mongodb] Connection error:", error);
    throw error;
  }
}

export async function disconnectFromMongoDB(): Promise<void> {
  if (_connection) {
    await mongoose.disconnect();
    _connection = null;
    console.log("[mongodb] Disconnected from database");
  }
}

export function getDbName(): string {
  return DB_NAME;
}
