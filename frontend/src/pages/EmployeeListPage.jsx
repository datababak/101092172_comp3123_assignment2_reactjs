import { useEffect, useState } from 'react'
import { useAuth } from '../auth/AuthContext.js'
import './EmployeeListPage.css'

const backendOrigin = 'http://localhost:3000'
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' })
const salaryFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })

function EmployeeAvatar({ employee }) {
  const [failedImage, setFailedImage] = useState(null)
  const picture = employee.profile_picture
  const imageUrl = typeof picture === 'string' && picture.startsWith('/uploads/')
    ? new URL(picture, backendOrigin).href
    : null
  const initials = [employee.first_name, employee.last_name]
    .map((name) => name?.trim().charAt(0) ?? '')
    .join('')
    .toUpperCase()

  if (imageUrl && imageUrl !== failedImage) {
    return (
      <img
        className="employee-avatar"
        src={imageUrl}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        onError={() => setFailedImage(imageUrl)}
      />
    )
  }

  return <span className="employee-avatar" aria-hidden="true">{initials || '—'}</span>
}

function EmployeeTable({ employees }) {
  return (
    <>
      <p className="employee-scroll-hint">Scroll the table to see all columns.</p>
      <div className="employee-table-region" role="region" aria-label="Employee directory" tabIndex={0}>
        <table className="employee-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Email</th>
              <th scope="col">Position</th>
              <th scope="col">Department</th>
              <th className="employee-salary" scope="col">Salary</th>
              <th scope="col">Date of joining</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => {
              const joiningDate = new Date(employee.date_of_joining ?? NaN)

              return (
                <tr key={employee._id}>
                  <th scope="row">
                    <div className="employee-identity">
                      <EmployeeAvatar employee={employee} />
                      <span>{employee.first_name} {employee.last_name}</span>
                    </div>
                  </th>
                  <td className="employee-email">{employee.email}</td>
                  <td>{employee.position}</td>
                  <td>{employee.department}</td>
                  <td className="employee-salary">
                    {Number.isFinite(employee.salary) ? salaryFormat.format(employee.salary) : '—'}
                  </td>
                  <td>{Number.isNaN(joiningDate.getTime()) ? '—' : dateFormat.format(joiningDate)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

export default function EmployeeListPage() {
  const { session, logout } = useAuth()
  const token = session?.token
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()
    const { signal } = controller

    async function loadEmployees() {
      if (signal.aborted) return

      try {
        const response = await fetch(`${backendOrigin}/api/v1/emp/employees`, {
          headers: { Authorization: `Bearer ${token}` },
          signal,
        })

        if (signal.aborted) return

        if (response.status === 401) {
          logout()
          return
        }

        if (!response.ok) {
          setResult({
            status: 'error',
            message: response.status === 429
              ? 'Too many requests. Wait a moment before trying again.'
              : 'Could not load the employee list.',
            canRetry: response.status === 429 || response.status >= 500,
          })
          return
        }

        const data = await response.json().catch(() => null)
        if (signal.aborted) return

        if (Array.isArray(data?.employees)) {
          setResult({ status: 'success', employees: data.employees })
        } else {
          setResult({
            status: 'error',
            message: 'The server returned an unexpected employee list.',
            canRetry: true,
          })
        }
      } catch {
        if (!signal.aborted) {
          setResult({
            status: 'error',
            message: 'Could not reach the server. Check your connection and try again.',
            canRetry: true,
          })
        }
      }
    }

    // Let React clean up a discarded effect before starting its request.
    queueMicrotask(loadEmployees)
    return () => controller.abort()
  }, [token, logout, attempt])

  function retry() {
    setResult({ status: 'loading' })
    setAttempt((previous) => previous + 1)
  }

  return (
    <main className="employee-list-page">
      <header className="employee-list-header">
        <h1>Employee List</h1>
        <button className="employee-button" type="button" onClick={logout}>Log out</button>
      </header>

      {result.status === 'loading' && (
        <p className="employee-list-message" role="status">Loading employees...</p>
      )}

      {result.status === 'error' && (
        <div className="employee-list-message">
          <p role="alert">{result.message}</p>
          {result.canRetry && <button className="employee-button" type="button" onClick={retry}>Retry</button>}
        </div>
      )}

      {result.status === 'success' && (
        result.employees.length > 0
          ? <EmployeeTable employees={result.employees} />
          : <p className="employee-list-message" role="status">No employees found.</p>
      )}
    </main>
  )
}
