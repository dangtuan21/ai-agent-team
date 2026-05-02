import { useState, useEffect } from "react"
import { useAuth, Role } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"
import ChatPanel from "../components/ChatPanel"
import type { Message } from "../types"

interface User {
  id: string
  email: string
  role: Role | "guest"
  nickname?: string
  created_at: string
}

interface ExpertChatPageProps {
  onSettings?: () => void
}

export default function ExpertChatPage({ onSettings }: ExpertChatPageProps) {
  const [users, setUsers] = useState<User[]>([])
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [chatLoading, setChatLoading] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const [workStatus, setWorkStatus] = useState<"Active" | "Busy" | "Away">("Away")
  const { token, user, isExpert, logout } = useAuth()

  useEffect(() => {
    async function fetchUsers() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/users`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (response.ok) {
          const data = await response.json()
          setUsers(data)
        }
      } catch (error) {
        console.error("Failed to fetch users:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchUsers()
  }, [token])

  useEffect(() => {
    async function fetchWorkStatus() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/expert/workstatus`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (response.ok) {
          const data = await response.json()
          setWorkStatus(data.workStatus)
        }
      } catch (error) {
        console.error("Failed to fetch work status:", error)
      }
    }
    fetchWorkStatus()
  }, [token])

  const handleSendMessage = async (query?: string) => {
    const messageText = query || input
    if (!messageText.trim() || !selectedUser) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      text: messageText,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setChatLoading(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          query: messageText,
          userId: selectedUser.id,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "ai",
          text: data.response,
        }
        setMessages((prev) => [...prev, aiMessage])
      }
    } catch (error) {
      console.error("Failed to send message:", error)
    } finally {
      setChatLoading(false)
    }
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
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              workStatus === "Active" ? "bg-green-500" :
              workStatus === "Busy" ? "bg-orange-500" :
              "bg-gray-400"
            }`} />
            <span className={`text-sm font-medium ${
              workStatus === "Active" ? "text-green-600 dark:text-green-400" :
              workStatus === "Busy" ? "text-orange-600 dark:text-orange-400" :
              "text-gray-500 dark:text-gray-400"
            }`}>
              {workStatus}
            </span>
          </div>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 transition-colors cursor-pointer"
          >
            Hi {user?.nickname || user?.email}
          </button>
          {showDropdown && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 py-1 z-50">
              <button
                onClick={() => {
                  setShowDropdown(false)
                  onSettings?.()
                }}
                className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                Settings
              </button>
              <button
                onClick={() => {
                  setShowDropdown(false)
                  logout()
                  window.location.href = "/"
                }}
                className="w-full text-left px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content - 2 Columns */}
      <div className="flex h-[calc(100vh-3.5rem)]">
        {/* Left Column - User List */}
        <div className="w-1/3 border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-y-auto">
          <div className="p-4 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">Users</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">Select a user to chat</p>
          </div>
          {loading ? (
            <div className="p-4 text-center">
              <div className="inline-block animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
            </div>
          ) : (
            <div className="p-2">
              {users.map((u) => (
                <button
                  key={u.id}
                  onClick={() => {
                    setSelectedUser(u)
                    setMessages([])
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg mb-1 transition-colors ${
                    selectedUser?.id === u.id
                      ? "bg-purple-100 dark:bg-purple-900/30 text-purple-900 dark:text-purple-100"
                      : "hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  <div className="font-medium text-sm">{u.nickname || u.email}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {u.role}
                  </div>
                </button>
              ))}
              {users.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                  No users found
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right Column - Chat */}
        <div className="flex-1 bg-gray-50 dark:bg-gray-950 p-4">
          {selectedUser ? (
            <div className="h-full flex flex-col">
              <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-800">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Chat with {selectedUser.nickname || selectedUser.email}
                </h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {selectedUser.role}
                </p>
              </div>
              <ChatPanel
                messages={messages}
                input={input}
                loading={chatLoading}
                symbol={null}
                suggestions={[]}
                onInputChange={setInput}
                onSend={handleSendMessage}
                isAuthenticated={true}
              />
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <p className="text-gray-500 dark:text-gray-400">
                Select a user from the left to start chatting
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
