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
  // Ensure parent query row always exists before any child insert
  await ensureQuery(event.query_id, event.ts);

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

async function ensureQuery(query_id: string, ts: number): Promise<void> {
  await Query.updateOne(
    { id: query_id },
    { $setOnInsert: { id: query_id, queryText: "", symbol: null, status: "running", startedAt: new Date(ts) } },
    { upsert: true }
  );
}

async function handleQueryStart(e: QueryStartEvent): Promise<void> {
  await Query.updateOne(
    { id: e.query_id },
    { $set: { queryText: e.query_text, symbol: e.symbol ?? null } }
  );
}

async function handleQueryEnd(e: QueryEndEvent): Promise<void> {
  await Query.updateOne(
    { id: e.query_id },
    {
      $set: {
        status: e.status,
        endedAt: new Date(e.ts),
        durationMs: e.duration_ms
      }
    }
  );
}

async function handleAgentUpdate(e: AgentUpdateEvent): Promise<void> {
  const existing = await AgentRun.findOne({ queryId: e.query_id, agentName: e.agent });

  if (!existing) {
    await AgentRun.create({
      id: uuid(),
      queryId: e.query_id,
      agentName: e.agent,
      status: e.status,
      startedAt: new Date(e.ts)
    });
    return;
  }

  const terminal = ["done", "timeout", "error"].includes(e.status);
  const updateData: any = {
    status: e.status,
    inputTokens: (existing.inputTokens || 0) + (e.input_tokens || 0),
    outputTokens: (existing.outputTokens || 0) + (e.output_tokens || 0),
    llmIters: e.iterations || existing.llmIters
  };

  if (terminal) {
    updateData.endedAt = new Date(e.ts);
    updateData.durationMs = e.duration_ms;
  }

  if (e.error) {
    updateData.errorMsg = e.error;
  }

  await AgentRun.updateOne(
    { queryId: e.query_id, agentName: e.agent },
    { $set: updateData }
  );
}

async function handleToolCall(e: ToolCallEvent): Promise<void> {
  await ToolCall.create({
    id: uuid(),
    queryId: e.query_id,
    agentName: e.agent,
    toolName: e.tool,
    durationMs: e.duration_ms,
    success: e.success,
    errorMsg: e.error ?? null,
    calledAt: new Date(e.ts)
  });
}

async function handleLLMCall(e: LLMCallEvent): Promise<void> {
  await LlmCall.create({
    id: uuid(),
    queryId: e.query_id,
    agentName: e.agent,
    model: e.model,
    iteration: e.iteration,
    inputTokens: e.input_tokens,
    outputTokens: e.output_tokens,
    durationMs: e.duration_ms,
    finishReason: e.finish_reason,
    calledAt: new Date(e.ts)
  });
}
