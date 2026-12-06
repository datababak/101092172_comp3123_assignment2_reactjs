import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import EmployeeForm from '../components/EmployeeForm.jsx'

const createErrors = {
  400: 'Check the employee details and profile picture, then try again.',
  409: 'The employee details conflict with an existing record.',
  413: 'Profile picture must be 2 MiB or smaller.',
  429: 'Too many requests. Please try again later.',
  500: 'The server could not create the employee. Please try again later.',
}

export default function AddEmployeePage() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const pendingRequest = useRef(null)

  useEffect(() => {
    return () => pendingRequest.current?.abort()
  }, [])

  async function createEmployee(values, picture) {
    if (pendingRequest.current) return

    const body = new FormData()
    for (const [name, value] of Object.entries(values)) {
      body.append(name, value)
    }
    if (picture) body.append('profile_picture', picture)

    const controller = new AbortController()
    const { signal } = controller
    pendingRequest.current = controller
    setIsSubmitting(true)

    try {
      const response = await fetch('http://localhost:3000/api/v1/emp/employees', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.token}` },
        body,
        signal,
      })

      if (signal.aborted) return
      if (response.status === 401) {
        logout()
        return
      }
      if (response.status === 201) {
        navigate('/employees', { replace: true })
        return
      }

      const data = await response.json().catch(() => null)
      if (signal.aborted) return

      const message = typeof data?.message === 'string' ? data.message.trim() : ''
      setSubmitError(message || createErrors[response.status] || 'Unable to create the employee. Please try again.')
    } catch {
      if (!signal.aborted) {
        setSubmitError('Could not reach the server. Check the Employee List before trying again.')
      }
    } finally {
      pendingRequest.current = null
      if (!signal.aborted) setIsSubmitting(false)
    }
  }

  return (
    <main className="login-page add-employee-page">
      <section className="login-card add-employee-card" aria-labelledby="add-employee-title">
        <header className="login-header">
          <p>Employee Management System</p>
          <h1 id="add-employee-title">Add Employee</h1>
        </header>

        <EmployeeForm
          onSubmit={createEmployee}
          onChange={() => setSubmitError('')}
          isSubmitting={isSubmitting}
          submitLabel={isSubmitting ? 'Creating employee...' : 'Add Employee'}
          cancelTo="/employees"
        />

        <p className="login-feedback" role="alert">{submitError}</p>
      </section>
    </main>
  )
}
