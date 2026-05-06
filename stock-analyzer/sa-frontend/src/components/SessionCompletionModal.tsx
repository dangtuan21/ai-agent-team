import { useState } from "react"

interface Expert {
  id: string
  name: string
  email: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  expert: Expert | null
  pricingMode: Record<string, any> | null
  onSubmit: (rating: number, paymentDecision: 'yes' | 'no') => void
}

const hasHourlyRate = (pricingMode: Record<string, any> | null): boolean => {
  return !!(pricingMode?.hourlyRateMode)
}

export default function SessionCompletionModal({ isOpen, onClose, expert, pricingMode, onSubmit }: Props) {
  const [rating, setRating] = useState(0)
  const [paymentDecision, setPaymentDecision] = useState<'yes' | 'no' | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen || !expert) return null

  const hourly = hasHourlyRate(pricingMode)

  const handleSubmit = () => {
    console.log('SessionCompletionModal handleSubmit called')
    console.log('Rating:', rating)
    console.log('Hourly:', hourly)
    console.log('Payment decision:', paymentDecision)

    if (rating > 0 && (hourly ? paymentDecision : true)) {
      console.log('Validation passed, submitting...')
      setIsSubmitting(true)
      setTimeout(() => {
        console.log('Timeout complete, calling onSubmit')
        setIsSubmitting(false)
        onSubmit(rating, paymentDecision || 'no')
      }, 1000)
    } else {
      console.log('Validation failed: rating=', rating, 'hourly=', hourly, 'paymentDecision=', paymentDecision)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full flex flex-col">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Session Complete</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Rate your experience</p>
        </div>

        {/* Session Summary */}
        <div className="px-4 py-4 space-y-4">
          {/* Expert Info */}
          <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium text-lg">
              {expert.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900 dark:text-gray-100">{expert.name}</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">{expert.email}</div>
            </div>
          </div>

          {/* Rating */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Rate your experience
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setRating(star)}
                  className="text-3xl transition-transform hover:scale-110"
                >
                  {star <= rating ? '⭐' : '☆'}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Decision — only for hourly rate sessions */}
          {hourly && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Payment decision
            </label>
            <div className="mb-3 px-3 py-2 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
              <span className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                ${pricingMode?.hourlyRateMode}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400"> / hour</span>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => setPaymentDecision('yes')}
                className={`w-full p-3 rounded-lg border-2 transition-all ${
                  paymentDecision === 'yes'
                    ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-600 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-gray-900 dark:text-gray-100">Happy to pay</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Charge for this session</div>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setPaymentDecision('no')}
                className={`w-full p-3 rounded-lg border-2 transition-all ${
                  paymentDecision === 'no'
                    ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
                    <svg className="w-4 h-4 text-orange-600 dark:text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="font-medium text-gray-900 dark:text-gray-100">Not for now</div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">Refund for this session</div>
                  </div>
                </div>
              </button>
            </div>
          </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex gap-2">
          <button
            onClick={() => onClose()}
            className="flex-1 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            Report an issue
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!rating || (hourly && !paymentDecision) || isSubmitting}
            className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Submitting...</span>
              </>
            ) : (
              <span>Submit</span>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
