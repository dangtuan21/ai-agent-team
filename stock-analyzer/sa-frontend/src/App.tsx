import { useState, useEffect } from "react"
import { AuthProvider, useAuth } from "./contexts/AuthContext"
import LandingPage from "./pages/LandingPage"
import HomePage from "./pages/HomePage"
import LoginPage from "./pages/LoginPage"
import RegisterPage from "./pages/RegisterPage"
import ExpertPage from "./pages/ExpertPage"
import UsersPage from "./pages/UsersPage"

function AppContent() {
  const [initialQuery, setInitialQuery] = useState<string | null>(null)
  const [hasExistingSession, setHasExistingSession] = useState<boolean>(false)
  const [authView, setAuthView] = useState<"login" | "register" | null>(null)
  const [showExpert, setShowExpert] = useState(false)
  const [showUsers, setShowUsers] = useState(false)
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
        onLogin={() => setAuthView(null)}
        onRegister={() => setAuthView("register")}
        onExpertLogin={() => {
          setAuthView(null)
          setShowExpert(true)
        }}
      />
    )
  }
  if (authView === "register") {
    return <RegisterPage onRegister={() => setAuthView(null)} onLogin={() => setAuthView("login")} />
  }

  // Show Expert page if requested
  if (showExpert) {
    if (!isExpert) {
      setShowExpert(false)
    } else {
      return <ExpertPage />
    }
  }

  // Show Users page if requested
  if (showUsers) {
    if (!isMember) {
      setShowUsers(false)
    } else {
      return <UsersPage onBack={() => setShowUsers(false)} />
    }
  }

  // If there's an existing session, go directly to Home
  if (hasExistingSession) {
    return <HomePage initialQuery={undefined} />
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

  return <HomePage initialQuery={initialQuery} onLogin={handleLoginFromHome} />
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  )
}
