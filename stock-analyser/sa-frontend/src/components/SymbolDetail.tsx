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

function fmt(v: number | undefined, decimals = 2) {
  return v != null ? v.toFixed(decimals) : "—"
}

// ── Sub-components ────────────────────────────────────────────────────────────

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60 last:border-0">
      <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
      <span className="text-xs font-mono text-gray-800 dark:text-gray-200">{value}</span>
    </div>
  )
}

function SignalBadge({ value }: { value?: string }) {
  if (!value) return <span className="text-xs font-mono text-gray-800 dark:text-gray-200">—</span>
  const color =
    /buy|bullish|overbought/i.test(value) ? "text-green-600 dark:text-green-400" :
    /sell|bearish|oversold/i.test(value)  ? "text-red-500 dark:text-red-400" :
    "text-yellow-500 dark:text-yellow-400"
  return <span className={`text-xs font-semibold ${color}`}>{value}</span>
}

function TechnicalTab({ analysis, candles }: { analysis: Analysis | null; candles: Candle[] }) {
  const t = analysis?.technicals
  return (
    <div>
      <CandlestickChart candles={candles} />
      <div className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
        Indicators
      </div>
      <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60">
        <span className="text-xs text-gray-500 dark:text-gray-400">RSI (14)</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-gray-800 dark:text-gray-200">{fmt(t?.rsi, 1)}</span>
          <SignalBadge value={t?.rsi_signal} />
        </div>
      </div>
      <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60">
        <span className="text-xs text-gray-500 dark:text-gray-400">MACD</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-gray-800 dark:text-gray-200">{fmt(t?.macd)}</span>
          <SignalBadge value={t?.macd_momentum} />
        </div>
      </div>
      <MetricRow label="MACD Signal" value={fmt(t?.macd_signal)} />
      <MetricRow label="MACD Histogram" value={fmt(t?.macd_histogram)} />
      <MetricRow label="SMA 20" value={fmt(t?.sma_20)} />
      <MetricRow label="SMA 50" value={fmt(t?.sma_50)} />
      <MetricRow label="EMA 12" value={fmt(t?.ema_12)} />
      <MetricRow label="EMA 26" value={fmt(t?.ema_26)} />
      {t?.trend && (
        <div className="flex items-center justify-between py-1.5">
          <span className="text-xs text-gray-500 dark:text-gray-400">Trend</span>
          <SignalBadge value={t.trend} />
        </div>
      )}
    </div>
  )
}

function FundamentalTab({ analysis }: { analysis: Analysis | null }) {
  const f = analysis?.fundamentals
  const q = analysis as any
  return (
    <div>
      <MetricRow label="Market Cap"   value={f?.market_cap ?? "—"} />
      <MetricRow label="P/E Ratio"    value={fmt(f?.pe)} />
      <MetricRow label="Forward P/E"  value={fmt(f?.forward_pe)} />
      <MetricRow label="EPS"          value={fmt(f?.eps)} />
      <MetricRow label="52w High"     value={f?.high_52w != null ? `$${f.high_52w.toFixed(2)}` : "—"} />
      <MetricRow label="52w Low"      value={f?.low_52w  != null ? `$${f.low_52w.toFixed(2)}`  : "—"} />
      {q?.sentiment && (
        <>
          <div className="mt-3 mb-2 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Sentiment
          </div>
          <div className="flex items-center justify-between py-1.5 border-b border-gray-50 dark:border-gray-800/60">
            <span className="text-xs text-gray-500 dark:text-gray-400">Signal</span>
            <SignalBadge value={q.sentiment.signal} />
          </div>
          <MetricRow label="Score" value={q.sentiment.score != null ? q.sentiment.score.toFixed(3) : "—"} />
        </>
      )}
    </div>
  )
}

function NewsTab({ analysis }: { analysis: Analysis | null }) {
  const articles = analysis?.news
  if (!articles || articles.length === 0) {
    return (
      <p className="text-xs text-gray-400 dark:text-gray-600 text-center py-8">
        No news available
      </p>
    )
  }
  return (
    <div className="space-y-3">
      {articles.map((a, i) => (
        <div key={i} className="border-b border-gray-50 dark:border-gray-800/60 pb-2 last:border-0">
          {a.url ? (
            <a
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline leading-snug block"
            >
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
      <RecommendationText text={analysis.recommendation} />
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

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

  const a = analysis as any
  const price = a?.price
  const changePct = a?.change_pct
  const volume = a?.volume

  return (
    <div className="flex-1 min-w-0 bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3">
        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
          Symbol Details
        </span>
        <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">{symbol}</span>
        {price != null && (
          <>
            <span className="text-xs font-mono font-semibold text-gray-800 dark:text-gray-100">
              ${price.toFixed(2)}
            </span>
            {changePct != null && (
              <span className={`text-xs font-semibold ${changePct >= 0 ? "text-green-600 dark:text-green-400" : "text-red-500 dark:text-red-400"}`}>
                {changePct >= 0 ? "+" : ""}{changePct.toFixed(2)}%
              </span>
            )}
          </>
        )}
        {volume && (
          <span className="text-xs text-gray-400 dark:text-gray-500 ml-auto">Vol {volume}</span>
        )}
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
        {activeTab === "technical"   && <TechnicalTab   analysis={analysis} candles={candles} />}
        {activeTab === "fundamental" && <FundamentalTab analysis={analysis} />}
        {activeTab === "news"        && <NewsTab        analysis={analysis} />}
        {analysis && <AIInsights analysis={analysis} />}
      </div>
    </div>
  )
}
