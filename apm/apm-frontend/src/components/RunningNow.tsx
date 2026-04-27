import { useEffect, useState } from "react"
import AgentRow from "./AgentRow"
import type { LiveQuery } from "../types"

function ElapsedLabel({ startedAt }: { startedAt: number }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setElapsed(Date.now() - startedAt), 200)
    return () => clearInterval(id)
  }, [startedAt])

  return (
    <span className="text-gray-500 text-xs">
      {(elapsed / 1000).toFixed(1)}s ago
    </span>
  )
}

interface Props {
  queries: LiveQuery[]
}

export default function RunningNow({ queries }: Props) {
  if (queries.length === 0) {
    return (
      <div className="mb-8">
        <SectionHeader title="Running Now" />
        <div className="text-gray-600 py-4">No active queries</div>
      </div>
    )
  }

  return (
    <div className="mb-8">
      <SectionHeader title="Running Now" />
      <div className="space-y-5">
        {queries.map((q) => (
          <div key={q.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
            {/* Query header */}
            <div className="flex items-start justify-between gap-4 mb-3">
              <span className="text-gray-200 leading-snug">
                &ldquo;{q.queryText}&rdquo;
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {q.symbol && (
                  <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                    {q.symbol}
                  </span>
                )}
                <ElapsedLabel startedAt={q.startedAt} />
              </div>
            </div>

            {/* Agent rows */}
            {Object.values(q.agents).length === 0 ? (
              <div className="text-gray-600 text-xs">Waiting for agents…</div>
            ) : (
              <div className="divide-y divide-gray-800/50">
                {Object.values(q.agents)
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((agent) => (
                    <AgentRow key={agent.name} agent={agent} />
                  ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function SectionHeader({ title }: { title: string }) {
  return (
    <h2 className="text-xs uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-2">
      {title}
    </h2>
  )
}
