import { useMemo } from "react"
import { useSSE } from "../hooks/useSSE"
import { useOverviewStats, useRecentQueries } from "../hooks/useQueries"
import StatsBar from "../components/StatsBar"
import RunningNow from "../components/RunningNow"
import RecentList from "../components/RecentList"
import type { QueryRow } from "../types"

export default function Dashboard() {
  const { connected, runningQueries, recentFromSSE } = useSSE()
  const { data: stats, isLoading: statsLoading } = useOverviewStats()
  const { data: historicalList, isLoading: queriesLoading } = useRecentQueries()

  // Merge SSE completions with historical REST data, deduplicated
  const recentQueries = useMemo<QueryRow[]>(() => {
    const historical = historicalList?.data ?? []
    const sseIds = new Set(recentFromSSE.map((q) => q.id))
    const deduped = historical.filter((q) => !sseIds.has(q.id))
    return [...recentFromSSE, ...deduped].slice(0, 30)
  }, [recentFromSSE, historicalList])

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-3 flex items-center justify-between">
        <span className="text-gray-200 font-semibold tracking-tight">Agent Monitor</span>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${connected ? "bg-emerald-400 animate-pulse" : "bg-gray-600"}`} />
          <span className={`text-xs ${connected ? "text-emerald-400" : "text-gray-600"}`}>
            {connected ? "LIVE" : "OFFLINE"}
          </span>
        </div>
      </header>

      {/* Stats bar */}
      <StatsBar stats={stats} loading={statsLoading} />

      {/* Main content */}
      <main className="max-w-4xl mx-auto px-6 py-6">
        <RunningNow queries={runningQueries} />
        <RecentList queries={recentQueries} loading={queriesLoading} />
      </main>
    </div>
  )
}
