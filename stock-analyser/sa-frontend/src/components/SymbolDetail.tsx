import type { Analysis } from "../types"

// ── Parsers ───────────────────────────────────────────────────────────────────

function parseSentiment(rec: string) {
  if (/bullish/i.test(rec)) return { label: "Bullish", color: "text-green-600 dark:text-green-400" }
  if (/bearish/i.test(rec)) return { label: "Bearish", color: "text-red-500 dark:text-red-400" }
  return { label: "Neutral", color: "text-yellow-500 dark:text-yellow-400" }
}

function parseRisk(rec: string) {
  if (/high.{0,10}risk|risk.{0,10}high/i.test(rec)) return { label: "High", color: "text-red-500 dark:text-red-400" }
  if (/low.{0,10}risk|risk.{0,10}low/i.test(rec)) return { label: "Low", color: "text-green-600 dark:text-green-400" }
  return { label: "Moderate", color: "text-yellow-500 dark:text-yellow-400" }
}

function parseVerdict(rec: string): { label: string; color: string; bg: string } {
  const m = rec.match(/\*?\*?Verdict:?\*?\*?\s*([^\n]+)/i)
  const raw = m ? m[1].replace(/\*/g, "").trim() : ""
  const short = raw.split(/[.,]/)[0].trim() || "—"
  if (/buy|bullish/i.test(short))
    return { label: `✓ ${short}`, color: "text-green-700 dark:text-green-300", bg: "bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800" }
  if (/avoid|sell|bearish/i.test(short))
    return { label: `✗ ${short}`, color: "text-red-600 dark:text-red-400", bg: "bg-red-50 dark:bg-red-900/30 border-red-200 dark:border-red-800" }
  return { label: short, color: "text-yellow-600 dark:text-yellow-400", bg: "bg-yellow-50 dark:bg-yellow-900/30 border-yellow-200 dark:border-yellow-800" }
}

function fmt(v: number | undefined, decimals = 2): string {
  return v != null ? v.toFixed(decimals) : "—"
}

// ── Metrics strip ─────────────────────────────────────────────────────────────

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-2 border-b border-gray-100 dark:border-gray-800">
      <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-sm font-semibold font-mono text-gray-800 dark:text-gray-100">{value}</span>
    </div>
  )
}

function MetricsGrid({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) return null
  const a = analysis as any
  const f = a?.fundamentals
  const price: number | undefined = a?.price
  const high52: number | undefined = f?.high_52w
  const low52: number | undefined = f?.low_52w
  const range52 = (high52 != null && low52 != null) ? `$${high52.toFixed(0)} / $${low52.toFixed(0)}` : "—"

  return (
    <div className="px-4 py-1 border-b border-gray-100 dark:border-gray-800 grid grid-cols-2 gap-x-4">
      {price != null && <MetricCell label="Price" value={`$${price.toFixed(2)}`} />}
      <MetricCell label="52W Range" value={range52} />
      <MetricCell label="Market Cap" value={f?.market_cap ?? "—"} />
      <MetricCell label="P/E Ratio" value={fmt(f?.pe, 1)} />
      <MetricCell label="Volume" value={a?.volume ?? "—"} />
      <MetricCell label="EPS" value={fmt(f?.eps)} />
    </div>
  )
}

// ── AI Insights ───────────────────────────────────────────────────────────────

function RecommendationText({ text }: { text: string }) {
  return (
    <div className="space-y-0.5 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" />
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return (
          <p key={i} className={/^\s*[-•*\d]/.test(line) ? "pl-3" : ""}>
            {parts.map((part, j) =>
              part.startsWith("**") && part.endsWith("**") ? (
                <strong key={j} className="font-semibold text-gray-900 dark:text-gray-100">
                  {part.slice(2, -2)}
                </strong>
              ) : part
            )}
          </p>
        )
      })}
    </div>
  )
}

function AIInsights({ analysis }: { analysis: Analysis }) {
  const sentiment = parseSentiment(analysis.recommendation)
  const risk = parseRisk(analysis.recommendation)
  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">AI Insights</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-800 ${sentiment.color}`}>{sentiment.label}</span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-800 ${risk.color}`}>Risk: {risk.label}</span>
      </div>
      <RecommendationText text={analysis.recommendation} />
    </div>
  )
}

// ── Main ──────────────────────────────────────────────────────────────────────

interface Props {
  symbol: string | null
  analysis: Analysis | null
}

export default function SymbolDetail({ symbol, analysis }: Props) {
  if (!symbol) {
    return (
      <div className="flex-1 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex items-center justify-center">
        <p className="text-sm text-gray-400 dark:text-gray-600 text-center px-4">Analyze a stock to see details</p>
      </div>
    )
  }

  const verdict = analysis ? parseVerdict(analysis.recommendation) : null
  const a = analysis as any

  return (
    <div className="flex-1 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Symbol header */}
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{symbol}</span>
          {a?.change_pct != null && (
            <span className={`text-sm font-semibold ${a.change_pct >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
              {a.change_pct >= 0 ? "+" : ""}{a.change_pct.toFixed(2)}%
            </span>
          )}
        </div>
        {verdict && (
          <span className={`mt-1.5 inline-block text-xs font-semibold px-2.5 py-1 rounded-full border ${verdict.color} ${verdict.bg}`}>
            {verdict.label}
          </span>
        )}
      </div>

      {/* Metrics grid */}
      <MetricsGrid analysis={analysis} />

      {/* AI Insights */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
        {analysis
          ? <AIInsights analysis={analysis} />
          : <p className="text-xs text-gray-400 dark:text-gray-600 text-center pt-4">Run an analysis to see AI insights</p>
        }
      </div>
    </div>
  )
}
