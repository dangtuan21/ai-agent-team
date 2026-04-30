import { useState, useEffect, useRef } from "react"
import { api } from "../api/client"
import type {
  AnyEvent,
  LiveQuery,
  QueryRow,
} from "../types"

export interface SSEState {
  connected: boolean
  runningQueries: LiveQuery[]
  recentFromSSE: QueryRow[]
}

export function useSSE(): SSEState {
  const [connected, setConnected] = useState(false)
  const [running, setRunning] = useState<Map<string, LiveQuery>>(new Map())
  const [recent, setRecent] = useState<QueryRow[]>([])
  const esRef = useRef<EventSource | null>(null)

  useEffect(() => {
    const es = new EventSource(api.streamUrl())
    esRef.current = es

    es.onopen = () => setConnected(true)
    es.onerror = () => setConnected(false)

    es.onmessage = (e: MessageEvent<string>) => {
      let event: AnyEvent
      try {
        event = JSON.parse(e.data) as AnyEvent
      } catch {
        return
      }

      switch (event.type) {
        case "query_start": {
          setRunning((prev) => {
            const next = new Map(prev)
            next.set(event.queryId, {
              id: event.queryId,
              queryText: event.queryText,
              symbol: event.symbol,
              startedAt: event.ts,
              agents: {},
            })
            return next
          })
          break
        }

        case "agent_update": {
          setRunning((prev) => {
            const next = new Map(prev)
            const query = next.get(event.queryId)
            if (query) {
              const agent = query.agents[event.agent] || {
                name: event.agent,
                status: event.status,
                startedAt: event.ts,
                inputTokens: 0,
                outputTokens: 0,
                iterations: 0,
              }
              const updated = {
                ...agent,
                status: event.status,
                inputTokens: agent.inputTokens + (event.inputTokens || 0),
                outputTokens: agent.outputTokens + (event.outputTokens || 0),
                iterations: event.iterations || agent.iterations,
                duration: event.durationMs ?? agent.duration,
              }
              next.set(event.queryId, {
                ...query,
                agents: { ...query.agents, [event.agent]: updated },
              })
            }
            return next
          })
          break
        }

        case "tool_call": {
          setRunning((prev) => {
            const q = prev.get(event.queryId)
            if (!q) return prev
            const existing = q.agents[event.agent]
            if (!existing) return prev
            const next = new Map(prev)
            next.set(event.queryId, {
              ...q,
              agents: {
                ...q.agents,
                [event.agent]: { ...existing, currentTool: event.tool },
              },
            })
            return next
          })
          break
        }

        case "query_end": {
          setRunning((prev) => {
            const q = prev.get(event.queryId)
            if (!q) return prev

            // Move to recent list
            const row: QueryRow = {
              id: q.id,
              queryText: q.queryText,
              symbol: q.symbol ?? null,
              status: event.status,
              startedAt: q.startedAt,
              endedAt: event.ts,
              durationMs: event.durationMs,
            }
            setRecent((r) => {
              if (r.some((x) => x.id === row.id)) return r
              return [row, ...r].slice(0, 50)
            })

            const next = new Map(prev)
            next.delete(event.queryId)
            return next
          })
          break
        }
      }
    }

    return () => {
      es.close()
      esRef.current = null
      setConnected(false)
    }
  }, [])

  return {
    connected,
    runningQueries: Array.from(running.values()).sort(
      (a, b) => b.startedAt - a.startedAt,
    ),
    recentFromSSE: recent,
  }
}
