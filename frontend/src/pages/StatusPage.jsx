import { useEffect, useState } from 'react'

function StatusPage() {
  const [message, setMessage] = useState('Connecting to backend...')

  useEffect(() => {
    const controller = new AbortController()

    async function checkBackend() {
      try {
        const response = await fetch('http://localhost:3000/health', {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Health check returned HTTP ${response.status}`)
        }

        const health = await response.json()
        if (typeof health?.message !== 'string' || !health.message.trim()) {
          throw new Error('Health check response is missing a message')
        }

        setMessage(health.message)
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
