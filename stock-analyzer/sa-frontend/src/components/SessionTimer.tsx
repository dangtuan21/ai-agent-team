import { useState, useEffect } from "react"

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
}

interface Props {
  expert: Expert | null
  duration: number
  onExtend: (minutes: number) => void
  onEndSession: () => void
}

export default function SessionTimer({ expert, duration, onExtend, onEndSession }: Props) {
  const [timeRemaining, setTimeRemaining] = useState(duration * 60)
  const [showExtension, setShowExtension] = useState(false)

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const progress = ((duration * 60 - timeRemaining) / (duration * 60)) * 100

  if (!expert) return null

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
      {/* Expert Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-medium">
          {expert.name.split(' ').map(n => n[0]).join('')}
        </div>
        <div className="flex-1">
          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">{expert.name}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">⚡ Online</div>
        </div>
      </div>

      {/* Timer Display */}
      <div className="mb-2">
        <div className="flex items-center justify-between mb-1">
          <span className="text-xs text-gray-500 dark:text-gray-400">Time remaining</span>
          <span className="text-lg font-mono font-bold text-gray-900 dark:text-gray-100">
            {formatTime(timeRemaining)}
          </span>
        </div>
        <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-600 transition-all duration-1000"
            style={{ width: `${100 - progress}%` }}
          />
        </div>
      </div>

      {/* Warning when time is low */}
      {timeRemaining < 120 && (
        <div className="mb-2 p-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="text-xs text-yellow-800 dark:text-yellow-200">
              Session ending soon
            </span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      {!showExtension ? (
        <div className="flex gap-2">
          <button
            onClick={() => setShowExtension(true)}
            className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
          >
            Extend
          </button>
          <button
            onClick={onEndSession}
            className="flex-1 text-xs px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors"
          >
            End Session
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Extend session:</div>
          <div className="flex gap-2">
            <button
              onClick={() => onExtend(5)}
              className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              +5 mins (+$10)
            </button>
            <button
              onClick={() => onExtend(10)}
              className="flex-1 text-xs px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              +10 mins (+$20)
            </button>
          </div>
          <button
            onClick={() => setShowExtension(false)}
            className="w-full text-xs px-3 py-1.5 rounded-lg text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  )
}
