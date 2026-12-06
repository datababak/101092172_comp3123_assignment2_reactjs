import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import EmployeeAvatar from '../components/EmployeeAvatar.jsx'
import EmployeeForm from '../components/EmployeeForm.jsx'
import { backendOrigin, employeesPath } from '../employees.js'
import useEmployee from '../useEmployee.js'
import './EditEmployeePage.css'

const updateErrors = {
  400: 'Check the employee details and profile picture, then try again.',
  404: 'Employee not found. The changes could not be saved.',
  409: 'The profile picture changed while you were editing. Check the latest employee details before trying again.',
  413: 'Profile picture must be 2 MiB or smaller.',
  429: 'Too many requests. Wait a moment before trying again.',
  500: 'The server could not save the changes. Try again later.',
}

function EditEmployeeRequest({ id }) {
  const heading = useRef(null)
  const pendingUpdate = useRef(null)
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const result = useEmployee(id)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const employeeId = encodeURIComponent(id)
  const detailsPath = `/employees/${employeeId}`

  useEffect(() => {
    heading.current?.focus()
    return () => pendingUpdate.current?.abort()
  }, [])

  async function saveEmployee(values, picture) {
    if (pendingUpdate.current) return

    const body = new FormData()
    for (const [name, value] of Object.entries(values)) {
      body.append(name, value)
    }
    if (picture) body.append('profile_picture', picture)

    const controller = new AbortController()
    const { signal } = controller
    pendingUpdate.current = controller
    setIsSaving(true)

    try {
      const response = await fetch(`${backendOrigin}${employeesPath}/${employeeId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${session.token}` },
        body,
        signal,
      })

      if (signal.aborted) return
      if (response.status === 401) {
        logout()
        return
      }
      if (response.status === 200) {
        navigate(detailsPath, { replace: true })
        return
      }

      setSaveError(updateErrors[response.status] ?? 'Could not save the employee changes. Try again.')
    } catch {
      if (!signal.aborted) {
        setSaveError('Could not confirm the update because of a connection problem. Check Employee Details before trying again.')
      }
    } finally {
      pendingUpdate.current = null
      if (!signal.aborted) setIsSaving(false)
    }
  }

  return (
    <main className="login-page edit-employee-page">
      <section className="login-card add-employee-card" aria-labelledby="edit-employee-title">
        <header className="login-header">
          <p>Employee Management System</p>
          <h1 id="edit-employee-title" ref={heading} tabIndex={-1}>Edit Employee</h1>
        </header>

        {result.status === 'loading' && <p role="status">Loading employee details...</p>}
        {result.status === 'missing' && <p role="status">Employee not found.</p>}
        {result.status === 'error' && <p className="login-error" role="alert">{result.message}</p>}

        {result.status === 'success' ? (
          <>
            <EmployeeForm
              employee={result.employee}
              onSubmit={saveEmployee}
              onChange={() => setSaveError('')}
              isSubmitting={isSaving}
              submitLabel={isSaving ? 'Saving changes...' : 'Save Changes'}
              cancelTo={detailsPath}
              currentPicture={result.employee.profile_picture && (
                <figure className="edit-employee-current-picture">
                  <EmployeeAvatar employee={result.employee} size={96} />
                  <figcaption>Current profile picture</figcaption>
                </figure>
              )}
            />
            <p className="login-feedback" role="alert">{saveError}</p>
          </>
        ) : (
          <Link className="add-employee-cancel edit-employee-status-cancel" to={detailsPath}>Cancel</Link>
        )}
      </section>
    </main>
  )
}

export default function EditEmployeePage() {
  const { id } = useParams()
  return <EditEmployeeRequest key={id} id={id} />
}
