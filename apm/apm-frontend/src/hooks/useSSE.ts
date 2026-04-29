import { useEffect, useRef, useState } from "react"
import { api } from "../api/client"
import type {
  AnyEvent,
  LiveQuery,
  LiveAgent,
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
            next.set(event.query_id, {
              id: event.query_id,
              queryText: event.query_text,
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
            const q = prev.get(event.query_id)
            if (!q) return prev
            const next = new Map(prev)
            const existing: LiveAgent = q.agents[event.agent] ?? {
              name: event.agent,
              status: "running",
              startedAt: event.ts,
              inputTokens: 0,
              outputTokens: 0,
              iterations: 0,
            }
            next.set(event.query_id, {
              ...q,
              agents: {
                ...q.agents,
                [event.agent]: {
                  ...existing,
                  status: event.status,
                  duration: event.duration_ms ?? existing.duration,
                  inputTokens: event.input_tokens ?? existing.inputTokens,
                  outputTokens: event.output_tokens ?? existing.outputTokens,
                  iterations: event.iterations ?? existing.iterations,
                  currentTool: event.status === "running"
                    ? existing.currentTool
                    : undefined,
                },
              },
            })
            return next
          })
          break
        }

        case "tool_call": {
          setRunning((prev) => {
            const q = prev.get(event.query_id)
            if (!q) return prev
            const existing = q.agents[event.agent]
            if (!existing) return prev
            const next = new Map(prev)
            next.set(event.query_id, {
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
            const q = prev.get(event.query_id)
            if (!q) return prev

            // Move to recent list
            const row: QueryRow = {
              id: q.id,
              query_text: q.queryText,
              symbol: q.symbol ?? null,
              status: event.status,
              started_at: q.startedAt,
              ended_at: event.ts,
              duration_ms: event.duration_ms,
            }
            setRecent((r) => {
              if (r.some((x) => x.id === row.id)) return r
              return [row, ...r].slice(0, 50)
            })

            const next = new Map(prev)
            next.delete(event.query_id)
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
