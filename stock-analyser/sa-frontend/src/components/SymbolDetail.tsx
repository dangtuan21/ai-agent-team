import { useState } from "react"
import type { Analysis } from "../types"

type Tab = "technical" | "fundamental" | "news"

// ── Parsers ───────────────────────────────────────────────────────────────────

function parseVerdict(rec: string) {
  const m = rec.match(/\*?\*?Verdict:?\*?\*?\s*([^\n]+)/i)
  return m ? m[1].replace(/\*/g, "").trim() : "—"
}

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

// ── Sub-components ────────────────────────────────────────────────────────────

function Placeholder({ label }: { label: string }) {
  return (
    <p className="text-xs text-gray-400 dark:text-gray-600 text-center py-8">
      {label} — available in Phase 2
    </p>
  )
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60 last:border-0">
      <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-xs font-mono text-gray-800 dark:text-gray-200">{value}</span>
    </div>
  )
}

function ChartPlaceholder() {
  return (
    <div className="h-32 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex items-center justify-center mb-4">
      <div className="text-center">
        <svg className="w-8 h-8 text-gray-300 dark:text-gray-700 mx-auto mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
        </svg>
        <p className="text-xs text-gray-400 dark:text-gray-600">Candlestick chart — Phase 2</p>
      </div>
    </div>
  )
}

function TechnicalTab() {
  return (
    <div>
      <ChartPlaceholder />
      <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
        Indicators
      </div>
      <MetricRow label="RSI (14)" value="—" />
      <MetricRow label="MACD" value="—" />
      <MetricRow label="SMA 50" value="—" />
      <MetricRow label="EMA 20" value="—" />
    </div>
  )
}

function FundamentalTab() {
  return (
    <div>
      <MetricRow label="P/E Ratio" value="—" />
      <MetricRow label="EPS" value="—" />
      <MetricRow label="Dividend Yield" value="—" />
      <MetricRow label="Market Cap" value="—" />
      <MetricRow label="52w High" value="—" />
      <MetricRow label="52w Low" value="—" />
    </div>
  )
}

function NewsTab() {
  return <Placeholder label="News headlines" />
}

function RecommendationText({ text }: { text: string }) {
  return (
    <div className="space-y-0.5 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
      {text.split("\n").map((line, i) => {
        if (!line.trim()) return <div key={i} className="h-2" />
        const isBullet = /^\s*[-•*\d]/.test(line)
        const parts = line.split(/(\*\*[^*]+\*\*)/)
        return (
          <p key={i} className={isBullet ? "pl-3" : ""}>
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
      {/* Summary badges */}
      <div className="flex items-center gap-3 mb-4">
        <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
          AI Insights
        </div>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-800 ${sentiment.color}`}>
          {sentiment.label}
        </span>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-50 dark:bg-gray-800 ${risk.color}`}>
          Risk: {risk.label}
        </span>
      </div>

      {/* Full recommendation always visible */}
      <RecommendationText text={analysis.recommendation} />
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

interface Props {
  symbol: string | null
  analysis: Analysis | null
}

const TABS: { id: Tab; label: string }[] = [
  { id: "technical", label: "Technical" },
  { id: "fundamental", label: "Fundamental" },
  { id: "news", label: "News" },
]

export default function SymbolDetail({ symbol, analysis }: Props) {
  const [activeTab, setActiveTab] = useState<Tab>("technical")

  if (!symbol) {
    return (
      <div className="flex-1 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex items-center justify-center">
        <p className="text-sm text-gray-400 dark:text-gray-600">Select a symbol to see details</p>
      </div>
    )
  }

  return (
    <div className="flex-1 min-w-0 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Symbol Details
        </span>
        <span className="ml-2 text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
          {symbol}
        </span>
      </div>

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
        {activeTab === "technical" && <TechnicalTab />}
        {activeTab === "fundamental" && <FundamentalTab />}
        {activeTab === "news" && <NewsTab />}
        {analysis && <AIInsights analysis={analysis} />}
      </div>
    </div>
  )
}
