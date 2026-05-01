import { useEffect, useRef, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import type { Message } from "../types"
import ExpertSelectionModal from "./ExpertSelectionModal"
import SessionDurationModal from "./SessionDurationModal"
import PaymentAuthorizationModal from "./PaymentAuthorizationModal"
import SessionTimer from "./SessionTimer"
import SessionCompletionModal from "./SessionCompletionModal"

function AIAvatar() {
  return (
    <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center shrink-0">
      <svg className="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20 9V7c0-1.1-.9-2-2-2h-3c0-1.66-1.34-3-3-3S9 3.34 9 5H6c-1.1 0-2 .9-2 2v2c-1.66 0-3 1.34-3 3s1.34 3 3 3v4c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2v-4c1.66 0 3-1.34 3-3s-1.34-3-3-3zM9 14.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm5.5 3.5h-5v-1h5v1zm-.5-3.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
      </svg>
    </div>
  )
}

function UserAvatar() {
  return (
    <div className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
      <svg className="w-4 h-4 text-gray-500 dark:text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
      </svg>
    </div>
  )
}

function LoadingDots() {
  return (
    <span className="inline-flex gap-1 items-center">
      {[0, 1, 2].map(i => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  )
}

interface Props {
  messages: Message[]
  input: string
  loading: boolean
  symbol: string | null
  suggestions: string[]
  onInputChange: (val: string) => void
  onSend: (query?: string) => void
  isAuthenticated?: boolean
  onLogin?: () => void
}

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
}

export default function ChatPanel({ messages, input, loading, symbol, suggestions, onInputChange, onSend, isAuthenticated, onLogin }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)
  const [showLoginDialog, setShowLoginDialog] = useState(false)

  // Expert tagging state
  const [showExpertModal, setShowExpertModal] = useState(false)
  const [showDurationModal, setShowDurationModal] = useState(false)
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [showCompletionModal, setShowCompletionModal] = useState(false)
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null)
  const [sessionDuration, setSessionDuration] = useState(0)
  const [sessionPrice, setSessionPrice] = useState(0)
  const [sessionActive, setSessionActive] = useState(false)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" })
  }, [messages])
  const handleSelectExpert = (expert: Expert) => {
    setSelectedExpert(expert)
    setShowExpertModal(false)
    setShowDurationModal(true)
  }

  const handleSelectDuration = (minutes: number, price: number) => {
    setSessionDuration(minutes)
    setSessionPrice(price)
    setShowDurationModal(false)
    setShowPaymentModal(true)
  }

  const handleAuthorizePayment = () => {
    setShowPaymentModal(false)
    setSessionActive(true)
  }

  const handleEndSession = () => {
    setSessionActive(false)
    setShowCompletionModal(true)
  }

  const handleExtendSession = (minutes: number) => {
    setSessionDuration(prev => prev + minutes)
    // Add price calculation logic here
  }

  const handleSubmitCompletion = (rating: number, decision: 'pay' | 'no-pay') => {
    setShowCompletionModal(false)
    setSelectedExpert(null)
    setSessionDuration(0)
    setSessionPrice(0)
    // Handle payment/refund logic here
  }

  return (
    <div className="w-full h-full bg-white dark:bg-gray-950 rounded-xl shadow-sm border border-gray-200 dark:border-gray-800 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 shrink-0 border-b border-gray-100 dark:border-gray-800">
        <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Chat box</div>
        <div className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
          {symbol
            ? `Ask questions about ${symbol} or compare stocks`
            : "Ask a question to get started"}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-xs text-gray-400 dark:text-gray-600 text-center pt-4">
            Type a question or tap a suggestion below
          </p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="flex items-start gap-2">
            {m.role === "user" ? <UserAvatar /> : <AIAvatar />}
            <div className="flex-1 min-w-0 pt-0.5">
              {m.loading ? (
                <span className="text-sm text-gray-800 dark:text-gray-200"><LoadingDots /></span>
              ) : m.role === "ai" ? (
                <div className="prose prose-sm dark:prose-invert max-w-none text-gray-800 dark:text-gray-200 prose-strong:text-gray-900 dark:prose-strong:text-gray-100 prose-ul:pl-4 prose-ol:pl-4">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.text}</ReactMarkdown>
                </div>
              ) : (
                <span className="text-sm text-gray-800 dark:text-gray-200">{m.text}</span>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Suggestion chips — only shown when no messages yet */}
      {suggestions.length > 0 && messages.length === 0 && (
        <div className="px-3 pb-2 flex flex-col gap-1.5">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => onSend(s)}
              disabled={loading}
              className="w-full text-left text-xs px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900 hover:text-gray-900 dark:hover:text-gray-200 disabled:opacity-40 transition-colors truncate"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="shrink-0 border-t border-gray-100 dark:border-gray-800 px-3 py-2 flex gap-2">
        <input
          type="text"
          placeholder="Ask about stock analysis..."
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && onSend()}
          disabled={loading || sessionActive}
          className="flex-1 text-sm bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 disabled:opacity-50 transition-colors"
        />
        <button
          onClick={() => onSend()}
          disabled={!input.trim() || loading || sessionActive}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white rounded-lg transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </button>
        {!sessionActive && (
          <button
            onClick={() => {
              console.log('Talk to an Expert button clicked')
              if (isAuthenticated) {
                setShowExpertModal(true)
              } else {
                setShowLoginDialog(true)
              }
            }}
            disabled={loading}
            className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white rounded-lg transition-colors"
            title="Talk to an Expert"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
          </button>
        )}
      </div>

      {/* Session Timer */}
      {sessionActive && selectedExpert && (
        <div className="shrink-0 px-3 py-2 border-t border-gray-100 dark:border-gray-800">
          <SessionTimer
            expert={selectedExpert}
            duration={sessionDuration}
            onExtend={handleExtendSession}
            onEndSession={handleEndSession}
          />
        </div>
      )}

      {/* Modals */}
      <ExpertSelectionModal
        isOpen={showExpertModal}
        onClose={() => setShowExpertModal(false)}
        onSelectExpert={handleSelectExpert}
      />
      <SessionDurationModal
        isOpen={showDurationModal}
        onClose={() => setShowDurationModal(false)}
        expert={selectedExpert}
        onSelectDuration={handleSelectDuration}
      />
      <PaymentAuthorizationModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        expert={selectedExpert}
        duration={sessionDuration}
        price={sessionPrice}
        onAuthorize={handleAuthorizePayment}
      />
      <SessionCompletionModal
        isOpen={showCompletionModal}
        onClose={() => setShowCompletionModal(false)}
        expert={selectedExpert}
        duration={sessionDuration}
        price={sessionPrice}
        onSubmit={(rating, paymentDecision) => {
          console.log('Session completion:', rating, paymentDecision)
          setShowCompletionModal(false)
        }}
      />

      {/* Login Dialog */}
      {showLoginDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
              Sign In Required
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              Please Sign in to talk to an Expert. It's free ;-)
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setShowLoginDialog(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowLoginDialog(false)
                  onLogin?.()
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
              >
                Sign In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
