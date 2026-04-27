import { v4 as uuid } from "uuid";
import type { Database } from "better-sqlite3";
import { getDb } from "../db/client";
import { broadcast } from "./sse";
import type {
  AnyEvent,
  QueryStartEvent,
  QueryEndEvent,
  AgentUpdateEvent,
  ToolCallEvent,
  LLMCallEvent,
} from "../types";

export function ingestEvent(event: AnyEvent): void {
  const db = getDb();

  // Ensure parent query row always exists before any child insert
  ensureQuery(db, event.query_id, event.ts);

  switch (event.type) {
    case "query_start":  handleQueryStart(db, event);  break;
    case "query_end":    handleQueryEnd(db, event);    break;
    case "agent_update": handleAgentUpdate(db, event); break;
    case "tool_call":    handleToolCall(db, event);    break;
    case "llm_call":     handleLLMCall(db, event);     break;
  }

  broadcast(event);
}

// ── helpers ───────────────────────────────────────────────────────────────────

function ensureQuery(db: Database, query_id: string, ts: number): void {
  db.prepare(`
    INSERT OR IGNORE INTO queries (id, query_text, symbol, status, started_at)
    VALUES (?, '', NULL, 'running', ?)
  `).run(query_id, ts);
}

function handleQueryStart(db: Database, e: QueryStartEvent): void {
  db.prepare(`
    UPDATE queries SET query_text = ?, symbol = ? WHERE id = ?
  `).run(e.query_text, e.symbol ?? null, e.query_id);
}

function handleQueryEnd(db: Database, e: QueryEndEvent): void {
  db.prepare(`
    UPDATE queries
    SET status = ?, ended_at = ?, duration_ms = ?,
        symbol = COALESCE(symbol, ?)
    WHERE id = ?
  `).run(e.status, e.ts, e.duration_ms, (e as unknown as Record<string, unknown>)["symbol"] ?? null, e.query_id);
}

function handleAgentUpdate(db: Database, e: AgentUpdateEvent): void {
  const existing = db.prepare(
    `SELECT id FROM agent_runs WHERE query_id = ? AND agent_name = ?`
  ).get(e.query_id, e.agent) as { id: string } | undefined;

  if (!existing) {
    db.prepare(`
      INSERT INTO agent_runs (id, query_id, agent_name, status, started_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(uuid(), e.query_id, e.agent, e.status, e.ts);
    return;
  }

  const terminal = ["done", "timeout", "error"].includes(e.status);
  db.prepare(`
    UPDATE agent_runs SET
      status        = ?,
      ended_at      = CASE WHEN ? THEN ? ELSE ended_at END,
      duration_ms   = COALESCE(?, duration_ms),
      input_tokens  = input_tokens  + COALESCE(?, 0),
      output_tokens = output_tokens + COALESCE(?, 0),
      llm_iters     = COALESCE(?, llm_iters),
      error_msg     = COALESCE(?, error_msg)
    WHERE query_id = ? AND agent_name = ?
  `).run(
    e.status,
    terminal ? 1 : 0, e.ts,
    e.duration_ms ?? null,
    e.input_tokens ?? null,
    e.output_tokens ?? null,
    e.iterations ?? null,
    e.error ?? null,
    e.query_id, e.agent,
  );
}

function handleToolCall(db: Database, e: ToolCallEvent): void {
  db.prepare(`
    INSERT INTO tool_calls (id, query_id, agent_name, tool_name, duration_ms, success, error_msg, called_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuid(), e.query_id, e.agent, e.tool,
    e.duration_ms, e.success ? 1 : 0, e.error ?? null, e.ts,
  );
}

function handleLLMCall(db: Database, e: LLMCallEvent): void {
  db.prepare(`
    INSERT INTO llm_calls (id, query_id, agent_name, model, iteration, input_tokens, output_tokens, duration_ms, finish_reason, called_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    uuid(), e.query_id, e.agent, e.model,
    e.iteration, e.input_tokens, e.output_tokens,
    e.duration_ms, e.finish_reason, e.ts,
  );
}
