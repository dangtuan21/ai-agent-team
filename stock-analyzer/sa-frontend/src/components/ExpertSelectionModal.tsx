import { useState } from "react"

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
  online: boolean
  avatar?: string
}

interface Props {
  isOpen: boolean
  onClose: () => void
  onSelectExpert: (expert: Expert) => void
}

const MOCK_EXPERTS: Expert[] = [
  {
    id: "1",
    name: "John Smith",
    rating: 4.8,
    specialization: "Technical Analysis",
    online: true,
  },
  {
    id: "2",
    name: "Sarah Jones",
    rating: 4.5,
    specialization: "Fundamental Analysis",
    online: true,
  },
  {
    id: "3",
    name: "Mike Brown",
    rating: 4.2,
    specialization: "Options Trading",
    online: true,
  },
  {
    id: "4",
    name: "Emily Chen",
    rating: 4.9,
    specialization: "Risk Management",
    online: false,
  },
]

export default function ExpertSelectionModal({ isOpen, onClose, onSelectExpert }: Props) {
  const [selectedExpert, setSelectedExpert] = useState<Expert | null>(null)

  if (!isOpen) return null

  const onlineExperts = MOCK_EXPERTS.filter(e => e.online)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl max-w-md w-full max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Select an Expert</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Choose an expert to help with your analysis</p>
        </div>

        {/* Expert List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {onlineExperts.map((expert) => (
            <button
              key={expert.id}
              onClick={() => setSelectedExpert(expert)}
              className={`w-full p-3 rounded-lg border transition-all ${
                selectedExpert?.id === expert.id
                  ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              <div className="flex items-center gap-3">
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-medium">
                  {expert.name.split(' ').map(n => n[0]).join('')}
                </div>

                {/* Info */}
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-gray-100">{expert.name}</span>
                    {expert.online && (
                      <span className="w-2 h-2 rounded-full bg-green-500" title="Online" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500 dark:text-gray-400">{expert.specialization}</span>
                    <span className="text-xs text-yellow-600 dark:text-yellow-400">⭐ {expert.rating}</span>
                  </div>
                </div>

                {/* Selection indicator */}
                {selectedExpert?.id === expert.id && (
                  <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                    <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                )}
              </div>
            </button>
          ))}

          {onlineExperts.length === 0 && (
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 py-8">
              No experts currently online
            </p>
          )}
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
            onClick={() => selectedExpert && onSelectExpert(selectedExpert)}
            disabled={!selectedExpert}
            className="flex-1 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 text-white transition-colors"
          >
            Continue
          </button>
        </div>
      </div>
    </div>
  )
}
