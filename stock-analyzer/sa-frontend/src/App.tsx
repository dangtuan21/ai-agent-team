import { useState, useEffect } from "react"
import LandingPage from "./pages/LandingPage"
import Home from "./pages/Home"

export default function App() {
  const [initialQuery, setInitialQuery] = useState<string | null>(null)
  const [hasExistingSession, setHasExistingSession] = useState<boolean>(false)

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
  }, [])

  // If there's an existing session, go directly to Home
  if (hasExistingSession) {
    return <Home initialQuery={undefined} />
  }

  // Otherwise, show Landing page
  if (initialQuery === null) {
    return <LandingPage onStart={(q) => setInitialQuery(q)} />
  }

  return <Home initialQuery={initialQuery} />
}
