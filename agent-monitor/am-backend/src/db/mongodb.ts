import mongoose from 'mongoose';
import { Team, Session, AgentEvent, Metric } from './models.js';

export class MongoDB {
  private static instance: MongoDB;
  private isConnected: boolean = false;

  private constructor() {}

  static getInstance(): MongoDB {
    if (!MongoDB.instance) {
      MongoDB.instance = new MongoDB();
    }
    return MongoDB.instance;
  }

  async connect(uri: string): Promise<void> {
    if (this.isConnected) {
      return;
    }

    try {
      await mongoose.connect(uri);
      this.isConnected = true;
      console.log('Connected to MongoDB');
    } catch (error) {
      console.error('MongoDB connection error:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.isConnected) {
      await mongoose.disconnect();
      this.isConnected = false;
      console.log('Disconnected from MongoDB');
    }
  }

  get models() {
    return {
      Team,
      Session,
      AgentEvent,
      Metric,
    };
  }
}

export default MongoDB.getInstance();
