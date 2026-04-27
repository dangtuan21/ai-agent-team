// ── Inbound events from sa-ai ─────────────────────────────────────────────────

export interface BaseEvent {
  type: string;
  query_id: string;
  ts: number; // epoch ms
}

export interface QueryStartEvent extends BaseEvent {
  type: "query_start";
  query_text: string;
  symbol: string;
}

export interface QueryEndEvent extends BaseEvent {
  type: "query_end";
  status: "ok" | "error";
  duration_ms: number;
  error?: string;
}

export interface AgentUpdateEvent extends BaseEvent {
  type: "agent_update";
  agent: string;
  status: "running" | "done" | "timeout" | "error";
  duration_ms?: number;
  input_tokens?: number;
  output_tokens?: number;
  iterations?: number;
  error?: string;
}

export interface ToolCallEvent extends BaseEvent {
  type: "tool_call";
  agent: string;
  tool: string;
  duration_ms: number;
  success: boolean;
  error?: string;
}

export interface LLMCallEvent extends BaseEvent {
  type: "llm_call";
  agent: string;
  model: string;
  iteration: number;
  input_tokens: number;
  output_tokens: number;
  duration_ms: number;
  finish_reason: string;
}

export type AnyEvent =
  | QueryStartEvent
  | QueryEndEvent
  | AgentUpdateEvent
  | ToolCallEvent
  | LLMCallEvent;

// ── DB row shapes ─────────────────────────────────────────────────────────────

export interface QueryRow {
  id: string;
  query_text: string;
  symbol: string | null;
  status: string;
  started_at: number;
  ended_at: number | null;
  duration_ms: number | null;
}

export interface AgentRunRow {
  id: string;
  query_id: string;
  agent_name: string;
  status: string;
  started_at: number | null;
  ended_at: number | null;
  duration_ms: number | null;
  llm_iters: number;
  input_tokens: number;
  output_tokens: number;
  error_msg: string | null;
}

export interface ToolCallRow {
  id: string;
  query_id: string;
  agent_name: string;
  tool_name: string;
  duration_ms: number | null;
  success: number;
  error_msg: string | null;
  called_at: number;
}

export interface LLMCallRow {
  id: string;
  query_id: string;
  agent_name: string;
  model: string;
  iteration: number | null;
  input_tokens: number | null;
  output_tokens: number | null;
  duration_ms: number | null;
  finish_reason: string | null;
  called_at: number;
}
