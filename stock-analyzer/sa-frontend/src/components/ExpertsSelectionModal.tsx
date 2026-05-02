import { useState, useEffect } from "react"
import { API_BASE_URL } from "../config"
import { useAuth } from "../contexts/AuthContext"

interface ExpertStatus {
  userEmail: string
  nickname: string | null
  workStatus: string
  updatedAt: string
  pricingModes: Record<string, any>[]
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSelectExpert: (expertEmail: string) => void
}

export default function ExpertsSelectionModal({ isOpen, onClose, onSelectExpert }: Props) {
  const [experts, setExperts] = useState<ExpertStatus[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const { token } = useAuth()

  useEffect(() => {
    if (isOpen) {
      fetchActiveExperts()
    }
  }, [isOpen])

  const getPriceDisplay = (expert: ExpertStatus): string => {
    if (expert.pricingModes.length === 0) return "Contact for pricing"
    
    const hasFree = expert.pricingModes.some(m => "freeMode" in m && m.freeMode === true)
    const hourlyMode = expert.pricingModes.find(m => "hourlyRateMode" in m)
    
    if (hasFree && hourlyMode) {
      return `Free or $${hourlyMode.hourlyRateMode}/hr`
    } else if (hasFree) {
      return "Free"
    } else if (hourlyMode) {
      return `$${hourlyMode.hourlyRateMode}/hr`
    }
    return "Contact for pricing"
  }

  const fetchActiveExperts = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${API_BASE_URL}/api/expert/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        // Filter for Active status only
        const activeExperts = data.filter((e: ExpertStatus) => e.workStatus === "Active")
        setExperts(activeExperts)
      } else {
        setError("Failed to load active experts")
      }
    } catch (err) {
      setError("Network error")
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Select an Expert</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-600 dark:text-red-400">{error}</div>
        ) : experts.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No active experts available at the moment
          </div>
        ) : (
          <div className="space-y-2">
            {experts.map((expert) => (
              <button
                key={expert.userEmail}
                onClick={() => onSelectExpert(expert.userEmail)}
                className="w-full text-left px-4 py-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-purple-50 dark:hover:bg-purple-900/20 hover:border-purple-400 dark:hover:border-purple-600 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {expert.nickname || expert.userEmail}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Last seen {new Date(expert.updatedAt).toLocaleTimeString()}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                    {getPriceDisplay(expert)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
