import mongoose from "mongoose";
import { connectToMongoDB } from "./mongodb";

let _connected: boolean = false;

export async function getDb(): Promise<typeof mongoose> {
  if (!_connected) {
    await connectToMongoDB();
    _connected = true;
  }
  return mongoose;
}

export async function closeDb(): Promise<void> {
  if (_connected) {
    await mongoose.disconnect();
    _connected = false;
  }
}
