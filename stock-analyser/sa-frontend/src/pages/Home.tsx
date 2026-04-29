import { useState } from "react"
import { useTheme } from "../hooks/useTheme"
import ChatPanel from "../components/ChatPanel"
import SymbolList from "../components/SymbolList"
import SymbolDetail from "../components/SymbolDetail"
import SymbolTabs from "../components/SymbolTabs"
import BottomToolbar from "../components/BottomToolbar"
import type { Message, Analysis, Candle } from "../types"

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? ""
const MIN_W = 160
const clamp = (v: number) => Math.max(MIN_W, Math.min(700, v))

function Splitter({ onDrag }: { onDrag: (delta: number) => void }) {
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
    document.body.style.userSelect = "none"
    document.body.style.cursor = "col-resize"
    let lastX = e.clientX
    const onMove = (ev: MouseEvent) => {
      onDrag(ev.clientX - lastX)
      lastX = ev.clientX
    }
    const onUp = () => {
      document.body.style.userSelect = ""
      document.body.style.cursor = ""
      document.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseup", onUp)
    }
    document.addEventListener("mousemove", onMove)
    document.addEventListener("mouseup", onUp)
  }
  return (
    <div
      onMouseDown={handleMouseDown}
      className="w-2 shrink-0 cursor-col-resize flex items-center justify-center group"
    >
      <div className="w-px h-full bg-gray-200 dark:bg-gray-800 group-hover:bg-blue-400 dark:group-hover:bg-blue-500 transition-colors" />
    </div>
  )
}

function extractSummary(rec: string): string {
  const m = rec.match(/\*?\*?Verdict:?\*?\*?\s*([^\n]+)/i)
  if (!m) return "Analysis complete — see the detail panel."
  const verdict = m[1].replace(/\*/g, "").trim()
  const short = verdict.split(/[.,]/)[0].trim()
  return `Verdict: ${short}. See detail panel for full analysis.`
}

function getSuggestions(symbol: string | null, symbolOrder: string[]): string[] {
  if (!symbol) return []
  const chips: string[] = []
  const other = symbolOrder.find(s => s !== symbol)
  if (other) chips.push(`Compare ${symbol} with ${other}`)
  chips.push(`Show buy signals for ${symbol}`)
  chips.push(`Risk analysis for ${symbol}`)
  chips.push(`Price target for ${symbol}`)
  return chips.slice(0, 4)
}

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

export default function Home() {
  const { theme, toggle } = useTheme()
  const [messages, setMessages] = useState<Message[]>([])
  const [chatInput, setChatInput] = useState("")
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({})
  const [candles, setCandles] = useState<Record<string, Candle[]>>({})
  const [symbolOrder, setSymbolOrder] = useState<string[]>([])
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Column widths (px); SymbolTabs takes remaining flex-1 space
  const [chatW,   setChatW]   = useState(272)
  const [detailW, setDetailW] = useState(280)
  const [watchW,  setWatchW]  = useState(176)

  async function fetchCandles(symbol: string) {
    try {
      const res = await fetch(`${API_BASE}/api/price-history?symbol=${encodeURIComponent(symbol)}&period=3mo`)
      if (res.ok) {
        const data: Candle[] = await res.json()
        setCandles(prev => ({ ...prev, [symbol]: data }))
      }
    } catch {
      // non-critical
    }
  }

  async function runAnalysis(query: string, aiMessageId: string) {
    setIsLoading(true)
    try {
      const res = await fetch(`${API_BASE}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        const raw = err.detail ?? res.statusText
        const text = raw.includes("429") || raw.toLowerCase().includes("rate limit")
          ? "Rate limit reached (free tier). Wait 60s and try again."
          : raw
        setMessages(prev => prev.map(m => m.id === aiMessageId ? { ...m, text, loading: false } : m))
        return
      }
      const data = await res.json()
      const { symbol, recommendation, price, change_pct, volume, technicals, fundamentals, news, sentiment } = data

      setMessages(prev => prev.map(m =>
        m.id === aiMessageId
          ? { ...m, text: `Analysis complete for ${symbol}. ${extractSummary(recommendation)}`, loading: false }
          : m
      ))
      setAnalyses(prev => ({
        ...prev,
        [symbol]: { symbol, recommendation, price, change_pct, volume, technicals, fundamentals, news, sentiment },
      }))
      setSymbolOrder(prev => [symbol, ...prev.filter(s => s !== symbol)])
      setSelectedSymbol(symbol)
      fetchCandles(symbol)
    } catch (e: unknown) {
      const text = e instanceof Error ? e.message : "Network error — is the sa-ai server running?"
      setMessages(prev => prev.map(m => m.id === aiMessageId ? { ...m, text, loading: false } : m))
    } finally {
      setIsLoading(false)
    }
  }

  function handleChatSend(query?: string) {
    const q = (query ?? chatInput).trim()
    if (!q || isLoading) return
    const aiId = `ai-${Date.now()}`
    setMessages(prev => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: q },
      { id: aiId, role: "ai", text: "Analyzing...", loading: true },
    ])
    setChatInput("")
    runAnalysis(q, aiId)
  }

  const suggestions = getSuggestions(selectedSymbol, symbolOrder)

  return (
    <div className="h-screen flex flex-col bg-gray-100 dark:bg-gray-900">
      {/* Header */}
      <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center px-6">
        <div className="flex-1" />
        <h1 className="text-base font-semibold text-gray-800 dark:text-gray-100 tracking-tight">
          Stock Analyzer
        </h1>
        <div className="flex-1 flex justify-end">
          <button
            onClick={toggle}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      {/* Four-column resizable main */}
      <main className="flex-1 min-h-0 flex p-3 gap-0">
        {/* Col 1: Chat */}
        <div style={{ width: chatW }} className="shrink-0 h-full">
          <ChatPanel
            messages={messages}
            input={chatInput}
            loading={isLoading}
            symbol={selectedSymbol}
            suggestions={suggestions}
            onInputChange={setChatInput}
            onSend={handleChatSend}
          />
        </div>

        <Splitter onDrag={d => setChatW(w => clamp(w + d))} />

        {/* Col 2: Symbol info + AI insights */}
        <div style={{ width: detailW }} className="shrink-0 h-full">
          <SymbolDetail
            symbol={selectedSymbol}
            analysis={selectedSymbol ? (analyses[selectedSymbol] ?? null) : null}
          />
        </div>

        <Splitter onDrag={d => setDetailW(w => clamp(w + d))} />

        {/* Col 3: Technical / Fundamental / News tabs (flex-1) */}
        <div className="flex-1 min-w-0 h-full">
          <SymbolTabs
            symbol={selectedSymbol}
            analysis={selectedSymbol ? (analyses[selectedSymbol] ?? null) : null}
            candles={selectedSymbol ? (candles[selectedSymbol] ?? []) : []}
          />
        </div>

        <Splitter onDrag={d => setWatchW(w => clamp(w - d))} />

        {/* Col 4: Watchlist */}
        <div style={{ width: watchW }} className="shrink-0 h-full">
          <SymbolList
            symbols={symbolOrder}
            selected={selectedSymbol}
            onSelect={setSelectedSymbol}
            analyses={analyses}
          />
        </div>
      </main>

      <BottomToolbar />
    </div>
  )
}
