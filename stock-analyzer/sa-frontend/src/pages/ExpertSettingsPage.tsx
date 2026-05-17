import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"
import ExpertHeader from "../components/ExpertHeader"
import ExpertSidebar from "../components/ExpertSidebar"
import { WorkStatus, PREDEFINED_TAGS } from "../types"
import { useTheme } from "../hooks/useTheme"

interface ExpertSettingsPageProps {
  activePage: string
  onNavigate: (page: string) => void
  onBack?: () => void
}

export default function ExpertSettingsPage({ activePage, onNavigate, onBack }: ExpertSettingsPageProps) {
  const [priceRates, setPriceRates] = useState<Record<string, any>>({})
  const [nickname, setNickname] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [customTagInput, setCustomTagInput] = useState("")
  const [saving, setSaving] = useState(false)
  const [workStatus, setWorkStatus] = useState<WorkStatus>(WorkStatus.Away)
  const { token, user, refreshUser, logout } = useAuth()
  const { theme, toggle } = useTheme()

  const fetchSettings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/user/settings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setNickname(data.nickname || "")
        setPriceRates(data.pricingModes || {})
        setTags(data.tags || [])
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error)
    }
  }

  const isModeEnabled = (mode: string): boolean => {
    return priceRates[mode]?.enabled === true
  }

  const getHourlyRate = (): number => {
    return priceRates.hourlyRateMode?.value || 50
  }

  const toggleMode = (mode: string) => {
    const newPricingModes = { ...priceRates }
    
    if (mode === "freeMode") {
      newPricingModes.freeMode = {
        enabled: !isModeEnabled("freeMode")
      }
    } else if (mode === "hourlyRateMode") {
      newPricingModes.hourlyRateMode = {
        enabled: !isModeEnabled("hourlyRateMode"),
        value: getHourlyRate()
      }
    }

    setPriceRates(newPricingModes)
  }

  const updateHourlyRate = (rate: number) => {
    const newPricingModes = { ...priceRates }
    newPricingModes.hourlyRateMode = {
      enabled: true,
      value: rate
    }
    setPriceRates(newPricingModes)
  }

  const toggleTag = (tag: string) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const addCustomTag = () => {
    const trimmed = customTagInput.trim()
    if (trimmed && !tags.includes(trimmed)) {
      setTags(prev => [...prev, trimmed])
      setCustomTagInput("")
    }
  }

  const removeTag = (tag: string) => {
    setTags(prev => prev.filter(t => t !== tag))
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await fetch(`${API_BASE_URL}/api/usersetting/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nickname,
          pricingModes: priceRates,
          tags,
        }),
      })
      if (!res.ok) {
        const error = await res.json()
        console.error("Failed to save settings:", error)
        alert("Failed to save settings")
        return
      }

      const meRes = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (meRes.ok) {
        const userData = await meRes.json()
        localStorage.setItem("user", JSON.stringify(userData))
        refreshUser()
      }

      onBack?.()
    } catch (error) {
      console.error("Failed to save changes:", error)
      alert("Failed to save changes")
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    fetchSettings()
    fetch(`${API_BASE_URL}/api/user/settings`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(res => res.json())
      .then(data => { if (data.workStatus) setWorkStatus(data.workStatus as WorkStatus) })
      .catch(() => {})
  }, [token])

  const handleWorkStatusChange = async (status: WorkStatus) => {
    setWorkStatus(status)
    try {
      await fetch(`${API_BASE_URL}/api/work/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ workStatus: status }),
      })
    } catch {}
  }

  useEffect(() => {
    if (user?.nickname) {
      setNickname(user.nickname)
    }
  }, [user])

  return (
    <div className="flex h-screen bg-gray-100 dark:bg-gray-900">
      <ExpertSidebar
        activePage={activePage}
        onNavigate={onNavigate}
        onLogout={() => { logout(); window.location.href = "/" }}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <ExpertHeader
          workStatus={workStatus}
          onWorkStatusChange={handleWorkStatusChange}
          displayName={user?.nickname || user?.email || ""}
          onLogoClick={onBack}
          rightContent={
            <button
              onClick={toggle}
              title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
          }
        />

        <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-6 py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-8">Expert Settings</h2>

        {/* Nickname Section */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Nick Name</h3>
          <input
            type="text"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
            placeholder="Enter your nick name"
          />
        </div>

        {/* Specializations */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Specializations</h3>

          <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Predefined tags</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {PREDEFINED_TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  tags.includes(tag)
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Custom tag</p>
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomTag(); } }}
              className="flex-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
              placeholder="e.g. Crypto, Futures, ETFs..."
            />
            <button
              onClick={addCustomTag}
              className="px-4 py-1.5 rounded-lg text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 transition-colors"
            >
              Add
            </button>
          </div>

          {tags.length > 0 && (
            <>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Your tags</p>
              <div className="flex flex-wrap gap-2">
                {tags.map(tag => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300"
                  >
                    {tag}
                    <button
                      onClick={() => removeTag(tag)}
                      className="ml-0.5 hover:text-purple-900 dark:hover:text-purple-100"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Price Rates Controls */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Price Rates</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="freeMode"
                checked={isModeEnabled("freeMode")}
                onChange={() => toggleMode("freeMode")}
                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="freeMode" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Free Mode
              </label>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Offer free consultations
              </span>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="hourlyRateMode"
                checked={isModeEnabled("hourlyRateMode")}
                onChange={() => toggleMode("hourlyRateMode")}
                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="hourlyRateMode" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Hourly Rate Mode
              </label>
            </div>

            {isModeEnabled("hourlyRateMode") && (
              <div className="ml-7 flex items-center gap-3">
                <label htmlFor="hourlyRate" className="text-sm text-gray-600 dark:text-gray-400">
                  Rate ($/hour):
                </label>
                <input
                  type="number"
                  id="hourlyRate"
                  value={getHourlyRate()}
                  onChange={(e) => updateHourlyRate(Number(e.target.value))}
                  min="1"
                  max="1000"
                  className="w-24 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
                />
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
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
