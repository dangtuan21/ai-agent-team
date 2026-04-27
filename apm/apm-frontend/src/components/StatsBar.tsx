import type { OverviewStats } from "../types"

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 px-5 py-4 border-r border-gray-200 dark:border-gray-800 last:border-r-0">
      <div className="text-2xl font-semibold text-gray-800 dark:text-gray-100">{value}</div>
      <div className="text-xs text-gray-500 mt-1 uppercase tracking-wider">{label}</div>
    </div>
  )
}

function fmt(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

interface Props {
  stats: OverviewStats | undefined
  loading: boolean
}

export default function StatsBar({ stats, loading }: Props) {
  if (loading || !stats) {
    return (
      <div className="flex border-b border-gray-200 dark:border-gray-800 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex-1 px-5 py-4 border-r border-gray-200 dark:border-gray-800 last:border-r-0">
            <div className="h-7 w-16 bg-gray-200 dark:bg-gray-800 rounded mb-2" />
            <div className="h-3 w-20 bg-gray-200 dark:bg-gray-800 rounded" />
          </div>
        ))}
      </div>
    )
  }

  const tokens = stats.total_input_tokens + stats.total_output_tokens
  const successPct = stats.total_queries > 0
    ? ((stats.successful / stats.total_queries) * 100).toFixed(1)
    : "—"

  return (
    <div className="flex border-b border-gray-200 dark:border-gray-800">
      <Tile label="Total queries"  value={fmt(stats.total_queries)} />
      <Tile label="Avg duration"   value={`${(stats.avg_duration_ms / 1000).toFixed(1)}s`} />
      <Tile label="Success rate"   value={`${successPct}%`} />
      <Tile label="Tokens used"    value={fmt(tokens)} />
    </div>
  )
}
