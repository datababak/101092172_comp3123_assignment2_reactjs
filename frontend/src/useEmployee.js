import { useEffect, useState } from 'react'
import { useAuth } from './auth/AuthContext.js'
import { backendOrigin, employeesPath } from './employees.js'

const requestErrors = {
  400: 'Invalid employee ID.',
  429: 'Too many requests. Wait a moment before trying again.',
}

export default function useEmployee(id) {
  const { session, logout } = useAuth()
  const token = session.token
  const [result, setResult] = useState({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadEmployee() {
      if (signal.aborted) return

      try {
        const response = await fetch(`${backendOrigin}${employeesPath}/${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
          signal,
        })

        if (signal.aborted) return

        if (response.status === 401) {
          logout()
          return
        }

        if (response.status === 404) {
          setResult({ status: 'missing' })
          return
        }

        if (!response.ok) {
          setResult({ status: 'error', message: requestErrors[response.status] ?? 'Could not load employee details.' })
          return
        }

        const data = await response.json().catch(() => null)
        if (signal.aborted) return

        if (typeof data?.employee?._id === 'string') {
          setResult({ status: 'success', employee: data.employee })
        } else {
          setResult({ status: 'error', message: 'The server returned unexpected employee details.' })
        }
      } catch {
        if (!signal.aborted) {
          setResult({ status: 'error', message: 'Could not reach the server. Check your connection and try again.' })
        }
      }
    }

    // Let React clean up a discarded effect before starting its request.
    queueMicrotask(loadEmployee)
    return () => controller.abort()
  }, [id, token, logout])

  return result
}
