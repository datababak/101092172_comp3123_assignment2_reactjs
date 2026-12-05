import { useState } from 'react'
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

    setSession(nextSession)
    return null
  }

  function logout() {
    try {
      sessionStorage.removeItem(sessionKey)
    } catch {
      // Clear React state even if browser storage is unavailable.
    }

    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ session, startSession, logout }}>
      {children}
    </AuthContext.Provider>
  )
}
