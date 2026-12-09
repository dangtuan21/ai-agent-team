import { useState, useEffect } from "react"
import { API_BASE_URL } from "../config"
import { useAuth } from "../contexts/AuthContext"
import { socketService } from "../services/socket.service"

interface ExpertStatus {
  _id: string
  email: string
  nickname: string | null
  workStatus: string
  updatedAt: string
  tags?: string[]
  // missing when the expert has not saved pricing settings yet
  pricingModes?: {
    freeMode?: { enabled: boolean }
    hourlyRateMode?: { enabled: boolean; value?: number }
  }
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSelectExpert: (expertEmail: string, pricingMode?: Record<string, any>) => void
}

export default function ExpertsSelectionModal({ isOpen, onClose, onSelectExpert }: Props) {
  const [experts, setExperts] = useState<ExpertStatus[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [expandedExpert, setExpandedExpert] = useState<string | null>(null)
  const [selectedExpert, setSelectedExpert] = useState<ExpertStatus | null>(null)
  const [selectedPricingMode, setSelectedPricingMode] = useState<Record<string, any> | null>(null)
  const { token } = useAuth()

  useEffect(() => {
    if (isOpen) {
      fetchActiveExperts()
      setSelectedExpert(null)
      setSelectedPricingMode(null)
      setExpandedExpert(null)
    }
  }, [isOpen])

  const getPriceDisplay = (expert: ExpertStatus): string => {
    const modes = expert.pricingModes
    const hasFree = modes?.freeMode?.enabled === true
    const hourlyMode = modes?.hourlyRateMode
    
    if (hasFree && hourlyMode?.enabled) {
      return `Free or $${hourlyMode.value}/hr`
    } else if (hasFree) {
      return "Free"
    } else if (hourlyMode?.enabled) {
      return `$${hourlyMode.value}/hr`
    }
    return "Not set"
  }

  const getPricingModeLabel = (modeKey: string, modeData: any): string => {
    if (modeKey === "freeMode") {
      return "Free"
    } else if (modeKey === "hourlyRateMode") {
      return `$${modeData.value}/hr`
    }
    return "Custom"
  }

  const handleExpertClick = (expert: ExpertStatus) => {
    setSelectedExpert(expert)
    // Toggle expansion: if clicking the same expert, collapse it; otherwise expand the new one
    if (expandedExpert === expert.email) {
      setExpandedExpert(null)
    } else {
      setExpandedExpert(expert.email)
    }
    // Default to free mode if available, otherwise hourly mode or null
    if (expert.pricingModes?.freeMode?.enabled) {
      setSelectedPricingMode({ freeMode: true })
    } else if (expert.pricingModes?.hourlyRateMode?.enabled) {
      setSelectedPricingMode({ hourlyRateMode: expert.pricingModes?.hourlyRateMode.value })
    } else {
      setSelectedPricingMode(null)
    }
  }

  const handlePricingModeSelect = (mode: Record<string, any>) => {
    setSelectedPricingMode(mode)
  }

  const handleConfirm = () => {
    if (!selectedExpert || !token) return
    socketService.requestExpertWhenReady(selectedExpert._id, selectedPricingMode || undefined)
    onSelectExpert(selectedExpert.email, selectedPricingMode || undefined)
    onClose()
  }

  const handleCancel = () => {
    onClose()
  }

  const fetchActiveExperts = async () => {
    setLoading(true)
    setError("")
    try {
      const response = await fetch(`${API_BASE_URL}/api/users?role=expert&workStatus=Active`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setExperts(data)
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
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {experts.map((expert) => (
              <div 
                key={expert.email} 
                className={`border rounded-lg overflow-hidden cursor-pointer transition-colors ${
                  selectedExpert?.email === expert.email
                    ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                    : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/10'
                }`}
                onClick={() => handleExpertClick(expert)}
              >
                <div className="w-full text-left px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${selectedExpert?.email === expert.email ? 'bg-purple-500' : 'bg-green-500'}`} />
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {expert.nickname || expert.email}
                      </div>
                      {expert.tags && expert.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {expert.tags.map(tag => (
                            <span
                              key={tag}
                              className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Last seen {new Date(expert.updatedAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-purple-600 dark:text-purple-400">
                      {getPriceDisplay(expert)}
                    </div>
                  </div>
                </div>
                {expandedExpert === expert.email && (
                  <div className="px-4 py-3 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                    {expert.pricingModes?.freeMode?.enabled || expert.pricingModes?.hourlyRateMode?.enabled ? (
                      <div className="flex gap-4">
                        {expert.pricingModes?.freeMode?.enabled && (
                          <label
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                          >
                            <input
                              type="radio"
                              name={`pricing-${expert.email}`}
                              value="freeMode"
                              checked={selectedPricingMode?.freeMode === true}
                              onChange={() => handlePricingModeSelect({ freeMode: true })}
                              className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {getPricingModeLabel("freeMode", expert.pricingModes?.freeMode)}
                            </span>
                          </label>
                        )}
                        {expert.pricingModes?.hourlyRateMode?.enabled && (
                          <label
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                          >
                            <input
                              type="radio"
                              name={`pricing-${expert.email}`}
                              value="hourlyRateMode"
                              checked={selectedPricingMode?.hourlyRateMode === expert.pricingModes?.hourlyRateMode?.value}
                              onChange={() => handlePricingModeSelect({ hourlyRateMode: expert.pricingModes?.hourlyRateMode?.value })}
                              className="w-4 h-4 text-purple-600 focus:ring-purple-500"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {getPricingModeLabel("hourlyRateMode", expert.pricingModes?.hourlyRateMode)}
                            </span>
                          </label>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500 dark:text-gray-400">Pricing not set</p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedExpert}
            className="flex-1 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  )
}
