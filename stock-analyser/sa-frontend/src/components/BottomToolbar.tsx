function TagIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
    </svg>
  )
}

export default function BottomToolbar() {
  return (
    <div className="shrink-0 bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800 px-4 py-2.5 flex items-center justify-between gap-3 shadow-sm">
      <button
        disabled
        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600/40 text-white/60 text-sm font-medium cursor-not-allowed"
        title="Coming soon"
      >
        <TagIcon />
        Tag Human Specialist
      </button>
      <button
        disabled
        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border border-gray-200 dark:border-gray-700 text-gray-400 dark:text-gray-600 text-sm cursor-not-allowed"
        title="Coming soon"
      >
        <CheckIcon />
        Request Review
      </button>
      <button
        disabled
        className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-green-600/40 text-white/60 text-sm font-medium cursor-not-allowed"
        title="Coming soon"
      >
        <ChatIcon />
        Chat with Specialist
      </button>
    </div>
  )
}
