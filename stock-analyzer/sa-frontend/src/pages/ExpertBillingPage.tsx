import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

interface BillingRow {
  _id: string
  user: { _id: string; email: string; nickname?: string } | null
  createdAt: string
  rate: number
  rating?: number
  payment: { paymentDecision: string; submittedAt: string }
}

interface BillingData {
  totalSessions: number
  avgRating: number
  rows: BillingRow[]
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
}

function StarRating({ rating }: { rating?: number }) {
  if (!rating) return <span className="text-gray-300 dark:text-gray-600">—</span>
  const full = Math.round(rating)
  return (
    <span className="text-yellow-500">
      {"★".repeat(full)}{"☆".repeat(5 - full)}
    </span>
  )
}

interface Props {
  onBack: () => void
}

export default function ExpertBilling({ onBack }: Props) {
  const { token } = useAuth()
  const [data, setData] = useState<BillingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showDropdown, setShowDropdown] = useState(false)
  const { user, logout } = useAuth()

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/expert/billing`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [token])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950/20">
      {/* Header */}
      <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
          </div>
          <h1
            className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Expert Billing
          </h1>
        </div>
        <div className="flex items-center gap-3 relative">
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors cursor-pointer"
          >
            Hi {user?.nickname || user?.email} <svg className="w-3 h-3 inline-block ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 py-1 z-50">
              <button
                onClick={() => { setShowDropdown(false); logout(); window.location.href = "/" }}
                className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Back link */}
        <button
          onClick={onBack}
          className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors mb-6 inline-flex items-center gap-1"
        >
          ← Back to Chat
        </button>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600" />
          </div>
        ) : !data || data.rows.length === 0 ? (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            No paid sessions yet
          </div>
        ) : (
          <>
            {/* Summary card */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm mb-6">
              <div className="flex items-baseline gap-4">
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Paid Sessions</div>
                  <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">{data.totalSessions}</div>
                </div>
                <div className="h-8 w-px bg-gray-200 dark:bg-gray-700" />
                <div>
                  <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">Avg Rating</div>
                  <div className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                    {data.avgRating.toFixed(1)} ★
                  </div>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                      <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Date</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-500 dark:text-gray-400">User</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Rate</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-500 dark:text-gray-400">Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row) => (
                      <tr key={row._id} className="border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {formatDate(row.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-gray-900 dark:text-gray-100 font-medium">
                          {row.user?.nickname || row.user?.email || "—"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-gray-100">
                          ${row.rate}/hr
                        </td>
                        <td className="px-4 py-3 text-center">
                          <StarRating rating={row.rating} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="text-xs text-gray-400 dark:text-gray-500 mt-4 text-center">
              Showing {data.totalSessions} paid session{data.totalSessions !== 1 ? "s" : ""}
            </p>
          </>
        )}
      </div>
    </div>
  )
}
