import { useState, useEffect } from "react"
import { AuthProvider, useAuth } from "./contexts/AuthContext"
import { ExpertSocketProvider } from "./contexts/ExpertSocketContext"
import LandingPage from "./pages/LandingPage"
import UserChatPage from "./pages/UserChatPage"
import LoginPage from "./pages/LoginPage"
import RegisterPage from "./pages/RegisterPage"
import ExpertSettingsPage from "./pages/ExpertSettingsPage"
import ExpertChatPage from "./pages/ExpertChatPage"
import ExpertBillingPage from "./pages/ExpertBillingPage"
import UserBillingPage from "./pages/UserBillingPage"
import UserSettingsPage from "./pages/UserSettingsPage"

function AppContent() {
  const [initialQuery, setInitialQuery] = useState<string | null>(null)
  const [hasExistingSession, setHasExistingSession] = useState<boolean>(false)
  const [authView, setAuthView] = useState<"login" | "register" | null>(null)
  const [showExpert, setShowExpert] = useState(false)
  const [showExpertSettings, setShowExpertSettings] = useState(false)
  const [showExpertBilling, setShowExpertBilling] = useState(false)
  const [showUserBilling, setShowUserBilling] = useState(false)
  const [showUserSettings, setShowUserSettings] = useState(false)
  const { isAuthenticated, user, isExpert, isMember, logout } = useAuth()

  const handleLoginFromHome = () => {
    setInitialQuery(null)
    setAuthView("login")
  }

  useEffect(() => {
    // Check if there's an existing chat session in localStorage
    const sessions = localStorage.getItem("chat_sessions")
    const currentSessionId = localStorage.getItem("current_session_id")
    
    if (sessions && currentSessionId) {
      try {
        const parsedSessions = JSON.parse(sessions)
        const hasSession = parsedSessions.some((s: any) => s.id === currentSessionId)
        setHasExistingSession(hasSession)
      } catch (e) {
        console.error("Failed to parse sessions:", e)
      }
    }
  }, [authView]) // Re-check when authView changes

  // Show auth pages if requested
  if (authView === "login") {
    return (
      <LoginPage
        onLogin={() => {
          setAuthView(null)
          // Automatically show ExpertPage if user is expert
          if (isExpert) {
            setShowExpert(true)
          }
        }}
        onRegister={() => setAuthView("register")}
      />
    )
  }
  if (authView === "register") {
    return (
      <RegisterPage
        onRegister={() => {
          setAuthView(null)
          // Automatically show ExpertPage if user is expert after registration
          if (isExpert) {
            setShowExpert(true)
          }
        }}
        onLogin={() => setAuthView("login")}
      />
    )
  }

  const handleExpertNavigate = (page: string) => {
    setShowExpert(page === "chat")
    setShowExpertSettings(page === "settings")
    setShowExpertBilling(page === "billing")
  }

  const getActiveExpertPage = () => {
    if (showExpertBilling) return "billing"
    if (showExpertSettings) return "settings"
    return "chat"
  }

  const handleUserNavigate = (page: string) => {
    setShowUserBilling(page === "payments")
    setShowUserSettings(page === "settings")
  }

  const getActiveUserPage = () => {
    if (showUserSettings) return "settings"
    if (showUserBilling) return "payments"
    return "chat"
  }

  // Show Expert pages — all wrapped in ExpertSocketProvider so socket listeners
  // stay alive regardless of which expert page is active
  if (showExpert || showExpertSettings || showExpertBilling || (isExpert && !authView)) {
    const activePage = getActiveExpertPage()
    return (
      <ExpertSocketProvider onNavigateToChat={() => handleExpertNavigate("chat")}>
        {showExpertSettings
          ? <ExpertSettingsPage activePage={activePage} onNavigate={handleExpertNavigate} onBack={() => setShowExpertSettings(false)} />
          : showExpertBilling
          ? <ExpertBillingPage activePage={activePage} onNavigate={handleExpertNavigate} onBack={() => setShowExpertBilling(false)} />
          : <ExpertChatPage activePage={activePage} onNavigate={handleExpertNavigate} />
        }
      </ExpertSocketProvider>
    )
  }

  // Show User Settings page if requested
  if (showUserSettings) {
    return <UserSettingsPage
      activePage={getActiveUserPage()}
      onNavigate={handleUserNavigate}
    />
  }

  // Show User Billing page if requested
  if (showUserBilling) {
    return <UserBillingPage
      activePage={getActiveUserPage()}
      onNavigate={handleUserNavigate}
    />
  }

  // If there's an existing session, go directly to Home
  if (hasExistingSession) {
    return <UserChatPage
      initialQuery={undefined}
      onLogin={handleLoginFromHome}
      activePage={getActiveUserPage()}
      onNavigate={handleUserNavigate}
    />
  }

  // Otherwise, show Landing page
  if (initialQuery === null) {
    return (
      <LandingPage
        onStart={(q) => setInitialQuery(q)}
        onLogin={!isAuthenticated ? () => setAuthView("login") : undefined}
        onExpert={isExpert ? () => setShowExpert(true) : undefined}
      />
    )
  }

  return <UserChatPage
    initialQuery={initialQuery}
    onLogin={handleLoginFromHome}
    activePage={getActiveUserPage()}
    onNavigate={handleUserNavigate}
  />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
