import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ITeam extends Document {
  name: string;
  orchestrator: string;
  agents: string[];
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>({
  name: { type: String, required: true, unique: true },
  orchestrator: { type: String, required: true },
  agents: [{ type: String }],
}, { timestamps: true });

export const Team: Model<ITeam> = mongoose.model<ITeam>('Team', teamSchema);

export interface ISession extends Document {
  session_id: string;
  team: string;
  startedAt: Date;
  status: 'processing' | 'waiting' | 'completed' | 'error';
  agents: Record<string, { status: string; startedAt?: Date; elapsed?: number; detail?: string }>;
  message?: string;
  endedAt?: Date;
  totalDuration?: number;
}

const sessionSchema = new Schema<ISession>({
  session_id: { type: String, required: true, unique: true },
  team: { type: String, required: true, index: true },
  startedAt: { type: Date, required: true },
  status: { type: String, required: true, enum: ['processing', 'waiting', 'completed', 'error'] },
  agents: { type: Map, of: Object },
  message: String,
  endedAt: Date,
  totalDuration: Number,
}, { timestamps: true });

export const Session: Model<ISession> = mongoose.model<ISession>('Session', sessionSchema);

export interface IAgentEvent extends Document {
  session_id: string;
  team: string;
  agent: string;
  status: string;
  timestamp: Date;
  detail?: string;
  elapsed?: number;
}

const agentEventSchema = new Schema<IAgentEvent>({
  session_id: { type: String, required: true, index: true },
  team: { type: String, required: true, index: true },
  agent: { type: String, required: true, index: true },
  status: { type: String, required: true },
  timestamp: { type: Date, required: true, index: true },
  detail: String,
  elapsed: Number,
}, { timestamps: true });

export const AgentEvent: Model<IAgentEvent> = mongoose.model<IAgentEvent>('AgentEvent', agentEventSchema);

export interface IMetric extends Document {
  team: string;
  metricType: string;
  value: number;
  timestamp: Date;
  metadata?: Record<string, any>;
}

const metricSchema = new Schema<IMetric>({
  team: { type: String, required: true, index: true },
  metricType: { type: String, required: true, index: true },
  value: { type: Number, required: true },
  timestamp: { type: Date, required: true, index: true },
  metadata: { type: Map, of: Schema.Types.Mixed },
}, { timestamps: true });

// Create TTL index for automatic cleanup
metricSchema.index({ timestamp: 1 }, { expireAfterSeconds: 7 * 24 * 60 * 60 }); // 7 days

export const Metric: Model<IMetric> = mongoose.model<IMetric>('Metric', metricSchema);
