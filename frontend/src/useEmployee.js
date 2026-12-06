import { isCancel } from 'axios'
import { useEffect, useState } from 'react'
import { apiClient } from './api/client.js'
import { useAuth } from './auth/AuthContext.js'
import { employeesPath } from './employees.js'

const requestErrors = {
  400: 'Invalid employee ID.',
  429: 'Too many requests. Wait a moment before trying again.',
}

export default function useEmployee(id) {
  const { session } = useAuth()
  const [result, setResult] = useState({ status: 'loading' })

  useEffect(() => {
    if (!session) return

    const controller = new AbortController()
    const { signal } = controller

    async function loadEmployee() {
      if (signal.aborted) return

      try {
        const { data } = await apiClient.get(`${employeesPath}/${encodeURIComponent(id)}`, {
          requiresAuth: true,
          headers: { 'User-Agent': false },
          adapter: 'fetch',
          fetchOptions: { cache: 'no-store' },
          signal,
        })

        if (signal.aborted) return

        if (typeof data?.employee?._id === 'string') {
          setResult({ status: 'success', employee: data.employee })
        } else {
          setResult({ status: 'error', message: 'The server returned unexpected employee details.' })
        }
      } catch (error) {
        const status = error?.response?.status
        if (signal.aborted || isCancel(error) || status === 401) return

        if (status === 404) {
          setResult({ status: 'missing' })
          return
        }

        const message = status === undefined
          ? 'Could not reach the server. Check your connection and try again.'
          : requestErrors[status] ?? 'Could not load employee details.'
        setResult({ status: 'error', message })
      }
    }

    // Let React clean up a discarded effect before starting its request.
    queueMicrotask(loadEmployee)
    return () => controller.abort()
  }, [id, session])

  return result
}
