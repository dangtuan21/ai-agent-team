import { useState } from "react"
import type { Analysis, Candle } from "../types"
import CandlestickChart from "./CandlestickChart"

type Tab = "technical" | "fundamental" | "news"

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

// ── Shared badge ──────────────────────────────────────────────────────────────

function SignalBadge({ value }: { value?: string }) {
  if (!value) return null
  const color =
    /buy|bullish|golden|uptrend|strong/i.test(value) ? "bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300" :
    /sell|bearish|dead|downtrend|weak/i.test(value)  ? "bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400" :
    "bg-yellow-100 dark:bg-yellow-900/40 text-yellow-700 dark:text-yellow-300"
  return (
    <span className={`inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${color}`}>
      {value}
    </span>
  )
}

// ── Metrics strip ─────────────────────────────────────────────────────────────

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 px-4 py-2 border-r border-gray-100 dark:border-gray-800 last:border-0">
      <span className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-sm font-semibold font-mono text-gray-800 dark:text-gray-100">{value}</span>
    </div>
  )
}

function MetricsStrip({ analysis }: { analysis: Analysis | null }) {
  if (!analysis) return null
  const a = analysis as any
  const f = a?.fundamentals
  const price: number | undefined = a?.price
  const high52: number | undefined = f?.high_52w
  const low52: number | undefined = f?.low_52w
  const range52 = (high52 != null && low52 != null) ? `$${high52.toFixed(0)} / $${low52.toFixed(0)}` : "—"

  return (
    <div className="shrink-0 flex border-b border-gray-100 dark:border-gray-800 overflow-x-auto">
      {price != null && <MetricCell label="Price" value={`$${price.toFixed(2)}`} />}
      <MetricCell label="52W Range" value={range52} />
      <MetricCell label="Market Cap" value={f?.market_cap ?? "—"} />
      <MetricCell label="P/E Ratio" value={fmt(f?.pe, 1)} />
      <MetricCell label="Volume" value={a?.volume ?? "—"} />
    </div>
  )
}

// ── Indicator cards ───────────────────────────────────────────────────────────

function IndicatorCard({
  icon, label, value, subValue, badge,
}: {
  icon: React.ReactNode
  label: string
  value: string
  subValue?: string
  badge?: string
}) {
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 p-3 flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-gray-400 dark:text-gray-500">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className="text-sm font-semibold text-gray-800 dark:text-gray-100">{value}</div>
      {subValue && <div className="text-xs text-gray-500 dark:text-gray-400">{subValue}</div>}
      {badge && <SignalBadge value={badge} />}
    </div>
  )
}

function LineChartIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4" />
    </svg>
  )
}

function BarChartIcon() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  )
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

function TechnicalTab({ analysis, candles }: { analysis: Analysis | null; candles: Candle[] }) {
  const t = analysis?.technicals

  const maLabel = t?.sma_20 != null && t?.sma_50 != null
    ? (t.sma_20 > t.sma_50 ? "Golden Cross" : "Death Cross")
    : "—"
  const maBadge = t?.trend ?? (t?.sma_20 != null && t?.sma_50 != null
    ? (t.sma_20 > t.sma_50 ? "Uptrend" : "Downtrend")
    : undefined)

  const emaLabel = t?.ema_12 != null && t?.ema_26 != null
    ? `EMA12: ${t.ema_12.toFixed(2)} / EMA26: ${t.ema_26.toFixed(2)}`
    : "—"
  const emaBadge = t?.ema_12 != null && t?.ema_26 != null
    ? (t.ema_12 > t.ema_26 ? "Bullish" : "Bearish")
    : undefined

  return (
    <div>
      <div className="mb-1 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
        Price Chart
      </div>
      <CandlestickChart candles={candles} />

      <div className="mb-2 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
        Indicators
      </div>
      <div className="grid grid-cols-2 gap-2">
        <IndicatorCard
          icon={<LineChartIcon />}
          label="RSI (14)"
          value={t?.rsi != null ? `${t.rsi.toFixed(1)}` : "—"}
          subValue={t?.rsi_signal ?? undefined}
          badge={
            t?.rsi != null
              ? t.rsi > 70 ? "Overbought" : t.rsi < 30 ? "Oversold" : t.rsi > 60 ? "Nearing Overbought" : "Neutral"
              : undefined
          }
        />
        <IndicatorCard
          icon={<BarChartIcon />}
          label="MACD"
          value={t?.macd != null ? `Signal: ${fmt(t.macd_signal)}` : "—"}
          subValue={t?.macd != null ? `MACD: ${fmt(t.macd)}` : undefined}
          badge={t?.macd_momentum ?? undefined}
        />
        <IndicatorCard
          icon={<LineChartIcon />}
          label="MA (20/50)"
          value={maLabel}
          subValue={t?.sma_20 != null ? `SMA20: ${fmt(t.sma_20)} · SMA50: ${fmt(t.sma_50)}` : undefined}
          badge={maBadge}
        />
        <IndicatorCard
          icon={<BarChartIcon />}
          label="EMA (12/26)"
          value={t?.ema_12 != null ? `${fmt(t.ema_12)}` : "—"}
          subValue={emaLabel !== "—" ? emaLabel : undefined}
          badge={emaBadge}
        />
      </div>
    </div>
  )
}

function FundamentalTab({ analysis }: { analysis: Analysis | null }) {
  const f = analysis?.fundamentals
  const a = analysis as any
  return (
    <div className="space-y-0">
      {[
        ["Market Cap",   f?.market_cap ?? "—"],
        ["P/E Ratio",    fmt(f?.pe, 1)],
        ["Forward P/E",  fmt(f?.forward_pe, 1)],
        ["EPS",          fmt(f?.eps)],
        ["52w High",     f?.high_52w != null ? `$${f.high_52w.toFixed(2)}` : "—"],
        ["52w Low",      f?.low_52w  != null ? `$${f.low_52w.toFixed(2)}`  : "—"],
      ].map(([label, value]) => (
        <div key={label} className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60 last:border-0">
          <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
          <span className="text-xs font-mono text-gray-800 dark:text-gray-200">{value}</span>
        </div>
      ))}
      {a?.sentiment && (
        <>
          <div className="pt-3 pb-1.5 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Sentiment
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60">
            <span className="text-xs text-gray-500 dark:text-gray-400">Signal</span>
            <SignalBadge value={a.sentiment.signal} />
          </div>
          <div className="flex items-center justify-between py-1.5">
            <span className="text-xs text-gray-500 dark:text-gray-400">Score</span>
            <span className="text-xs font-mono text-gray-800 dark:text-gray-200">
              {a.sentiment.score != null ? a.sentiment.score.toFixed(3) : "—"}
            </span>
          </div>
        </>
      )}
    </div>
  )
}

function NewsTab({ analysis }: { analysis: Analysis | null }) {
  const articles = analysis?.news
  if (!articles || articles.length === 0) {
    return <p className="text-xs text-gray-400 dark:text-gray-600 text-center py-8">No news available</p>
  }
  return (
    <div className="space-y-3">
      {articles.map((a, i) => (
        <div key={i} className="border-b border-gray-50 dark:border-gray-800/60 pb-2 last:border-0">
          {a.url ? (
            <a href={a.url} target="_blank" rel="noopener noreferrer"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline leading-snug block">
              {a.title}
            </a>
          ) : (
            <p className="text-xs font-medium text-gray-800 dark:text-gray-200 leading-snug">{a.title}</p>
          )}
          <p className="text-xs text-gray-400 dark:text-gray-600 mt-0.5">
            {a.source}{a.published ? ` · ${a.published}` : ""}
          </p>
        </div>
      ))}
    </div>
  )
}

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
    <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
      <div className="flex items-center gap-3 mb-4">
        <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">AI Insights</div>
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
  candles: Candle[]
}

const TABS: { id: Tab; label: string }[] = [
  { id: "technical",   label: "Technical" },
  { id: "fundamental", label: "Fundamental" },
  { id: "news",        label: "News" },
]

export default function SymbolDetail({ symbol, analysis, candles }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("technical")

  if (!symbol) {
    return (
      <div className="flex-1 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex items-center justify-center">
        <p className="text-sm text-gray-400 dark:text-gray-600">Select a symbol to see details</p>
      </div>
    )
  }

  const verdict = analysis ? parseVerdict(analysis.recommendation) : null

  return (
    <div className="flex-1 min-w-0 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Symbol header */}
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
        <div>
          <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{symbol}</span>
          {(analysis as any)?.change_pct != null && (
            <span className={`ml-2 text-sm font-semibold ${(analysis as any).change_pct >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
              {(analysis as any).change_pct >= 0 ? "+" : ""}{(analysis as any).change_pct.toFixed(2)}%
            </span>
          )}
        </div>
        {verdict && (
          <span className={`ml-auto text-xs font-semibold px-3 py-1 rounded-full border ${verdict.color} ${verdict.bg}`}>
            {verdict.label}
          </span>
        )}
      </div>

      {/* Metrics strip */}
      <MetricsStrip analysis={analysis} />

      {/* Tabs */}
      <div className="px-4 pt-2 shrink-0 flex gap-1 border-b border-gray-100 dark:border-gray-800">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id)}
            className={`px-3 py-1.5 text-xs rounded-t transition-colors ${
              activeTab === t.id
                ? "text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400 font-medium"
                : "text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3">
        {activeTab === "technical"   && <TechnicalTab   analysis={analysis} candles={candles} />}
        {activeTab === "fundamental" && <FundamentalTab analysis={analysis} />}
        {activeTab === "news"        && <NewsTab        analysis={analysis} />}
        {analysis && <AIInsights analysis={analysis} />}
      </div>
    </div>
  )
}
