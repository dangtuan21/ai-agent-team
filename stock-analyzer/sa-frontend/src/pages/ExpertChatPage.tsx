import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"
import { socketService } from "../services/socket.service"
import ChatPanel from "../components/ChatPanel"
import type { Message } from "../types"
import { WorkStatus, ChatterType } from "../types"

interface WaitingUser {
  conversationId: string
  user: { email: string; nickname?: string }
}

interface ExpertChatPageProps {
  onSettings?: () => void
  onBilling?: () => void
}

export default function ExpertChatPage({ onSettings, onBilling }: ExpertChatPageProps) {
  const [waitingUsers, setWaitingUsers] = useState<WaitingUser[]>([])
  const [activeConversation, setActiveConversation] = useState<WaitingUser | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [showDropdown, setShowDropdown] = useState(false)
  const [workStatus, setWorkStatus] = useState<WorkStatus>(WorkStatus.Away)
  const { token, user, logout } = useAuth()

  const myUserId: string = user?._id || ''

  useEffect(() => {
    if (!token) return

    socketService.connect(token)

    socketService.on('expert:waiting_list', (conversations: any[]) => {
      setWaitingUsers(conversations.map((c: any) => ({
        conversationId: c._id.toString(),
        user: c.userId,
      })))
    })

    socketService.on('expert:new_request', (data: any) => {
      setWaitingUsers(prev => {
        if (prev.find(w => w.conversationId === data.conversationId)) return prev
        return [...prev, { conversationId: data.conversationId, user: data.user }]
      })
    })

    socketService.on('conversation:started', (data: any) => {
      setWaitingUsers(prev => {
        const found = prev.find(w => w.conversationId === data.conversationId)
        if (found) {
          setActiveConversation(found)
          setWorkStatus(WorkStatus.Busy)
          setMessages([{
            id: 'system-joined',
            chatterType: ChatterType.Expert,
            text: `You are now connected with ${found.user?.nickname || found.user?.email}.`,
          }])
        }
        return prev.filter(w => w.conversationId !== data.conversationId)
      })
    })

    socketService.on('message:receive', (data: any) => {
      if (data.senderId === myUserId) return
      setMessages(prev => [...prev, {
        id: `${data.conversationId}_${data.timestamp}`,
        chatterType: ChatterType.User,
        text: data.text,
      }])
    })

    // Wait for authentication before joining the expert room
    socketService.on('authenticated', (data: any) => {
      if (data.success) socketService.connectAsExpert()
    })

    return () => {
      socketService.off('authenticated')
      socketService.off('expert:waiting_list')
      socketService.off('expert:new_request')
      socketService.off('conversation:started')
      socketService.off('message:receive')
    }
  }, [token])

  useEffect(() => {
    async function fetchWorkStatus() {
      try {
        const res = await fetch(`${API_BASE_URL}/api/user/settings`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) {
          const data = await res.json()
          setWorkStatus(data.workStatus as WorkStatus)
        }
      } catch {}
    }
    fetchWorkStatus()
  }, [token])

  const handleAcceptUser = (waitingUser: WaitingUser) => {
    socketService.acceptConversation(waitingUser.conversationId)
  }

  const handleEndConversation = () => {
    if (!activeConversation) return
    socketService.endConversation(activeConversation.conversationId)
    setActiveConversation(null)
    setMessages([])
    setWorkStatus(WorkStatus.Active)
  }

  const handleWorkStatusChange = async (status: WorkStatus) => {
    setWorkStatus(status)
    try {
      await fetch(`${API_BASE_URL}/api/work/status`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workStatus: status }),
      })
    } catch {}
  }

  const handleSendMessage = (query?: string) => {
    const text = query || input
    if (!text.trim() || !activeConversation) return
    setMessages(prev => [...prev, { id: Date.now().toString(), chatterType: ChatterType.Expert, text }])
    setInput("")
    socketService.sendMessage(activeConversation.conversationId, text)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950/20">
      {/* Header */}
      <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
          </div>
          <h1
            className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Expert Chat
          </h1>
        </div>
        <div className="flex items-center gap-3 relative">
          <div className="flex items-center gap-1">
            {[WorkStatus.Active, WorkStatus.Busy, WorkStatus.Away].map((status) => {
              const activeColor = status === WorkStatus.Active ? "bg-green-600" :
                                  status === WorkStatus.Busy ? "bg-orange-600" : "bg-gray-500"
              const hoverColor = status === WorkStatus.Active ? "hover:bg-green-100 dark:hover:bg-green-900/30" :
                                 status === WorkStatus.Busy ? "hover:bg-orange-100 dark:hover:bg-orange-900/30" :
                                 "hover:bg-gray-200 dark:hover:bg-gray-700"
              return (
                <button
                  key={status}
                  onClick={() => handleWorkStatusChange(status)}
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
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors cursor-pointer"
          >
            Hi {user?.nickname || user?.email} <svg className="w-3 h-3 inline-block ml-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
          </button>
          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 py-1 z-50">
              <button
                onClick={() => { setShowDropdown(false); onSettings?.() }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                Settings
              </button>
              <button
                onClick={() => { setShowDropdown(false); onBilling?.() }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                Billing
              </button>
              <button
                onClick={() => { setShowDropdown(false); logout(); window.location.href = "/" }}
                className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="h-[calc(100vh-3.5rem)]">
        {activeConversation ? (
          <div className="h-full bg-gray-50 dark:bg-gray-950 p-4">
            <div className="h-full flex flex-col">
              <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {activeConversation.user?.nickname || activeConversation.user?.email}
                  </h3>
                  <p className="text-sm text-green-600 dark:text-green-400">Connected</p>
                </div>
                <button
                  onClick={handleEndConversation}
                  className="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 border border-red-300 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  End Conversation
                </button>
              </div>
              <ChatPanel
                messages={messages}
                input={input}
                loading={false}
                symbol={null}
                suggestions={[]}
                onInputChange={setInput}
                onSend={handleSendMessage}
                isAuthenticated={true}
              />
            </div>
          </div>
        ) : (
          <div className="h-full bg-white dark:bg-gray-900 overflow-y-auto">
            <div className="p-4 border-b border-gray-200 dark:border-gray-800">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">Waiting</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">Users requesting your help</p>
            </div>
            <div className="p-2">
              {waitingUsers.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-6">No requests yet</p>
              ) : (
                waitingUsers.map((w) => (
                  <button
                    key={w.conversationId}
                    onClick={() => handleAcceptUser(w)}
                    className="w-full text-left px-3 py-3 rounded-lg mb-1 transition-colors hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-transparent hover:border-purple-200 dark:hover:border-purple-800"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">
                          {w.user?.nickname || w.user?.email}
                        </div>
                        <div className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">Waiting · tap to accept</div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
