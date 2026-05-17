import type { ReactNode } from "react"
import { WorkStatus } from "../types"

interface Props {
  workStatus: WorkStatus | null
  onWorkStatusChange: (status: WorkStatus) => void
  displayName: string
  onLogoClick?: () => void
  rightContent?: ReactNode
}

export default function ExpertHeader({ workStatus, onWorkStatusChange, displayName, onLogoClick, rightContent }: Props) {
  return (
    <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
      {onLogoClick ? (
        <button onClick={onLogoClick} className="flex items-center gap-2.5 cursor-pointer">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
          </div>
          <h1
            className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Stock Analyzer
          </h1>
        </button>
      ) : (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
          </div>
          <h1
            className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Stock Analyzer
          </h1>
        </div>
      )}

      <div className="flex items-center gap-3">
        {workStatus && (
        <div className="flex items-center gap-1">
          {[WorkStatus.Active, WorkStatus.Busy, WorkStatus.Away].map((status) => {
            const activeColor =
              status === WorkStatus.Active ? "bg-green-600" :
              status === WorkStatus.Busy ? "bg-orange-600" : "bg-gray-500"
            const hoverColor =
              status === WorkStatus.Active ? "hover:bg-green-100 dark:hover:bg-green-900/30" :
              status === WorkStatus.Busy ? "hover:bg-orange-100 dark:hover:bg-orange-900/30" :
              "hover:bg-gray-200 dark:hover:bg-gray-700"
            return (
              <button
                key={status}
                onClick={() => onWorkStatusChange(status)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  workStatus === status
                    ? `${activeColor} text-white`
                    : `bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 ${hoverColor}`
                }`}
              >
                {status}
              </button>
            )
          })}
        </div>
        )}
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Hi {displayName}
        </span>
        {rightContent}
      </div>
    </header>
  )
}
