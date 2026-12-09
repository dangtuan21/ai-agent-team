import { useState, useEffect } from "react"
import type { ChatSession, Message } from "../types"

const SESSIONS_KEY = "chat_sessions"
const CURRENT_SESSION_ID_KEY = "current_session_id"

// Polyfill for crypto.randomUUID() - works in all browsers
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback for older browsers
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

export function useChatHistory() {
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null)
  const [currentSession, setCurrentSession] = useState<ChatSession | null>(null)

  // Load sessions from localStorage on mount
  useEffect(() => {
    const storedSessions = localStorage.getItem(SESSIONS_KEY)
    const storedCurrentId = localStorage.getItem(CURRENT_SESSION_ID_KEY)
    
    if (storedSessions) {
      try {
        const parsed = JSON.parse(storedSessions)
        setSessions(parsed)
      } catch (e) {
        console.error("Failed to parse chat sessions:", e)
      }
    }
    
    if (storedCurrentId) {
      setCurrentSessionId(storedCurrentId)
    }
  }, [])

  // Update current session when sessions or currentSessionId changes
  useEffect(() => {
    if (currentSessionId && sessions.length > 0) {
      const session = sessions.find(s => s.id === currentSessionId)
      setCurrentSession(session || null)
    } else {
      setCurrentSession(null)
    }
  }, [currentSessionId, sessions])

  const saveSessions = (updatedSessions: ChatSession[]) => {
    setSessions(updatedSessions)
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(updatedSessions))
  }

  const createSession = (messages: Message[] = []): ChatSession => {
    const newSession: ChatSession = {
      id: generateUUID(),
      timestamp: Date.now(),
      messages,
      userEmail: undefined // Placeholder for future auth
    }
    
    setSessions(prev => {
      const updated = [newSession, ...prev]
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated))
      return updated
    })
    setCurrentSessionId(newSession.id)
    localStorage.setItem(CURRENT_SESSION_ID_KEY, newSession.id)
    
    return newSession
  }

  const updateSession = (sessionId: string, messages: Message[]) => {
    // Functional update: callers (e.g. async analysis callbacks) may hold a stale `sessions` closure
    setSessions(prev => {
      const updated = prev.map(session =>
        session.id === sessionId
          ? { ...session, messages, timestamp: Date.now() }
          : session
      )
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(updated))
      return updated
    })
  }

  const deleteSession = (sessionId: string) => {
    const updatedSessions = sessions.filter(s => s.id !== sessionId)
    saveSessions(updatedSessions)
    
    if (currentSessionId === sessionId) {
      setCurrentSessionId(null)
      localStorage.removeItem(CURRENT_SESSION_ID_KEY)
    }
  }

  const loadSession = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId)
    if (session) {
      setCurrentSessionId(sessionId)
      localStorage.setItem(CURRENT_SESSION_ID_KEY, sessionId)
      return session
    }
    return null
  }

  const clearAllSessions = () => {
    setSessions([])
    setCurrentSessionId(null)
    localStorage.removeItem(SESSIONS_KEY)
    localStorage.removeItem(CURRENT_SESSION_ID_KEY)
  }

  return {
    sessions,
    currentSession,
    currentSessionId,
    createSession,
    updateSession,
    deleteSession,
    loadSession,
    clearAllSessions
  }
}
