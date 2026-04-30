import mongoose, { Schema, Model } from "mongoose";

// Query schema
const querySchema = new Schema({
  id: { type: String, required: true, unique: true },
  queryText: { type: String, required: true },
  symbol: String,
  status: { type: String, required: true, default: "running" },
  startedAt: { type: Date, required: true },
  endedAt: Date,
  durationMs: Number
}, { 
  timestamps: true,
  collection: "queries"
});

// Agent run schema
const agentRunSchema = new Schema({
  id: { type: String, required: true, unique: true },
  queryId: { type: String, required: true, ref: "Query" },
  agentName: { type: String, required: true },
  status: { type: String, required: true, default: "pending" },
  startedAt: Date,
  endedAt: Date,
  durationMs: Number,
  llmIters: { type: Number, default: 0 },
  inputTokens: { type: Number, default: 0 },
  outputTokens: { type: Number, default: 0 },
  errorMsg: String
}, {
  timestamps: true,
  collection: "agent_runs"
});

// Tool call schema
const toolCallSchema = new Schema({
  id: { type: String, required: true, unique: true },
  queryId: { type: String, required: true, ref: "Query" },
  agentName: { type: String, required: true },
  toolName: { type: String, required: true },
  durationMs: Number,
  success: { type: Boolean, required: true },
  errorMsg: String,
  calledAt: { type: Date, required: true }
}, {
  timestamps: true,
  collection: "tool_calls"
});

// LLM call schema
const llmCallSchema = new Schema({
  id: { type: String, required: true, unique: true },
  queryId: { type: String, required: true, ref: "Query" },
  agentName: { type: String, required: true },
  model: { type: String, required: true },
  iteration: Number,
  inputTokens: Number,
  outputTokens: Number,
  durationMs: Number,
  finishReason: String,
  calledAt: { type: Date, required: true }
}, {
  timestamps: true,
  collection: "llm_calls"
});

// Create indexes
querySchema.index({ startedAt: -1 });
agentRunSchema.index({ queryId: 1 });
toolCallSchema.index({ queryId: 1 });
llmCallSchema.index({ queryId: 1 });

// Export models
export const Query: Model<any> = mongoose.models.Query || mongoose.model("Query", querySchema);
export const AgentRun: Model<any> = mongoose.models.AgentRun || mongoose.model("AgentRun", agentRunSchema);
export const ToolCall: Model<any> = mongoose.models.ToolCall || mongoose.model("ToolCall", toolCallSchema);
export const LlmCall: Model<any> = mongoose.models.LlmCall || mongoose.model("LlmCall", llmCallSchema);
