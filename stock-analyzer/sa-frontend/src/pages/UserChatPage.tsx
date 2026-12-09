import { useState, useEffect, useRef } from "react"
import { useTheme } from "../hooks/useTheme"
import { useChatHistory } from "../hooks/useChatHistory"
import { useAuth } from "../contexts/AuthContext"
import { socketService } from "../services/socket.service"
import ChatPanel from "../components/ChatPanel"
import SymbolList from "../components/SymbolList"
import SymbolDetail from "../components/SymbolDetail"
import SymbolTabs from "../components/SymbolTabs"
import BottomToolbar from "../components/BottomToolbar"
import SessionCompletionModal from "../components/SessionCompletionModal"
import PaymentSetupModal from "../components/PaymentSetupModal"
import UserHeader from "../components/UserHeader"
import UserSidebar from "../components/UserSidebar"
import type { Message, Analysis, Candle } from "../types"
import { ChatterType } from "../types"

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
  const m = rec.match(/\*?\*?Recommendation:?\*?\*?\s*([^\n]+)/i)
  if (!m) return rec
  return m[1].replace(/\*/g, "").trim()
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

interface Props {
  initialQuery?: string
  onLogin?: () => void
  activePage: string
  onNavigate: (page: string) => void
}

export default function UserChatPage({ initialQuery, onLogin, activePage, onNavigate }: Props) {
  const { theme, toggle } = useTheme()
  const { isAuthenticated, logout, user, token } = useAuth()
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [sessionExpert, setSessionExpert] = useState<{ id: string; name: string; email: string } | null>(null)
  const [sessionPricingMode, setSessionPricingMode] = useState<any>(null)
  const [showSessionComplete, setShowSessionComplete] = useState(false)
  const [showPaymentSetup, setShowPaymentSetup] = useState(false)
  const [paymentClientSecret, setPaymentClientSecret] = useState<string>("")
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState<number>(0)
  const sessionConversationId = useRef<string | null>(null)
  const pendingReviewRef = useRef<{ rating: number; paymentDecision: 'yes' | 'no' } | null>(null)
  const myUserId = user?._id || ''
  const {
    currentSession,
    currentSessionId,
    createSession,
    updateSession,
    deleteSession,
    loadSession,
    clearAllSessions
  } = useChatHistory()

  const handleLogout = () => {
    logout()
    clearAllSessions()
    window.location.href = "/"
  }
  
  const [messages, setMessages] = useState<Message[]>([])
  const [chatInput, setChatInput] = useState("")
  const [analyses, setAnalyses] = useState<Record<string, Analysis>>({})
  const [candles, setCandles] = useState<Record<string, Candle[]>>({})
  const [symbolOrder, setSymbolOrder] = useState<string[]>([])
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [visible, setVisible] = useState(false)
  const initialQueryFired = useRef(false)

  // Column widths (px); SymbolTabs takes remaining flex-1 space.
  // detailW is computed so the center splitter (between col2 and col3) lands at screen center.
  const [chatW,   setChatW]   = useState(350)
  const [detailW, setDetailW] = useState(() =>
    Math.max(MIN_W, Math.floor(window.innerWidth / 2) - 350 - 12 - 16)
    // 350=chatW, 12=left padding (p-3), 16=2 splitters × 8px
  )
  const [watchW,  setWatchW]  = useState(176)

  useEffect(() => {
    const id = requestAnimationFrame(() => setVisible(true))
    return () => cancelAnimationFrame(id)
  }, [])

  // Socket: connect when authenticated, listen for expert chat events
  useEffect(() => {
    if (!isAuthenticated || !token) return

    socketService.connect(token)

    const onConversationStarted = (data: any) => {
      setActiveConversationId(data.conversationId)
      sessionConversationId.current = data.conversationId
      if (data.expert) {
        setSessionExpert({
          id: data.expert.id,
          name: data.expert.nickname || data.expert.email,
          email: data.expert.email,
        })
      }
      setMessages(prev => [...prev, {
        id: `system-${Date.now()}`,
        chatterType: ChatterType.Expert,
        text: 'Expert has joined. You can now chat.',
      }])
    }

    const onMessageReceive = (data: any) => {
      setMessages(prev => [...prev, {
        id: `msg-${data.timestamp || Date.now()}`,
        chatterType: data.senderId === myUserId ? ChatterType.User : ChatterType.Expert,
        text: data.text,
      }])
    }

    const onConversationEnded = (data: any) => {
      setActiveConversationId(null)
      setSessionPricingMode(data.pricingMode || null)
      setShowSessionComplete(true)
      setMessages(prev => [...prev, {
        id: `system-${Date.now()}`,
        chatterType: ChatterType.Expert,
        text: 'Expert has ended the conversation. You are now chatting with AI.',
      }])
    }

    socketService.on('conversation:started', onConversationStarted)
    socketService.on('message:receive', onMessageReceive)
    socketService.on('conversation:ended', onConversationEnded)

    // Payment-related events
    const onPaymentSetupRequired = (data: any) => {
      setPendingPaymentAmount(data.amount || 0)
      setPaymentClientSecret("")
      setShowPaymentSetup(true)
    }
    const onPaymentRequired = (data: any) => {
      setPendingPaymentAmount(data.amount || 0)
      setPaymentClientSecret(data.clientSecret || "")
      setShowPaymentSetup(true)
    }

    const onPaymentError = (data: any) => {
      setMessages(prev => [...prev, {
        id: `system-${Date.now()}`,
        chatterType: ChatterType.Expert,
        text: data?.message || 'Payment could not be started. Please try again later.',
      }])
    }

    socketService.on('payment:setup_required', onPaymentSetupRequired)
    socketService.on('payment:required', onPaymentRequired)
    socketService.on('payment:error', onPaymentError)

    return () => {
      socketService.off('conversation:started', onConversationStarted)
      socketService.off('message:receive', onMessageReceive)
      socketService.off('conversation:ended', onConversationEnded)
      socketService.off('payment:setup_required', onPaymentSetupRequired)
      socketService.off('payment:required', onPaymentRequired)
      socketService.off('payment:error', onPaymentError)
    }
  }, [isAuthenticated, token])

  // Load current session messages on mount (only if no initialQuery)
  useEffect(() => {
    if (!initialQuery) {
      if (currentSession) {
        setMessages(currentSession.messages)
      } else {
        setMessages([])
      }
    }
  }, [currentSession, initialQuery])

  useEffect(() => {
    if (initialQuery && !initialQueryFired.current && visible) {
      initialQueryFired.current = true
      handleChatSend(initialQuery)
    }
  }, [initialQuery, visible])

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

  async function runAnalysis(query: string, aiMessageId: string, sessionId: string) {
    setIsLoading(true)
    try {
      const res = await fetch(`${API_BASE}/api/ai/analyze`, {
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
        setMessages(prev => {
          const updated = prev.map(m => m.id === aiMessageId ? { ...m, text, loading: false } : m)
          updateSession(sessionId, updated)
          return updated
        })
        return
      }
      const data = await res.json()
      const { symbol, recommendation, price, change_pct, volume, technicals, fundamentals, news, sentiment } = data

      setMessages(prev => {
        const updated = prev.map(m =>
          m.id === aiMessageId
            ? { ...m, text: `${symbol} - Recommendation: ${extractSummary(recommendation)}`, loading: false }
            : m
        )
        updateSession(sessionId, updated)
        return updated
      })
      setAnalyses(prev => ({
        ...prev,
        [symbol]: { symbol, recommendation, price, change_pct, volume, technicals, fundamentals, news, sentiment },
      }))
      setSymbolOrder(prev => [symbol, ...prev.filter(s => s !== symbol)])
      setSelectedSymbol(symbol)
      fetchCandles(symbol)
    } catch (e: unknown) {
      const text = e instanceof Error ? e.message : "Network error — is the sa-ai server running?"
      setMessages(prev => {
        const updated = prev.map(m => m.id === aiMessageId ? { ...m, text, loading: false } : m)
        updateSession(sessionId, updated)
        return updated
      })
    } finally {
      setIsLoading(false)
    }
  }

  function handleChatSend(query?: string) {
    const q = (query ?? chatInput).trim()
    if (!q || isLoading) return

    // Expert chat mode: route via socket (rely on server echo for display)
    if (activeConversationId) {
      setChatInput("")
      socketService.sendMessage(activeConversationId, q)
      return
    }

    // AI analysis mode
    const sessionId = currentSessionId ?? createSession().id

    const aiId = `ai-${Date.now()}`
    const newMessages: Message[] = [
      ...messages,
      { id: `u-${Date.now()}`, chatterType: ChatterType.User, text: q },
      { id: aiId, chatterType: ChatterType.AI, text: "Analyzing...", loading: true },
    ]
    setMessages(newMessages)
    setChatInput("")

    updateSession(sessionId, newMessages)

    runAnalysis(q, aiId, sessionId)
  }

  const suggestions = getSuggestions(selectedSymbol, symbolOrder)

  return (
    <div className={`flex h-screen bg-gray-100 dark:bg-gray-900 transition-all duration-500 ease-out ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
      {isAuthenticated ? (
        <UserSidebar
          activePage={activePage}
          onNavigate={onNavigate}
          onLogout={handleLogout}
        />
      ) : null}
      <div className="flex-1 flex flex-col min-w-0">
        {isAuthenticated ? (
          <UserHeader
            displayName={user?.nickname || user?.email || ""}
            rightContent={
              <button
                onClick={toggle}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              </button>
            }
          />
        ) : (
          <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
                <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
              </div>
              <h1
                className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Stock Analyzer
              </h1>
            </div>
            <div className="flex items-center gap-2">
              {onLogin && (
                <button onClick={onLogin} className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors">
                  Sign In
                </button>
              )}
              <button
                onClick={toggle}
                title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                {theme === "dark" ? <SunIcon /> : <MoonIcon />}
              </button>
            </div>
          </header>
        )}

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
            isAuthenticated={isAuthenticated}
            onLogin={onLogin}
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

      <SessionCompletionModal
        isOpen={showSessionComplete}
        onClose={() => setShowSessionComplete(false)}
        expert={sessionExpert ? { id: sessionExpert.id, name: sessionExpert.name, email: sessionExpert.email } : null}
        pricingMode={sessionPricingMode}
        onSubmit={(rating, paymentDecision) => {
          const convId = sessionConversationId.current
          // Save review for retry if payment setup needed
          pendingReviewRef.current = { rating, paymentDecision }

          const socket = socketService.getSocket()
          if (convId && socket) {
            socket.emit('conversation:review', { conversationId: convId, rating, paymentDecision })
          }
          setShowSessionComplete(false)
        }}
      />

      <PaymentSetupModal
        isOpen={showPaymentSetup}
        onClose={() => setShowPaymentSetup(false)}
        onSuccess={() => {
          setShowPaymentSetup(false)
          // If payment was made, notify backend to verify
          if (paymentClientSecret) {
            const socket = socketService.getSocket()
            if (socket) {
              socket.emit('payment:confirmed', {
                conversationId: sessionConversationId.current
              })
            }
          }
        }}
        clientSecret={paymentClientSecret || undefined}
        amount={pendingPaymentAmount}
      />
      </div>
    </div>
  )
}
