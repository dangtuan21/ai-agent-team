import { useNavigate } from "react-router-dom"
import type { QueryRow } from "../types"

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function fmtDur(ms: number | null) {
  if (ms == null) return "—"
  return `${(ms / 1000).toFixed(1)}s`
}

interface Props {
  queries: QueryRow[]
  loading: boolean
}

export default function RecentList({ queries, loading }: Props) {
  const navigate = useNavigate()

  return (
    <div>
      <h2 className="text-xs uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-2">
        Recent
      </h2>

      {loading ? (
        <div className="space-y-2">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-10 bg-gray-900 rounded animate-pulse" />
          ))}
        </div>
      ) : queries.length === 0 ? (
        <div className="text-gray-600 py-4">No queries yet</div>
      ) : (
        <div className="space-y-px">
          {queries.map((q) => (
            <button
              key={q.id}
              onClick={() => navigate(`/queries/${q.id}`)}
              className="w-full flex items-center gap-4 px-3 py-2.5 rounded hover:bg-gray-900 transition-colors text-left group"
            >
              {/* Status indicator */}
              <span className={`shrink-0 text-xs w-3 ${q.status === "ok" ? "text-emerald-400" : q.status === "error" ? "text-red-400" : "text-yellow-400"}`}>
                {q.status === "ok" ? "✓" : q.status === "error" ? "✗" : "·"}
              </span>

              {/* Query text */}
              <span className="flex-1 text-gray-300 truncate group-hover:text-gray-100 transition-colors">
                &ldquo;{q.queryText}&rdquo;
              </span>

              {/* Symbol badge */}
              {q.symbol && (
                <span className="shrink-0 text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                  {q.symbol}
                </span>
              )}

              {/* Duration */}
              <span className="shrink-0 text-gray-500 text-xs w-16 text-right">
                {fmtDur(q.durationMs)}
              </span>

              {/* Time */}
              <span className="shrink-0 text-gray-600 text-xs w-16 text-right">
                {fmtTime(q.startedAt)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
