/**
 * sa-ai specific parser rules.
 *
 * Swap this file out to monitor a different system — log-parser.ts stays
 * completely unchanged.
 */

import { ParserConfig } from "./log-parser"

// Maps tool list from "Starting agent" to an agent name.
function agentFromTools(tools: string[]): string {
  if (tools.includes("get_history"))          return "market_data"
  if (tools.includes("get_financials"))       return "fundamental"
  if (tools.includes("get_sentiment_score"))  return "sentiment"
  if (tools.includes("calc_macd"))            return "technical"
  if (tools.includes("calc_bollinger"))       return "technical"
  return "risk"
}

// Maps a single tool name to its owning agent.
const TOOL_TO_AGENT: Record<string, string> = {
  get_quote:               "market_data",
  get_history:             "market_data",
  get_financials:          "fundamental",
  get_news:                "sentiment",
  get_sentiment_score:     "sentiment",
  get_analyst_ratings:     "sentiment",
  calc_rsi:                "technical",
  calc_macd:               "technical",
  calc_bollinger:          "technical",
  calc_support_resistance: "technical",
  calc_moving_averages:    "technical",
  calc_atr:                "risk",
}

function agentFromTool(tool: string): string | undefined {
  return TOOL_TO_AGENT[tool]   // undefined = unrecognised, fall back to activeSession
}

export const saAiConfig: ParserConfig = {
  rules: [
    // ── Rule 1: Query received ──────────────────────────────────────────────
    {
      id: "query_start",
      pattern: /Query received:\s*(.+)/,
      extract: [{ name: "queryText", group: 1 }],
      actions: [
        { type: "generate_id", into: "queryId" },
        { type: "timer_start", name: "query", scope: "global" },
        { type: "emit", eventType: "query_start", fields: ["queryId", "queryText", "ts"] },
      ],
    },

    // ── Rule 2: Ticker identified ───────────────────────────────────────────
    {
      id: "ticker",
      pattern: /Ticker identified:\s*([A-Z]+)/,
      extract: [{ name: "symbol", group: 1 }],
      actions: [
        { type: "set", field: "symbol", value: "$symbol" },
      ],
    },

    // ── Rule 3: Agent starts (opens a session) ──────────────────────────────
    {
      id: "agent_start",
      pattern: /Starting agent \| model=(\S+)\s+(?:max_tokens=\d+\s+)?tools=\[([^\]]*)\]/,
      extract: [
        { name: "model",     group: 1 },
        { name: "_toolsRaw", group: 2 },
      ],
      sessionKeyResolver(captured) {
        const raw: string = captured["_toolsRaw"] ?? ""
        const tools = raw.split(",").map((s) => s.trim().replace(/['"]/g, ""))
        const agent = agentFromTools(tools)
        captured["agent"] = agent
        // Use just agent as session key (queryId is in global state)
        return agent
      },
      actions: [
        { type: "session_open", key: "agent" },
        { type: "set",          field: "status", value: "running" },
        { type: "timer_start",  name: "agent" },
        { type: "emit", eventType: "agent_update",
          fields: ["queryId", "agent", "status", "model", "ts"] },
      ],
    },

    // ── Rule 4: LLM iteration counter ──────────────────────────────────────
    {
      id: "iteration",
      pattern: /Iteration (\d+) — calling model/,
      extract: [{ name: "iterations", group: 1, type: "number" }],
      actions: [
        { type: "set", field: "iterations", value: "$iterations" },
      ],
    },

    // ── Rule 5: Token usage ─────────────────────────────────────────────────
    {
      id: "tokens",
      pattern: /Token usage \| input=(\d+) output=(\d+)/,
      extract: [
        { name: "inputTokens",  group: 1, type: "number" },
        { name: "outputTokens", group: 2, type: "number" },
      ],
      actions: [
        { type: "accumulate", field: "inputTokens",  into: "inputTokens" },
        { type: "accumulate", field: "outputTokens", into: "outputTokens" },
      ],
    },

    // ── Rule 6: Tool call starts ────────────────────────────────────────────
    {
      id: "tool_start",
      pattern: /Tool call → (\w+)\(/,
      extract: [{ name: "tool", group: 1 }],
      sessionKeyResolver(captured) {
        const agent = agentFromTool(captured["tool"])
        if (agent) captured["agent"] = agent
        return agent as string   // undefined falls back to activeSession in engine
      },
      actions: [
        { type: "activate_session" },
        { type: "set",         field: "tool", value: "$tool" },
        { type: "timer_start", name: "tool" },
      ],
    },

    // ── Rule 7: Tool call ends ──────────────────────────────────────────────
    {
      id: "tool_end",
      pattern: /Tool result ← (\w+):/,
      extract: [{ name: "tool", group: 1 }],
      sessionKeyResolver(captured) {
        const agent = agentFromTool(captured["tool"])
        if (agent) captured["agent"] = agent
        return agent as string
      },
      actions: [
        { type: "set",       field: "success",  value: "true" },
        { type: "timer_end", name: "tool",       into: "durationMs" },
        { type: "emit", eventType: "tool_call",
          fields: ["queryId", "agent", "tool", "durationMs", "success", "ts"] },
      ],
    },

    // ── Rule 8: Agent done ──────────────────────────────────────────────────
    // Tools list in the log line lets us identify the agent unambiguously.
    {
      id: "agent_done",
      pattern: /Agent done \| tools=\[([^\]]*)\]/,
      extract: [{ name: "_toolsRaw", group: 1 }],
      sessionKeyResolver(captured) {
        const raw: string = captured["_toolsRaw"] ?? ""
        const tools = raw.split(",").map((s) => s.trim().replace(/['"]/g, ""))
        const agent = agentFromTools(tools)
        captured["agent"] = agent
        // Use just agent as session key (queryId is in global state)
        return agent
      },
      actions: [
        { type: "set",       field: "status",     value: "done" },
        { type: "timer_end", name: "agent",         into: "durationMs" },
        { type: "emit", eventType: "agent_update",
          fields: ["queryId", "agent", "status", "durationMs", "iterations",
                   "inputTokens", "outputTokens", "ts"] },
        { type: "session_close", key: "agent" },
      ],
    },

    // ── Rule 9: Query ends ──────────────────────────────────────────────────
    {
      id: "query_end",
      pattern: /Recommendation ready for ([A-Z]+)/,
      extract: [{ name: "symbol", group: 1 }],
      actions: [
        { type: "set",       field: "status",     value: "ok" },
        { type: "timer_end", name: "query",        into: "durationMs", scope: "global" },
        { type: "emit", eventType: "query_end",
          fields: ["queryId", "symbol", "status", "durationMs", "ts"] },
      ],
    },
  ],
}
