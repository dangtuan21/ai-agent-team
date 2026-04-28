import { useState } from "react"
import { useTheme } from "../hooks/useTheme"

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ""

const EXAMPLES = [
  "What price should I buy AAPL at?",
  "Is NVDA a good buy right now?",
  "Should I sell TSLA now?",
  "Give me a full analysis of MSFT",
]

type Phase =
  | { tag: "idle" }
  | { tag: "loading"; query: string }
  | { tag: "result"; query: string; symbol: string; recommendation: string; duration: number }
  | { tag: "error"; query: string; message: string }

type HistoryItem = {
  symbol: string
  query: string
  result: string
  created_at: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function SunIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707M17.657 17.657l-.707-.707M6.343 6.343l-.707-.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  )
}

function MoonIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
    </svg>
  )
}

function Spinner() {
  return (
    <div className="w-8 h-8 border-2 border-gray-200 dark:border-gray-800 border-t-emerald-500 rounded-full animate-spin" />
  )
}

function Recommendation({ text }: { text: string }) {
  const lines = text.split("\n")
  return (
    <div className="space-y-0.5 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-3" />
        const isBullet = /^\s*[-•*]/.test(line)
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return (
          <p key={i} className={isBullet ? "pl-4" : ""}>
            {parts.map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j} className="font-semibold text-gray-900 dark:text-gray-100">
                  {part.slice(2, -2)}
                </strong>
              ) : (
                part
              )
            )}
          </p>
        )
      })}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function Home() {
  const [query, setQuery] = useState("")
  const [phase, setPhase] = useState<Phase>({ tag: "idle" })
  const [history, setHistory] = useState<HistoryItem[]>([])
  const { theme, toggle } = useTheme()

  async function fetchHistory(symbol: string) {
    try {
      const res = await fetch(`${API_BASE}/api/history?symbol=${encodeURIComponent(symbol)}`)
      if (res.ok) setHistory(await res.json())
    } catch {
      // best-effort
    }
  }

  async function submit() {
    const q = query.trim()
    if (!q) return
    setHistory([])
    setPhase({ tag: "loading", query: q })
    const t0 = Date.now()
    try {
      const res = await fetch(`${API_BASE}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail ?? res.statusText)
      }
      const data = await res.json()
      setPhase({
        tag: "result",
        query: q,
        symbol: data.symbol,
        recommendation: data.recommendation,
        duration: Date.now() - t0,
      })
      fetchHistory(data.symbol)
    } catch (e: unknown) {
      const raw = e instanceof Error ? e.message : "Something went wrong"
      const message = raw.includes("429") || raw.toLowerCase().includes("rate limit")
        ? "Rate limit reached (free tier: 20 req/min). The system will retry automatically — or wait 60s and try again."
        : raw
      setPhase({ tag: "error", query: q, message })
    }
  }

  function reset() {
    setPhase({ tag: "idle" })
    setQuery("")
    setHistory([])
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-800 px-6 py-3 flex items-center justify-between">
        <span className="font-semibold tracking-tight text-gray-800 dark:text-gray-200">
          Stock Analyzer
        </span>
        <button
          onClick={toggle}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>

      {/* Content */}
      <main className="max-w-2xl mx-auto px-6 py-12">

        {/* ── Idle ── */}
        {phase.tag === "idle" && (
          <>
            <div className="text-center mb-10">
              <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                Ask about any stock
              </h1>
              <p className="text-sm text-gray-500">
                5 specialist agents analyze it in parallel
              </p>
            </div>

            <textarea
              rows={3}
              placeholder="What price should I buy AAPL at?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              className="w-full px-4 py-3 mb-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition-colors"
            />

            <div className="flex flex-wrap gap-2 mb-5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setQuery(ex)}
                  className="text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-gray-500 hover:border-emerald-500 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>

            <button
              onClick={submit}
              disabled={!query.trim()}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed text-white font-medium text-sm transition-colors"
            >
              Analyze →
            </button>
          </>
        )}

        {/* ── Loading ── */}
        {phase.tag === "loading" && (
          <div className="flex flex-col items-center gap-6 py-16 text-center">
            <Spinner />
            <div>
              <p className="text-gray-700 dark:text-gray-300 text-sm mb-1">
                &ldquo;{phase.query}&rdquo;
              </p>
              <p className="text-xs text-gray-400">
                5 agents running in parallel · typically 5–10s
              </p>
            </div>
          </div>
        )}

        {/* ── Result ── */}
        {phase.tag === "result" && (
          <>
            {/* Meta */}
            <div className="mb-5">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-400/10 text-emerald-600 dark:text-emerald-400">
                  {phase.symbol}
                </span>
                <span className="text-xs text-gray-400">
                  {(phase.duration / 1000).toFixed(1)}s
                </span>
              </div>
              <p className="text-xs text-gray-400">&ldquo;{phase.query}&rdquo;</p>
            </div>

            {/* Recommendation card */}
            <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/60 p-5 mb-5">
              <Recommendation text={phase.recommendation} />
            </div>

            <button
              onClick={reset}
              className="w-full py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition-colors"
            >
              Ask another question
            </button>

            {/* History */}
            {history.length > 0 && (
              <div className="mt-10">
                <h2 className="text-xs uppercase tracking-widest text-gray-400 dark:text-gray-600 mb-3">
                  Past analyses — {phase.symbol}
                </h2>
                <div className="space-y-2">
                  {history.map((item, i) => (
                    <details
                      key={i}
                      className="group rounded-lg border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900/40"
                    >
                      <summary className="px-4 py-3 cursor-pointer list-none flex items-center justify-between text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200">
                        <span className="truncate mr-4">{item.query}</span>
                        <span className="text-xs text-gray-400 dark:text-gray-600 shrink-0">
                          {item.created_at?.slice(0, 10)}
                        </span>
                      </summary>
                      <div className="px-4 pb-4 pt-2 border-t border-gray-100 dark:border-gray-800">
                        <Recommendation text={item.result} />
                      </div>
                    </details>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Error ── */}
        {phase.tag === "error" && (
          <div className="flex flex-col items-center gap-5 py-8 text-center">
            <div className="w-full rounded-xl border border-red-200 dark:border-red-800/50 bg-red-50 dark:bg-red-900/20 p-5">
              <p className="text-red-600 dark:text-red-400 text-sm">{phase.message}</p>
            </div>
            <p className="text-xs text-gray-400">&ldquo;{phase.query}&rdquo;</p>
            <div className="flex gap-3">
              <button
                onClick={submit}
                className="py-2 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors"
              >
                Retry
              </button>
              <button
                onClick={reset}
                className="py-2 px-5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm transition-colors"
              >
                Start over
              </button>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}
