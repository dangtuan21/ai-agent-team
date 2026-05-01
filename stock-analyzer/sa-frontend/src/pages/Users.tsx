import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

interface User {
  id: string
  email: string
  role: "guest" | "member" | "expert"
  created_at: string
}

interface UsersProps {
  onBack: () => void
}

export default function Users({ onBack }: UsersProps) {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const { token, isMember } = useAuth()

  useEffect(() => {
    async function fetchUsers() {
      // For now, we'll just show a placeholder since we don't have a list users endpoint
      // In a real implementation, you'd add a GET /api/users endpoint
      setLoading(false)
    }
    fetchUsers()
  }, [token])

  const handleTagAsExpert = async (userId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/users/${userId}/role?role=expert`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || "Failed to update role")
      }

      // Refresh user list
      alert("User tagged as Expert successfully!")
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to tag user as Expert")
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-blue-950/20">
      <header className="border-b border-gray-200/60 dark:border-gray-800/60 px-6 py-3.5 flex items-center justify-between backdrop-blur-sm">
        <button onClick={onBack} className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200">
          ← Back
        </button>
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">User Management</h1>
        <div />
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Tag Users as Expert</h2>
          <p className="text-gray-600 dark:text-gray-400">
            As a Member, you can tag other users as Experts.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
            <p className="text-gray-600 dark:text-gray-400 text-center py-8">
              User list feature coming soon. Use the API endpoint directly to tag users as Expert:
              <br />
              <code className="mt-2 inline-block bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded text-sm">
                PUT /api/users/{'{user_id}'}/role?role=expert
              </code>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
