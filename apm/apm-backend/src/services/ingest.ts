import { v4 as uuid } from "uuid";
import { Query, AgentRun, ToolCall, LlmCall } from "../db/schema";
import { broadcast } from "./sse";
import type {
  AnyEvent,
  QueryStartEvent,
  QueryEndEvent,
  AgentUpdateEvent,
  ToolCallEvent,
  LLMCallEvent,
} from "../types";

export async function ingestEvent(event: AnyEvent): Promise<void> {
  const agent = (event as any).agent || "N/A";
  const status = (event as any).status || "N/A";
  console.log("[INGEST]", event.type, "queryId:", event.queryId?.slice(0,8), "agent:", agent, "status:", status);
  
  // Ensure parent query row always exists before any child insert
  await ensureQuery(event.queryId, event.ts);

  switch (event.type) {
    case "query_start":  await handleQueryStart(event);  break;
    case "query_end":    await handleQueryEnd(event);    break;
    case "agent_update": await handleAgentUpdate(event); break;
    case "tool_call":    await handleToolCall(event);    break;
    case "llm_call":     await handleLLMCall(event);     break;
  }

  broadcast(event);
}

// ── helpers ───────────────────────────────────────────────────────────────────

async function ensureQuery(queryId: string, ts: number): Promise<void> {
  await Query.updateOne(
    { id: queryId },
    { $setOnInsert: { id: queryId, queryText: "", symbol: null, status: "running", startedAt: new Date(ts) } },
    { upsert: true }
  );
}

async function handleQueryStart(e: QueryStartEvent): Promise<void> {
  await Query.updateOne(
    { id: e.queryId },
    { $set: { queryText: e.queryText, symbol: e.symbol ?? null } }
  );
}

async function handleQueryEnd(e: QueryEndEvent): Promise<void> {
  await Query.updateOne(
    { id: e.queryId },
    {
      $set: {
        status: e.status,
        endedAt: new Date(e.ts),
        durationMs: e.durationMs
      }
    }
  );
}

async function handleAgentUpdate(e: AgentUpdateEvent): Promise<void> {
  const existing = await AgentRun.findOne({ queryId: e.queryId, agentName: e.agent });

  const terminal = ["done", "timeout", "error"].includes(e.status);
  const hasData = e.inputTokens || e.outputTokens || e.iterations || e.durationMs;

  const updateData: any = {
    status: e.status,
  };

  // Only accumulate tokens/iterations if they exist in the event
  if (e.inputTokens !== undefined) {
    updateData.inputTokens = (existing?.inputTokens || 0) + e.inputTokens;
  }
  if (e.outputTokens !== undefined) {
    updateData.outputTokens = (existing?.outputTokens || 0) + e.outputTokens;
  }
  if (e.iterations !== undefined) {
    updateData.llmIters = e.iterations;
  }

  if (terminal) {
    updateData.endedAt = new Date(e.ts);
    updateData.durationMs = e.durationMs;
  }

  if (e.error) {
    updateData.errorMsg = e.error;
  }

  // Only create document if we have meaningful data (terminal state or has tokens/iterations)
  // Don't create for initial "running" state with no data
  if (!existing && (terminal || hasData)) {
    await AgentRun.create({
      id: uuid(),
      queryId: e.queryId,
      agentName: e.agent,
      status: e.status,
      startedAt: new Date(e.ts),
      inputTokens: e.inputTokens || 0,
      outputTokens: e.outputTokens || 0,
      llmIters: e.iterations || 0,
      ...(terminal && { endedAt: new Date(e.ts), durationMs: e.durationMs }),
      ...(e.error && { errorMsg: e.error })
    });
  } else if (existing) {
    // Update existing document
    await AgentRun.updateOne(
      { queryId: e.queryId, agentName: e.agent },
      { $set: updateData }
    );
  }
}

async function handleToolCall(e: ToolCallEvent): Promise<void> {
  await ToolCall.create({
    id: uuid(),
    queryId: e.queryId,
    agentName: e.agent,
    toolName: e.tool,
    durationMs: e.durationMs,
    success: e.success,
    errorMsg: e.error ?? null,
    calledAt: new Date(e.ts)
  });
}

async function handleLLMCall(e: LLMCallEvent): Promise<void> {
  await LlmCall.create({
    id: uuid(),
    queryId: e.queryId,
    agentName: e.agent,
    model: e.model,
    iteration: e.iteration,
    inputTokens: e.inputTokens,
    outputTokens: e.outputTokens,
    durationMs: e.durationMs,
    finishReason: e.finishReason,
    calledAt: new Date(e.ts)
  });
}
