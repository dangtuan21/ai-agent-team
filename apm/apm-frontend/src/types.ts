// ── SSE event shapes (mirrors apm-backend types.ts) ──────────────────────────

export type AgentStatus = "running" | "done" | "timeout" | "error"
export type QueryStatus  = "running" | "ok" | "error"

export interface QueryStartEvent {
  type: "query_start"
  queryId: string
  queryText: string
  symbol?: string
  ts: number
}

export interface QueryEndEvent {
  type: "query_end"
  queryId: string
  status: "ok" | "error"
  durationMs: number
  ts: number
}

export interface AgentUpdateEvent {
  type: "agent_update"
  queryId: string
  agent: string
  status: AgentStatus
  durationMs?: number
  inputTokens?: number
  outputTokens?: number
  iterations?: number
  error?: string
  ts: number
}

export interface ToolCallEvent {
  type: "tool_call"
  queryId: string
  agent: string
  tool: string
  durationMs: number
  success: boolean
  ts: number
}

export interface LLMCallEvent {
  type: "llm_call"
  queryId: string
  agent: string
  model: string
  iteration: number
  inputTokens: number
  outputTokens: number
  durationMs: number
  finishReason: string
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
  queryText: string
  symbol: string | null
  status: QueryStatus
  startedAt: number
  endedAt: number | null
  durationMs: number | null
}

export interface QueryListResponse {
  total: number
  page: number
  limit: number
  data: QueryRow[]
}

export interface AgentRunRow {
  id: string
  agentName: string
  status: string
  durationMs: number | null
  llmIters: number
  inputTokens: number
  outputTokens: number
  errorMsg: string | null
}

export interface ToolCallRow {
  agentName: string
  toolName: string
  durationMs: number | null
  success: boolean
}

export interface LLMCallRow {
  agentName: string
  model: string
  iteration: number
  inputTokens: number
  outputTokens: number
  durationMs: number | null
  finishReason: string | null
}

export interface QueryDetail extends QueryRow {
  agents: AgentRunRow[]
  toolCalls: ToolCallRow[]
  llmCalls: LLMCallRow[]
}

export interface OverviewStats {
  totalQueries: number
  successful: number
  failed: number
  running: number
  avgDurationMs: number
  totalInputTokens: number
  totalOutputTokens: number
}

export interface AgentStat {
  name: string
  totalCalls: number
  avgDurationMs: number
  successRate: number
}
