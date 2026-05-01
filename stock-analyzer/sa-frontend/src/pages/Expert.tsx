import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

interface ExpertProps {
  onBack: () => void
}

export default function Expert({ onBack }: ExpertProps) {
  const [features, setFeatures] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const { token } = useAuth()

  useEffect(() => {
    async function fetchFeatures() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/expert/features`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        if (response.ok) {
          const data = await response.json()
          setFeatures(data.features)
        }
      } catch (error) {
        console.error("Failed to fetch expert features:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchFeatures()
  }, [token])

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950/20">
      <header className="border-b border-gray-200/60 dark:border-gray-800/60 px-6 py-3.5 flex items-center justify-between backdrop-blur-sm">
        <button onClick={onBack} className="text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200">
          ← Back
        </button>
        <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Expert Dashboard</h1>
        <div />
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Expert Features</h2>
          <p className="text-gray-600 dark:text-gray-400">Advanced tools and capabilities for expert users.</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature) => (
              <div
                key={feature}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                    <span className="text-purple-600 dark:text-purple-400">⚡</span>
                  </div>
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100">{feature}</h3>
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Access to {feature.toLowerCase()} capabilities.
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
