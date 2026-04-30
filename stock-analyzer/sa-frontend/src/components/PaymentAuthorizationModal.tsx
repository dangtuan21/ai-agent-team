import { useState } from "react"

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  expert: Expert | null
  duration: number
  price: number
  onAuthorize: () => void
}

export default function PaymentAuthorizationModal({ isOpen, onClose, expert, duration, price, onAuthorize }: Props) {
  const [isAuthorizing, setIsAuthorizing] = useState(false)

  if (!isOpen || !expert) return null

  const handleAuthorize = () => {
    setIsAuthorizing(true)
    // Simulate authorization delay
    setTimeout(() => {
      setIsAuthorizing(false)
      onAuthorize()
    }, 1000)
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full flex flex-col">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Confirm Session</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Review and authorize your session</p>
        </div>

        {/* Session Details */}
        <div className="px-4 py-4 space-y-4">
          {/* Expert Info */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium text-lg">
              {expert.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900 dark:text-gray-100">{expert.name}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{expert.specialization} • ⭐ {expert.rating}</div>
            </div>
          </div>

          {/* Session Info */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Duration</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">{duration} minutes</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Rate</span>
              <span className="font-medium text-gray-900 dark:text-gray-100">${price}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div className="p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">Payment Method</div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-5 bg-blue-600 rounded flex items-center justify-center">
                <span className="text-white text-xs font-bold">V</span>
              </div>
              <span className="text-sm font-medium text-gray-900 dark:text-gray-100">Visa •••• 4242</span>
            </div>
          </div>

          {/* Escrow Notice */}
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="flex items-start gap-2">
              <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="text-sm text-blue-900 dark:text-blue-100">
                <span className="font-medium">${price} will be held in escrow</span> and charged only if you're satisfied with the session.
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex gap-2">
          <button
            onClick={onClose}
            disabled={isAuthorizing}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleAuthorize}
            disabled={isAuthorizing}
            className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors flex items-center justify-center gap-2"
          >
            {isAuthorizing ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Authorizing...</span>
              </>
            ) : (
              <>
                <span>Authorize & Start</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
