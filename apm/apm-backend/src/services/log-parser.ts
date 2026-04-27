/**
 * Generic config-driven log parser.
 *
 * This module has zero domain knowledge. It applies a list of Rules (defined
 * in a separate config file) to each log line and returns structured events.
 *
 * Supports up to N concurrent open sessions so interleaved log lines from
 * parallel processes (e.g. asyncio agents) are handled correctly.
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ExtractSpec {
  name: string
  group: number
  type?: "string" | "number"
}

export type Action =
  | { type: "generate_id"; into: string }
  | { type: "set"; field: string; value: string }
  | { type: "timer_start"; name: string; scope?: "global" }
  | { type: "timer_end";   name: string; into: string; scope?: "global" }
  | { type: "session_open"; key: string }
  | { type: "session_close"; key: string }
  | { type: "activate_session" }     // point activeSession at the current sessionKey
  | { type: "accumulate"; field: string; into: string }
  | { type: "emit"; eventType: string; fields: string[] }

export interface Rule {
  id: string
  pattern: RegExp
  extract?: ExtractSpec[]
  /** Optional function to resolve a session key from captured fields */
  sessionKeyResolver?: (captured: Record<string, any>) => string
  actions: Action[]
}

export interface ParserConfig {
  rules: Rule[]
}

export interface ParserState {
  fields: Record<string, any>
  sessions: Record<string, Record<string, any>>
  timers: Record<string, number>
  activeSession: string | null
}

export function createState(): ParserState {
  return { fields: {}, sessions: {}, timers: {}, activeSession: null }
}

// ─── Engine ───────────────────────────────────────────────────────────────────

export function processLine(
  line: string,
  config: ParserConfig,
  state: ParserState,
): Record<string, any>[] {
  const events: Record<string, any>[] = []
  const now = Date.now()

  for (const rule of config.rules) {
    const match = rule.pattern.exec(line)
    if (!match) continue

    // 1. Extract named captures into a local scope
    const captured: Record<string, any> = {}
    for (const spec of rule.extract ?? []) {
      const raw = match[spec.group]
      captured[spec.name] = spec.type === "number" ? Number(raw) : raw
    }

    // 2. Determine active session key (if rule uses sessions)
    const sessionKey =
      rule.sessionKeyResolver?.(captured) ??
      (state.activeSession ?? undefined)

    // 3. Execute actions in order
    for (const action of rule.actions) {
      switch (action.type) {
        case "generate_id": {
          const id = crypto.randomUUID()
          state.fields[action.into] = id
          captured[action.into] = id
          break
        }

        case "set": {
          // value may reference a captured field via "$fieldName"
          const val = action.value.startsWith("$")
            ? captured[action.value.slice(1)] ?? state.fields[action.value.slice(1)]
            : action.value
          // store in active session if open, else global fields
          if (sessionKey && state.sessions[sessionKey]) {
            state.sessions[sessionKey][action.field] = val
          } else {
            state.fields[action.field] = val
          }
          captured[action.field] = val
          break
        }

        case "timer_start": {
          const timerKey = (action.scope === "global" || !sessionKey)
            ? action.name
            : `${sessionKey}:${action.name}`
          state.timers[timerKey] = now
          break
        }

        case "timer_end": {
          const timerKey = (action.scope === "global" || !sessionKey)
            ? action.name
            : `${sessionKey}:${action.name}`
          const started = state.timers[timerKey]
          const elapsed = started != null ? now - started : 0
          delete state.timers[timerKey]
          if (action.scope !== "global" && sessionKey && state.sessions[sessionKey]) {
            state.sessions[sessionKey][action.into] = elapsed
          } else {
            state.fields[action.into] = elapsed
          }
          captured[action.into] = elapsed
          break
        }

        case "session_open": {
          const key = rule.sessionKeyResolver?.(captured) ?? captured[action.key] ?? action.key
          state.sessions[key] = { ...captured }
          state.activeSession = key
          break
        }

        case "session_close": {
          const key = sessionKey ?? rule.sessionKeyResolver?.(captured) ?? captured[action.key] ?? action.key
          delete state.sessions[key]
          // If we closed the active session, point to another open one (or null)
          if (key === state.activeSession) {
            const remaining = Object.keys(state.sessions)
            state.activeSession = remaining.length > 0 ? remaining[remaining.length - 1] : null
          }
          break
        }

        case "activate_session": {
          if (sessionKey && state.sessions[sessionKey]) {
            state.activeSession = sessionKey
          }
          break
        }

        case "accumulate": {
          if (!sessionKey || !state.sessions[sessionKey]) break
          const prev = state.sessions[sessionKey][action.into] ?? 0
          const delta = captured[action.field] ?? 0
          state.sessions[sessionKey][action.into] = prev + delta
          captured[action.into] = state.sessions[sessionKey][action.into]
          break
        }

        case "emit": {
          // Collect fields: global state + active session + captured, in that order
          const sessionData = (sessionKey && state.sessions[sessionKey]) ?? {}
          const merged: Record<string, any> = { ...state.fields, ...sessionData, ...captured, ts: now }
          const evt: Record<string, any> = { type: action.eventType }
          for (const f of action.fields) {
            if (f in merged) evt[f] = merged[f]
          }
          events.push(evt)
          break
        }
      }
    }

    // Only the first matching rule fires per line
    break
  }

  return events
}
