import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"
import { API_BASE_URL } from "../config"
import { useTheme } from "../hooks/useTheme"

export default function Expert() {
  const [workStatus, setWorkStatus] = useState<"Active" | "Busy" | "Away">("Away")
  const [statusLoading, setStatusLoading] = useState(false)
  const [priceRates, setPriceRates] = useState<Record<string, any>[]>([])
  const [priceRatesLoading, setPriceRatesLoading] = useState(false)
  const { token, user, logout, isAuthenticated } = useAuth()
  const { theme, toggle } = useTheme()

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

  const handleStatusChange = async (newStatus: "Active" | "Busy") => {
    setStatusLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/expert/workstatus`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ workStatus: newStatus }),
      })
      if (response.ok) {
        setWorkStatus(newStatus)
      }
    } catch (error) {
      console.error("Failed to update work status:", error)
    } finally {
      setStatusLoading(false)
    }
  }

  const handlePriceRateChange = async (newPricingModes: Record<string, any>[]) => {
    setPriceRatesLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/expert/pricerates`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pricingModes: newPricingModes }),
      })
      if (response.ok) {
        setPriceRates(newPricingModes)
      }
    } catch (error) {
      console.error("Failed to update price rates:", error)
    } finally {
      setPriceRatesLoading(false)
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
      // Remove the mode
      newPricingModes.splice(existingIndex, 1)
    } else {
      // Add the mode
      if (mode === "freeMode") {
        newPricingModes.push({ freeMode: true })
      } else if (mode === "userFavor") {
        newPricingModes.push({ userFavor: true })
      } else if (mode === "hourlyRateMode") {
        newPricingModes.push({ hourlyRateMode: getHourlyRate() })
      }
    }

    handlePriceRateChange(newPricingModes)
  }

  const updateHourlyRate = (rate: number) => {
    let newPricingModes = [...priceRates]
    const existingIndex = newPricingModes.findIndex(m => "hourlyRateMode" in m)

    if (existingIndex >= 0) {
      newPricingModes[existingIndex] = { hourlyRateMode: rate }
    } else {
      newPricingModes.push({ hourlyRateMode: rate })
    }

    handlePriceRateChange(newPricingModes)
  }

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
    } catch (error) {
      console.error("Logout error:", error)
    }
    logout()
    window.location.href = "/"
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-purple-950/20">
      {/* Header - same as Dashboard */}
      <header className="shrink-0 h-14 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 shadow-sm flex items-center justify-between px-6">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <span className="text-white text-xs font-bold" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>S</span>
          </div>
          <h1
            className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-gray-900 to-gray-600 dark:from-gray-100 dark:to-gray-400 bg-clip-text text-transparent"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Stock Analyzer
          </h1>
        </div>
        <div className="flex items-center gap-4">
          {/* Work Status Display */}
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

          {isAuthenticated ? (
            <>
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                Hi {user?.email}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
              >
                Sign Out
              </button>
            </>
          ) : null}
          <button
            onClick={toggle}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            className="p-1.5 rounded-md text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            {theme === "dark" ? <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg> : <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>}
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2">Expert Dashboard</h2>
          <p className="text-gray-600 dark:text-gray-400">Manage your work status and pricing preferences.</p>
        </div>

        {/* Work Status Controls */}
        <div className="mb-8 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Work Status</h3>
          <div className="flex gap-4">
            <button
              onClick={() => handleStatusChange("Active")}
              disabled={statusLoading || workStatus === "Active"}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                workStatus === "Active"
                  ? "bg-green-600 text-white cursor-default"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-green-100 dark:hover:bg-green-900/30"
              } ${statusLoading ? "opacity-50 cursor-not-allowed" : ""}`}
            >
              Active
            </button>
            <button
              onClick={() => handleStatusChange("Busy")}
              disabled={statusLoading || workStatus === "Busy"}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                workStatus === "Busy"
                  ? "bg-orange-600 text-white cursor-default"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-orange-100 dark:hover:bg-orange-900/30"
              } ${statusLoading ? "opacity-50 cursor-not-allowed" : ""}`}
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
                disabled={priceRatesLoading}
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
                disabled={priceRatesLoading}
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
                  disabled={priceRatesLoading}
                  min="1"
                  max="1000"
                  className="w-24 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/40 focus:border-purple-500"
                />
              </div>
            )}

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="userFavor"
                checked={isModeEnabled("userFavor")}
                onChange={() => toggleMode("userFavor")}
                disabled={priceRatesLoading}
                className="w-4 h-4 rounded border-gray-300 text-purple-600 focus:ring-purple-500"
              />
              <label htmlFor="userFavor" className="text-sm font-medium text-gray-700 dark:text-gray-300">
                User Favor Mode
              </label>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Accept user-determined payments
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
