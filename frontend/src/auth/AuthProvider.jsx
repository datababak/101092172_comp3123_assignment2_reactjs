import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { registerAuthInterceptors } from '../api/client.js'
import { AuthContext } from './AuthContext.js'

const sessionKey = 'employee-management.session'

function createSession(token, user) {
  const { id, username, email } = user ?? {}

  if (![token, id, username, email].every((value) => typeof value === 'string' && value.trim())) {
    return null
  }

  return { token, user: { id, username, email } }
}

function restoreSession() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sessionKey))
    return createSession(saved?.token, saved?.user)
  } catch {
    return null
  }
}

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(restoreSession)
  const currentSession = useRef(session)

  function startSession(token, user) {
    const nextSession = createSession(token, user)
    if (!nextSession) {
      return 'The server returned an unexpected login response. Please try again.'
    }

    try {
      sessionStorage.setItem(sessionKey, JSON.stringify(nextSession))
    } catch {
      return 'Could not save your session. Check that browser storage is available and try again.'
    }

    currentSession.current = nextSession
    setSession(nextSession)
    return null
  }

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      // Clear React state even if browser storage is unavailable.
    }

    currentSession.current = null
    setSession(null)
  }, [])

  useLayoutEffect(() => registerAuthInterceptors({
    getSession: () => currentSession.current,
    logout,
  }), [logout])

  return (
    <AuthContext.Provider value={{ session, startSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
