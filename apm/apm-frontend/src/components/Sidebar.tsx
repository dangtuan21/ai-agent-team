import type { LiveQuery, QueryRow } from "../types"
import AgentRow from "./AgentRow"

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function fmtDur(ms: number | null) {
  if (ms == null) return ""
  return ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`
}

function RunningItem({
  query,
  selected,
  onSelect,
}: {
  query: LiveQuery
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-3 py-3 rounded-lg border transition-colors ${
        selected
          ? "bg-yellow-50 border-yellow-400/60 dark:bg-yellow-400/10 dark:border-yellow-500/40"
          : "bg-white border-gray-200 hover:border-gray-300 dark:bg-gray-900/60 dark:border-gray-800 dark:hover:border-gray-700"
      }`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse shrink-0" />
        <span className="text-gray-800 dark:text-gray-200 text-xs truncate leading-snug">
          {query.queryText}
        </span>
      </div>
      <div className="space-y-1 pl-3.5">
        {Object.values(query.agents)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((agent) => (
            <AgentRow key={agent.name} agent={agent} compact />
          ))}
      </div>
    </button>
  )
}

function RecentItem({
  query,
  selected,
  onSelect,
}: {
  query: QueryRow
  selected: boolean
  onSelect: () => void
}) {
  const ok = query.status === "ok"
  return (
    <button
      onClick={onSelect}
      className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2 ${
        selected
          ? "bg-gray-200 dark:bg-gray-800"
          : "hover:bg-gray-100 dark:hover:bg-gray-900"
      }`}
    >
      <span className={`text-xs mt-0.5 shrink-0 ${ok ? "text-emerald-500 dark:text-emerald-400" : query.status === "error" ? "text-red-500 dark:text-red-400" : "text-yellow-500 dark:text-yellow-400"}`}>
        {ok ? "✓" : "✗"}
      </span>
      <div className="flex-1 min-w-0">
        <div className="text-gray-700 dark:text-gray-300 text-xs truncate leading-snug">{query.query_text}</div>
        <div className="flex items-center gap-2 mt-0.5">
          {query.symbol && (
            <span className="text-gray-400 dark:text-gray-600 text-xs">{query.symbol}</span>
          )}
          <span className="text-gray-400 dark:text-gray-600 text-xs">{fmtDur(query.duration_ms)}</span>
          <span className="text-gray-400 dark:text-gray-700 text-xs ml-auto">{fmtTime(query.started_at)}</span>
        </div>
      </div>
    </button>
  )
}

interface Props {
  runningQueries: LiveQuery[]
  recentQueries: QueryRow[]
  loadingRecent: boolean
  selectedId: string | null
  onSelect: (id: string) => void
}

export default function Sidebar({
  runningQueries,
  recentQueries,
  loadingRecent,
  selectedId,
  onSelect,
}: Props) {
  return (
    <aside className="flex flex-col gap-4 overflow-y-auto">
      {runningQueries.length > 0 && (
        <section>
          <h2 className="text-xs uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2 px-1">
            Running
          </h2>
          <div className="space-y-2">
            {runningQueries.map((q) => (
              <RunningItem
                key={q.id}
                query={q}
                selected={selectedId === q.id}
                onSelect={() => onSelect(q.id)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xs uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-2 px-1">
          Recent
        </h2>
        {loadingRecent ? (
          <div className="space-y-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 dark:bg-gray-900 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : recentQueries.length === 0 ? (
          <p className="text-gray-400 dark:text-gray-700 text-xs px-1">No queries yet</p>
        ) : (
          <div className="space-y-px">
            {recentQueries.map((q) => (
              <RecentItem
                key={q.id}
                query={q}
                selected={selectedId === q.id}
                onSelect={() => onSelect(q.id)}
              />
            ))}
          </div>
        )}
      </section>
    </aside>
  )
}
