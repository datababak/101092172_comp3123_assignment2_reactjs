import { isCancel } from 'axios'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { apiClient } from '../api/client.js'
import EmployeeForm from '../components/EmployeeForm.jsx'
import { employeesPath } from '../employees.js'

const createErrors = {
  400: 'Check the employee details and profile picture, then try again.',
  409: 'The employee details conflict with an existing record.',
  413: 'Profile picture must be 2 MiB or smaller.',
  429: 'Too many requests. Please try again later.',
  500: 'The server could not create the employee. Please try again later.',
}

function createErrorMessage(status, data) {
  const message = typeof data?.message === 'string' ? data.message.trim() : ''
  return message || createErrors[status] || 'Unable to create the employee. Please try again.'
}

export default function AddEmployeePage() {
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
      const { data, status } = await apiClient.post(employeesPath, body, {
        requiresAuth: true,
        signal,
      })

      if (signal.aborted) return
      if (status === 201) {
        navigate('/employees', { replace: true })
        return
      }

      setSubmitError(createErrorMessage(status, data))
    } catch (error) {
      const response = error?.response
      if (signal.aborted || isCancel(error) || response?.status === 401) return

      setSubmitError(response
        ? createErrorMessage(response.status, response.data)
        : 'Could not reach the server. Check the Employee List before trying again.')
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
