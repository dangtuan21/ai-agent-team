interface Props {
  isOpen: boolean
  onClose: () => void
  onLogin: () => void
}

export default function LoginDialog({ isOpen, onClose, onLogin }: Props) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2">
          Sign In Required
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Please Sign in to talk to an Expert. It's free ;-)
        </p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onClose()
              onLogin()
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  )
}
