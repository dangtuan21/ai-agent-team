import { useState, useEffect } from "react"
import { useTheme } from "../hooks/useTheme"

const EXAMPLES = [
  "What price should I buy AAPL at?",
  "Is NVDA a good buy right now?",
  "Should I sell TSLA now?",
  "Give me a full analysis of MSFT",
]

const FEATURES = [
  { icon: "📊", label: "Technical Analysis" },
  { icon: "📰", label: "News Sentiment" },
  { icon: "💹", label: "Fundamentals" },
  { icon: "🤖", label: "AI Recommendation" },
]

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

interface Props {
  onStart: (query: string) => void
  onLogin?: () => void
  onExpert?: () => void
}

export default function LandingPage({ onStart, onLogin, onExpert }: Props) {
  const [query, setQuery] = useState("")
  const [visible, setVisible] = useState(false)
  const { theme, toggle } = useTheme()

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(id)
  }, [])

  function submit(q = query) {
    const trimmed = q.trim()
    if (!trimmed) return
    onStart(trimmed)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-emerald-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-emerald-950/20 flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-200/60 dark:border-gray-800/60 px-6 py-3.5 flex items-center justify-between backdrop-blur-sm">
        <div className="flex items-center gap-4">
          {onLogin && (
            <button
              onClick={onLogin}
              className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
            >
              Sign In
            </button>
          )}
          {onExpert && (
            <button
              onClick={onExpert}
              className="text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
            >
              Expert Dashboard
            </button>
          )}
        </div>
        <button
          onClick={toggle}
          title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>
      </header>

      {/* Main */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div
          className={`w-full max-w-2xl transition-all duration-600 ease-out ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          {/* Hero */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-medium mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              5 AI agents · real-time analysis
            </div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-3 tracking-tight leading-tight">
              Ask about any stock.<br />
              <span className="text-emerald-600 dark:text-emerald-400">Get expert-level insights.</span>
            </h1>
          </div>

          {/* Feature pills */}
          <div className="flex items-center justify-center gap-3 flex-wrap mb-8">
            {FEATURES.map(f => (
              <span key={f.label} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-white dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 shadow-sm">
                {f.icon} {f.label}
              </span>
            ))}
          </div>

          {/* Card */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-lg shadow-gray-100/80 dark:shadow-black/30 p-6">
            <textarea
              rows={3}
              placeholder="e.g. What price should I buy AAPL at?"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              autoFocus
              className="w-full px-4 py-3 mb-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 focus:bg-white dark:focus:bg-gray-900 transition-all"
            />

            <div className="flex flex-wrap gap-2 mb-5">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  onClick={() => submit(ex)}
                  className="text-xs px-3 py-1.5 rounded-full border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-emerald-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:border-emerald-700 dark:hover:text-emerald-400 dark:hover:bg-emerald-900/20 transition-all"
                >
                  {ex}
                </button>
              ))}
            </div>

            <button
              onClick={() => submit()}
              disabled={!query.trim()}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:text-gray-400 dark:disabled:text-gray-600 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm shadow-emerald-500/20 transition-all"
            >
              Analyze →
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-5">
            Results typically ready in 5–10 seconds
          </p>
        </div>
      </div>
    </div>
  )
}
