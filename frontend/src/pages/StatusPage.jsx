import { useEffect, useState } from 'react'
import { apiClient } from '../api/client.js'

function StatusPage() {
  const [message, setMessage] = useState('Connecting to backend...')

  useEffect(() => {
    const controller = new AbortController()

    async function checkBackend() {
      try {
        const { data: health } = await apiClient.get('/health', {
          signal: controller.signal,
        })
        if (typeof health?.message !== 'string' || !health.message.trim()) {
          throw new Error('Health check response is missing a message')
        }

        if (!controller.signal.aborted) {
          setMessage(health.message)
        }
      } catch {
        if (!controller.signal.aborted) {
          setMessage('Could not load the backend status. Check that the API is running and reload this page.')
        }
      }
    }

    checkBackend()
    return () => controller.abort()
  }, [])

  return (
    <main>
      <h1>Employee Management System</h1>
      <p role="status">{message}</p>
    </main>
  )
}

export default StatusPage
