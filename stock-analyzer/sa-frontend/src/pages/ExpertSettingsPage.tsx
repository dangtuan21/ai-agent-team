import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"

interface ExpertSettingsPageProps {
  onBack?: () => void
}

export default function ExpertSettingsPage({ onBack }: ExpertSettingsPageProps) {
  const [workStatus, setWorkStatus] = useState<"Active" | "Busy" | "Away">("Away")
  const [priceRates, setPriceRates] = useState<Record<string, any>[]>([])
  const [nickname, setNickname] = useState("")
  const [saving, setSaving] = useState(false)
  const [showDropdown, setShowDropdown] = useState(false)
  const { token, user, refreshUser, logout } = useAuth()

  const fetchWorkStatus = async () => {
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

  const fetchPriceRates = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/expert/pricerates`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setPriceRates(data.pricingModes || [])
      }
    } catch (error) {
      console.error("Failed to fetch price rates:", error)
    }
  }

  const isModeEnabled = (mode: string): boolean => {
    return priceRates.some(m => mode in m && m[mode] === true || mode in m && typeof m[mode] === "number")
  }

  const getHourlyRate = (): number => {
    const hourlyMode = priceRates.find(m => "hourlyRateMode" in m)
    return hourlyMode?.hourlyRateMode || 50
  }

  const toggleMode = (mode: string) => {
    let newPricingModes = [...priceRates]
    const existingIndex = newPricingModes.findIndex(m => mode in m)

    if (existingIndex >= 0) {
      newPricingModes.splice(existingIndex, 1)
    } else {
      if (mode === "freeMode") {
        newPricingModes.push({ freeMode: true })
      } else if (mode === "hourlyRateMode") {
        newPricingModes.push({ hourlyRateMode: getHourlyRate() })
      }
    }

    setPriceRates(newPricingModes)
  }

  const updateHourlyRate = (rate: number) => {
    let newPricingModes = [...priceRates]
    const existingIndex = newPricingModes.findIndex(m => "hourlyRateMode" in m)

    if (existingIndex >= 0) {
      newPricingModes[existingIndex] = { hourlyRateMode: rate }
    } else {
      newPricingModes.push({ hourlyRateMode: rate })
    }

    setPriceRates(newPricingModes)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const nicknameRes = await fetch(`${API_BASE_URL}/api/auth/nickname`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nickname }),
      })
      if (!nicknameRes.ok) {
        const error = await nicknameRes.json()
        console.error("Failed to save nickname:", error)
        alert("Failed to save nickname")
        return
      }

      const statusRes = await fetch(`${API_BASE_URL}/api/expert/workstatus`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workStatus }),
      })
      if (!statusRes.ok) {
        console.error("Failed to save work status")
        return
      }

      const priceRes = await fetch(`${API_BASE_URL}/api/expert/pricerates`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pricingModes: priceRates }),
      })
      if (!priceRes.ok) {
        console.error("Failed to save price rates")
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
    async function fetchData() {
      try {
        const [statusRes, priceRatesRes] = await Promise.all([
          fetch(`${API_BASE_URL}/api/expert/workstatus`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${API_BASE_URL}/api/expert/pricerates`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ])

        if (statusRes.ok) {
          const data = await statusRes.json()
          setWorkStatus(data.workStatus)
        }

        if (priceRatesRes.ok) {
          const data = await priceRatesRes.json()
          setPriceRates(data.pricingModes || [])
        }
      } catch (error) {
        console.error("Failed to fetch expert data:", error)
      }
    }
    fetchData()
  }, [token])

  useEffect(() => {
    if (user?.nickname) {
      setNickname(user.nickname)
    }
  }, [user])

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
            Expert Settings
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

      <div className="max-w-4xl mx-auto px-6 py-12">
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

        {/* Work Status Controls */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Work Status</h3>
          <div className="flex gap-4">
            <button
              onClick={() => setWorkStatus("Active")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                workStatus === "Active"
                  ? "bg-green-600 text-white cursor-default"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-green-100 dark:hover:bg-green-900/30"
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setWorkStatus("Busy")}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                workStatus === "Busy"
                  ? "bg-orange-600 text-white cursor-default"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-orange-100 dark:hover:bg-orange-900/30"
              }`}
            >
              Busy
            </button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            {workStatus === "Away" ? "You are currently Away (set automatically on logout)" : ""}
          </p>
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
        <div className="flex justify-end gap-3">
          <button
            onClick={() => onBack?.()}
            disabled={saving}
            className="px-6 py-2 rounded-lg font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Cancel
          </button>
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
  )
}
