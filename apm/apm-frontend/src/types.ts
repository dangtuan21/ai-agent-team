// ── SSE event shapes (mirrors apm-backend types.ts) ──────────────────────────

export type AgentStatus = "running" | "done" | "timeout" | "error"
export type QueryStatus  = "running" | "ok" | "error"

export interface QueryStartEvent {
  type: "query_start"
  query_id: string
  query_text: string
  symbol?: string
  ts: number
}

export interface QueryEndEvent {
  type: "query_end"
  query_id: string
  status: "ok" | "error"
  duration_ms: number
  ts: number
}

export interface AgentUpdateEvent {
  type: "agent_update"
  query_id: string
  agent: string
  status: AgentStatus
  duration_ms?: number
  input_tokens?: number
  output_tokens?: number
  iterations?: number
  error?: string
  ts: number
}

export interface ToolCallEvent {
  type: "tool_call"
  query_id: string
  agent: string
  tool: string
  duration_ms: number
  success: boolean
  ts: number
}

export interface LLMCallEvent {
  type: "llm_call"
  query_id: string
  agent: string
  model: string
  iteration: number
  input_tokens: number
  output_tokens: number
  duration_ms: number
  finish_reason: string
  ts: number
}

export type AnyEvent =
  | QueryStartEvent
  | QueryEndEvent
  | AgentUpdateEvent
  | ToolCallEvent
  | LLMCallEvent

// ── Live state (built from SSE) ───────────────────────────────────────────────

export interface LiveAgent {
  name: string
  status: AgentStatus
  startedAt: number
  duration?: number
  currentTool?: string
  inputTokens: number
  outputTokens: number
  iterations: number
}

export interface LiveQuery {
  id: string
  queryText: string
  symbol?: string
  startedAt: number
  agents: Record<string, LiveAgent>
}

// ── REST response shapes ──────────────────────────────────────────────────────

export interface QueryRow {
  id: string
  query_text: string
  symbol: string | null
  status: QueryStatus
  started_at: number
  ended_at: number | null
  duration_ms: number | null
}

export interface QueryListResponse {
  total: number
  page: number
  limit: number
  data: QueryRow[]
}

export interface AgentRunRow {
  id: string
  agent_name: string
  status: string
  duration_ms: number | null
  llm_iters: number
  input_tokens: number
  output_tokens: number
  error_msg: string | null
}

export interface ToolCallRow {
  agent_name: string
  tool_name: string
  duration_ms: number | null
  success: number
}

export interface LLMCallRow {
  agent_name: string
  model: string
  iteration: number
  input_tokens: number
  output_tokens: number
  duration_ms: number | null
  finish_reason: string | null
}

export interface QueryDetail extends QueryRow {
  agents: AgentRunRow[]
  tool_calls: ToolCallRow[]
  llm_calls: LLMCallRow[]
}

export interface OverviewStats {
  total_queries: number
  successful: number
  failed: number
  running: number
  avg_duration_ms: number
  total_input_tokens: number
  total_output_tokens: number
}

export interface AgentStat {
  agent_name: string
  total_runs: number
  avg_duration_ms: number
  p95_duration_ms: number
  success_rate: number
  avg_tokens: number
}
