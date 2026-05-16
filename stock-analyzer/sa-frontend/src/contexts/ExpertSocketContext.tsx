import { createContext, useContext, useEffect, useState, useRef } from "react"
import { useAuth } from "./AuthContext"
import { socketService } from "../services/socket.service"

export interface WaitingUser {
  conversationId: string
  user: { email: string; nickname?: string }
}

interface ExpertSocketContextValue {
  waitingUsers: WaitingUser[]
  setWaitingUsers: React.Dispatch<React.SetStateAction<WaitingUser[]>>
  pendingCount: number
}

const ExpertSocketContext = createContext<ExpertSocketContextValue>({
  waitingUsers: [],
  setWaitingUsers: () => {},
  pendingCount: 0,
})

export function useExpertSocket() {
  return useContext(ExpertSocketContext)
}

interface Props {
  children: React.ReactNode
  onNavigateToChat: () => void
}

export function ExpertSocketProvider({ children, onNavigateToChat }: Props) {
  const [waitingUsers, setWaitingUsers] = useState<WaitingUser[]>([])
  const [toast, setToast] = useState<{ visible: boolean; userName: string }>({ visible: false, userName: "" })
  const { token } = useAuth()
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const onNavigateToChatRef = useRef(onNavigateToChat)

  // Keep ref in sync with latest prop on every render
  useEffect(() => {
    onNavigateToChatRef.current = onNavigateToChat
  })

  useEffect(() => {
    if (!token) return

    socketService.connect(token)

    const handleAuthenticated = (data: any) => {
      if (data.success) socketService.connectAsExpert()
    }

    const handleWaitingList = (conversations: any[]) => {
      setWaitingUsers(conversations.map((c: any) => ({
        conversationId: c._id.toString(),
        user: c.userId,
      })))
    }

    const handleNewRequest = (data: any) => {
      setWaitingUsers(prev => {
        if (prev.find(w => w.conversationId === data.conversationId)) return prev
        return [...prev, { conversationId: data.conversationId, user: data.user }]
      })
      const userName = data.user?.nickname || data.user?.email || "A user"
      setToast({ visible: true, userName })
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
      toastTimerRef.current = setTimeout(() => setToast({ visible: false, userName: "" }), 5000)
    }

    socketService.on("authenticated", handleAuthenticated)
    socketService.on("expert:waiting_list", handleWaitingList)
    socketService.on("expert:new_request", handleNewRequest)

    return () => {
      socketService.off("authenticated", handleAuthenticated)
      socketService.off("expert:waiting_list", handleWaitingList)
      socketService.off("expert:new_request", handleNewRequest)
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    }
  }, [token])

  const dismissToast = () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ visible: false, userName: "" })
  }

  return (
    <ExpertSocketContext.Provider value={{ waitingUsers, setWaitingUsers, pendingCount: waitingUsers.length }}>
      {children}

      {toast.visible && (
        <div className="fixed top-4 right-4 z-50 bg-white dark:bg-gray-800 border border-purple-200 dark:border-purple-700 rounded-xl shadow-lg p-4 w-72">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-amber-400 mt-1.5 shrink-0 animate-pulse" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">New user waiting</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{toast.userName}</p>
            </div>
            <button
              onClick={dismissToast}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none shrink-0"
            >
              ×
            </button>
          </div>
          <button
            onClick={() => { dismissToast(); onNavigateToChatRef.current() }}
            className="mt-3 w-full text-xs font-medium text-white bg-purple-600 hover:bg-purple-700 rounded-lg px-3 py-1.5 transition-colors"
          >
            Go to Chat
          </button>
        </div>
      )}
    </ExpertSocketContext.Provider>
  )
}
