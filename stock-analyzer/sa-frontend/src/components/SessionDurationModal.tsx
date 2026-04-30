import { useState } from "react"

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
}

interface DurationOption {
  minutes: number
  price: number
  recommended?: boolean
}

interface Props {
  isOpen: boolean
  onClose: () => void
  expert: Expert | null
  onSelectDuration: (minutes: number, price: number) => void
}

const DURATION_OPTIONS: DurationOption[] = [
  { minutes: 10, price: 20 },
  { minutes: 15, price: 30, recommended: true },
  { minutes: 30, price: 50 },
]

export default function SessionDurationModal({ isOpen, onClose, expert, onSelectDuration }: Props) {
  const [selectedDuration, setSelectedDuration] = useState<DurationOption | null>(null)

  if (!isOpen || !expert) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full flex flex-col">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Select Session Duration</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose how long you need expert help</p>
        </div>

        {/* Expert Info */}
        <div className="px-4 py-3 bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium">
              {expert.name.split(' ').map(n => n[0]).join('')}
            </div>
            <div>
              <div className="font-medium text-gray-900 dark:text-gray-100">{expert.name}</div>
              <div className="text-xs text-gray-500 dark:text-gray-400">{expert.specialization} • ⭐ {expert.rating}</div>
            </div>
          </div>
        </div>

        {/* Duration Options */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {DURATION_OPTIONS.map((option) => (
            <button
              key={option.minutes}
              onClick={() => setSelectedDuration(option)}
              className={`w-full p-4 rounded-lg border-2 transition-all ${
                selectedDuration?.minutes === option.minutes
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                    {option.minutes}
                  </div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    mins
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                    ${option.price}
                  </div>
                  {option.recommended && (
                    <div className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                      Recommended
                    </div>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => selectedDuration && onSelectDuration(selectedDuration.minutes, selectedDuration.price)}
            disabled={!selectedDuration}
            className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors"
          >
            Request Session
          </button>
        </div>
      </div>
    </div>
  )
}
