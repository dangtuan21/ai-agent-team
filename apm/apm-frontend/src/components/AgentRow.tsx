import { useEffect, useRef, useState } from "react"
import type { LiveAgent } from "../types"

const EXPECTED_MAX_MS = 15_000

function statusColor(status: LiveAgent["status"]) {
  switch (status) {
    case "running": return "text-yellow-500 dark:text-yellow-400"
    case "done":    return "text-emerald-500 dark:text-emerald-400"
    case "error":   return "text-red-500 dark:text-red-400"
    case "timeout": return "text-orange-500 dark:text-orange-400"
  }
}

function barColor(status: LiveAgent["status"]) {
  switch (status) {
    case "running": return "bg-yellow-500"
    case "done":    return "bg-emerald-500"
    case "error":   return "bg-red-500"
    case "timeout": return "bg-orange-500"
  }
}

interface Props {
  agent: LiveAgent
  compact?: boolean
}

export default function AgentRow({ agent, compact = false }: Props) {
  const [elapsed, setElapsed] = useState(0)
  const rafRef = useRef<number>(0)

  useEffect(() => {
    if (agent.status !== "running") {
      setElapsed(agent.duration ?? 0)
      return
    }
    const tick = () => {
      setElapsed(Date.now() - agent.startedAt)
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [agent.status, agent.startedAt, agent.duration])

  const ms  = agent.status === "running" ? elapsed : (agent.duration ?? elapsed)
  const pct = agent.status === "done" ? 100 : Math.min((ms / EXPECTED_MAX_MS) * 100, 90)

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className="w-20 text-gray-400 dark:text-gray-500 text-xs truncate shrink-0">{agent.name}</span>
        <div className="flex-1 h-1 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor(agent.status)} ${agent.status === "running" ? "bar-running" : ""}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    )
  }

  const secStr = `${(ms / 1000).toFixed(1)}s`

  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="w-28 text-gray-600 dark:text-gray-300 truncate shrink-0">{agent.name}</span>

      <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor(agent.status)} ${agent.status === "running" ? "bar-running" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className={`w-32 text-right shrink-0 text-xs ${statusColor(agent.status)}`}>
        {agent.status === "running" ? (
          <>
            {agent.currentTool && (
              <span className="text-gray-400 dark:text-gray-500">{agent.currentTool}… </span>
            )}
            {secStr}
          </>
        ) : (
          <span>{agent.status === "done" ? `✓ ${secStr}` : `✗ ${agent.status}`}</span>
        )}
      </div>
    </div>
  )
}
