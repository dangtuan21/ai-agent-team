import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

// Load Stripe.js
declare global {
  interface Window {
    Stripe: any;
  }
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  conversationId?: string
  amount?: number
}

export default function PaymentSetupModal({ isOpen, onClose, onSuccess, conversationId, amount }: Props) {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [stripe, setStripe] = useState<any>(null)
  const [elements, setElements] = useState<any>(null)
  const [clientSecret, setClientSecret] = useState<string>("")
  const [error, setError] = useState<string>("")

  // Load Stripe.js
  useEffect(() => {
    if (isOpen && !window.Stripe) {
      const script = document.createElement('script')
      script.src = 'https://js.stripe.com/v3/'
      script.async = true
      script.onload = () => {
        const stripe = window.Stripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...')
        setStripe(stripe)
      }
      document.head.appendChild(script)
    } else if (isOpen && window.Stripe) {
      const stripe = window.Stripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...')
      setStripe(stripe)
    }
  }, [isOpen])

  // Setup payment
  useEffect(() => {
    if (isOpen && stripe) {
      setupPayment()
    }
  }, [isOpen, stripe])

  const setupPayment = async () => {
    try {
      setLoading(true)
      setError("")

      let url = `${API_BASE_URL}/api/payment/setup`
      if (conversationId && amount) {
        url = `${API_BASE_URL}/api/payment/create`
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          ...(conversationId && amount ? { conversationId, amount, currency: 'usd' } : {})
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Payment setup failed')
      }

      if (data.clientSecret) {
        setClientSecret(data.clientSecret)

        // Initialize Stripe Elements
        const stripeElements = stripe.elements({
          clientSecret: data.clientSecret,
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: '#6366f1',
              colorBackground: '#ffffff',
              colorText: '#1f2937',
              colorDanger: '#ef4444',
              fontFamily: 'ui-sans-serif, system-ui, sans-serif',
              spacingUnit: '4px',
              borderRadius: '8px',
            }
          }
        })

        const paymentElement = stripeElements.create('payment')
        paymentElement.mount('#payment-element')
        setElements(stripeElements)
      }
    } catch (error: any) {
      setError(error.message || 'Failed to setup payment')
      console.error('Payment setup error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setLoading(true)
    setError("")

    try {
      const { error: submitError } = await stripe.confirmSetup({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment-success`,
        },
        redirect: 'if_required'
      })

      if (submitError) {
        throw new Error(submitError.message)
      }

      onSuccess()
      onClose()
    } catch (error: any) {
      setError(error.message || 'Payment failed')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full flex flex-col">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {conversationId ? 'Confirm Payment' : 'Setup Payment Method'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {conversationId
              ? `You'll be charged $${amount} for this session`
              : 'Add a payment method to continue with paid sessions'
            }
          </p>
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit} className="flex-1 p-4">
          {loading && !clientSecret ? (
            <div className="flex items-center justify-center py-8">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600" />
            </div>
          ) : (
            <>
              <div id="payment-element" className="mb-4" />

              {error && (
                <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  disabled={loading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!stripe || !elements || loading}
                  className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="w-4 h-4 animate-spin rounded-full border-b-2 border-white" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <span>{conversationId ? 'Pay Now' : 'Save Card'}</span>
                  )}
                </button>
              </div>
            </>
          )}
        </form>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Secured by <span className="font-medium">Stripe</span>
          </p>
        </div>
      </div>
    </div>
  )
}