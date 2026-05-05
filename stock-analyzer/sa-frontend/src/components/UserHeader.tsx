import type { ReactNode } from "react"

interface Props {
  displayName: string
  rightContent?: ReactNode
}

export default function UserHeader({ displayName, rightContent }: Props) {
  return (
    <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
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
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
          Hi {displayName}
        </span>
        {rightContent}
      </div>
    </header>
  )
}
