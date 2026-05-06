import { useState, useEffect, useRef } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

declare global {
  interface Window { Stripe: any }
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  clientSecret?: string  // If provided, this is a payment (pi_xxx); otherwise setup (seti_xxx)
  amount?: number
}

export default function PaymentSetupModal({ isOpen, onClose, onSuccess, clientSecret: propSecret, amount }: Props) {
  const { token } = useAuth()
  const [loading, setLoading] = useState(false)
  const [stripe, setStripe] = useState<any>(null)
  const [elements, setElements] = useState<any>(null)
  const [clientSecret, setClientSecret] = useState<string>("")
  const [error, setError] = useState<string>("")
  const paymentElRef = useRef<HTMLDivElement>(null)

  const isPayment = !!propSecret  // true = payment (pi_), false = setup (seti_)

  // Load Stripe.js
  useEffect(() => {
    if (!isOpen) return
    if (!window.Stripe) {
      const script = document.createElement('script')
      script.src = 'https://js.stripe.com/v3/'
      script.async = true
      script.onload = () => setStripe(window.Stripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...'))
      document.head.appendChild(script)
    } else {
      setStripe(window.Stripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_...'))
    }
    return () => { setStripe(null); setElements(null); setClientSecret(""); setError(""); setLoading(false) }
  }, [isOpen])

  // Get client secret: from prop (payment) or from API (setup)
  useEffect(() => {
    if (!isOpen || !stripe) return

    if (propSecret) {
      setClientSecret(propSecret)
      return
    }

    const fetchSetup = async () => {
      try {
        setLoading(true)
        setError("")
        const res = await fetch(`${API_BASE_URL}/api/payment/setup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
          body: JSON.stringify({})
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Setup failed')
        if (data.clientSecret) {
          setClientSecret(data.clientSecret)
        }
      } catch (err: any) {
        setError(err.message)
        setLoading(false)
      }
    }
    fetchSetup()
  }, [isOpen, stripe, propSecret])

  // Mount Stripe Elements when clientSecret is ready
  useEffect(() => {
    if (!clientSecret || !stripe || !paymentElRef.current) return

    try {
      const stripeElements = stripe.elements({
        clientSecret,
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
      paymentElement.mount(paymentElRef.current)
      setElements(stripeElements)
      setLoading(false)
    } catch (err: any) {
      setError(err.message)
      setLoading(false)
    }
    return () => { setElements(null) }
  }, [clientSecret, stripe])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return

    setLoading(true)
    setError("")

    try {
      if (isPayment) {
        // Confirm the payment directly
        const { error: payError } = await stripe.confirmPayment({
          elements,
          confirmParams: { return_url: `${window.location.origin}/payment-success` },
          redirect: 'if_required'
        })
        if (payError) throw new Error(payError.message)
      } else {
        // Confirm the setup (save card)
        const { error: setupError } = await stripe.confirmSetup({
          elements,
          confirmParams: { return_url: `${window.location.origin}/payment-success` },
          redirect: 'if_required'
        })
        if (setupError) throw new Error(setupError.message)
      }

      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Payment failed')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full flex flex-col">
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              {isPayment ? `Pay $${amount || '?'}` : 'Add Payment Method'}
            </h2>
            <button type="button" onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isPayment ? 'Enter card details to complete payment' : 'Add a card for future paid sessions'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 p-4">
          <div ref={paymentElRef} className="mb-4" />

          {loading && !elements && (
            <div className="flex items-center justify-center py-4">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600" />
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={loading}
              className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={!stripe || !elements || loading}
              className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors flex items-center justify-center gap-2">
              {loading ? (
                <><div className="w-4 h-4 animate-spin rounded-full border-b-2 border-white" /><span>Processing...</span></>
              ) : (
                <span>{isPayment ? 'Pay Now' : 'Save Card'}</span>
              )}
            </button>
          </div>
        </form>

        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700">
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
            Secured by <span className="font-medium">Stripe</span>
          </p>
        </div>
      </div>
    </div>
  )
}