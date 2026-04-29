import { useMemo, useState } from "react"
import { useSSE } from "../hooks/useSSE"
import { useOverviewStats, useRecentQueries } from "../hooks/useQueries"
import { useTheme } from "../hooks/useTheme"
import StatsBar from "../components/StatsBar"
import Sidebar from "../components/Sidebar"
import DetailPanel from "../components/DetailPanel"
import type { QueryRow } from "../types"

function ThemeToggle({ theme, toggle }: { theme: "dark" | "light"; toggle: () => void }) {
  return (
    <button
      onClick={toggle}
      className="p-1.5 rounded-md text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? (
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
        </svg>
      )}
    </button>
  )
}

export default function Dashboard() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { theme, toggle } = useTheme()

  const { connected, runningQueries, recentFromSSE } = useSSE()
  const { data: stats, isLoading: statsLoading } = useOverviewStats()
  const { data: historicalList, isLoading: queriesLoading } = useRecentQueries()

  const recentQueries = useMemo<QueryRow[]>(() => {
    const historical = historicalList?.data ?? []
    const runningIds = new Set(runningQueries.map((q) => q.id))
    const seen = new Set<string>()
    const merged: QueryRow[] = []
    for (const q of [...recentFromSSE, ...historical]) {
      if (!seen.has(q.id) && !runningIds.has(q.id)) {
        seen.add(q.id)
        merged.push(q)
      }
    }
    return merged.sort((a, b) => b.started_at - a.started_at).slice(0, 50)
  }, [recentFromSSE, historicalList, runningQueries])

  const effectiveId =
    selectedId ??
    (runningQueries[0]?.id ?? recentQueries[0]?.id ?? null)

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-950 overflow-hidden">
      {/* Header */}
      <header className="shrink-0 border-b border-gray-200 dark:border-gray-800 px-5 py-3 flex items-center justify-between">
        <span className="text-gray-800 dark:text-gray-200 font-semibold tracking-tight">Agent Monitor</span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${connected ? "bg-emerald-400 animate-pulse" : "bg-gray-400 dark:bg-gray-600"}`} />
            <span className={`text-xs ${connected ? "text-emerald-500 dark:text-emerald-400" : "text-gray-400 dark:text-gray-600"}`}>
              {connected ? "LIVE" : "OFFLINE"}
            </span>
          </div>
          <ThemeToggle theme={theme} toggle={toggle} />
        </div>
      </header>

      {/* Stats bar */}
      <div className="shrink-0">
        <StatsBar stats={stats} loading={statsLoading} />
      </div>

      {/* Split pane */}
      <div className="flex flex-1 min-h-0">
        {/* Left sidebar */}
        <div className="w-72 shrink-0 border-r border-gray-200 dark:border-gray-800 p-3 overflow-y-auto">
          <Sidebar
            runningQueries={runningQueries}
            recentQueries={recentQueries}
            loadingRecent={queriesLoading}
            selectedId={effectiveId}
            onSelect={setSelectedId}
          />
        </div>

        {/* Right detail panel */}
        <div className="flex-1 min-w-0">
          <DetailPanel queryId={effectiveId} />
        </div>
      </div>
    </div>
  )
}
