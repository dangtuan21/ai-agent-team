import { useState, useEffect } from "react"

interface Expert {
  id: string
  name: string
  rating: number
  specialization: string
}

interface Props {
  expert: Expert | null
  onEndSession: () => void
}

export default function SessionTimer({ expert, onEndSession }: Props) {
  const [timeElapsed, setTimeElapsed] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeElapsed((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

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
          <span className="text-xs text-gray-500 dark:text-gray-400">Session time</span>
          <span className="text-lg font-mono font-bold text-gray-900 dark:text-gray-100">
            {formatTime(timeElapsed)}
          </span>
        </div>
      </div>

      {/* Action Button */}
      <button
        onClick={onEndSession}
        className="w-full text-xs px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white transition-colors"
      >
        End Session
      </button>
    </div>
  )
}
