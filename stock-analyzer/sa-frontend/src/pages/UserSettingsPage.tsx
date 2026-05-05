import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"
import UserHeader from "../components/UserHeader"
import UserSidebar from "../components/UserSidebar"

interface Props {
  activePage: string
  onNavigate: (page: string) => void
}

export default function UserSettingsPage({ activePage, onNavigate }: Props) {
  const [nickname, setNickname] = useState("")
  const [saving, setSaving] = useState(false)
  const { token, user, refreshUser, logout } = useAuth()

  useEffect(() => {
    fetch(`${API_BASE_URL}/api/user/settings`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => { if (data.nickname) setNickname(data.nickname) })
      .catch(() => {})
  }, [token])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE_URL}/api/usersetting/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nickname }),
      })
      if (!res.ok) {
        alert("Failed to save settings")
        return
      }
      const meRes = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (meRes.ok) {
        const userData = await meRes.json()
        localStorage.setItem("user", JSON.stringify(userData))
        refreshUser()
      }
    } catch {
      alert("Failed to save changes")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      <UserSidebar
        activePage={activePage}
        onNavigate={onNavigate}
        onLogout={() => { logout(); window.location.href = "/" }}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <UserHeader
          displayName={user?.nickname || user?.email || ""}
          onLogoClick={() => onNavigate("chat")}
        />

        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-6 py-12">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-8">Settings</h2>

            <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Nickname</h3>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
                placeholder="Enter your nickname"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-6 py-2 rounded-lg font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
