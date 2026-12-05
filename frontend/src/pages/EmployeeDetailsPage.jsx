import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import EmployeeAvatar from '../components/EmployeeAvatar.jsx'
import { backendOrigin, employeesPath, formatJoiningDate, formatSalary } from '../employees.js'
import './EmployeeListPage.css'
import './EmployeeDetailsPage.css'

const requestErrors = {
  400: 'Invalid employee ID.',
  429: 'Too many requests. Wait a moment before trying again.',
}

function EmployeeDetails({ employee }) {
  const fields = [
    ['First name', employee.first_name],
    ['Last name', employee.last_name],
    ['Email', employee.email],
    ['Position', employee.position],
    ['Department', employee.department],
    ['Salary', formatSalary(employee.salary)],
    ['Date of joining', formatJoiningDate(employee.date_of_joining)],
    ['Employee ID', employee._id],
  ]

  return (
    <section className="employee-details-card" aria-labelledby="employee-details-name">
      <header className="employee-details-identity">
        <EmployeeAvatar employee={employee} size={64} />
        <h2 id="employee-details-name">{employee.first_name} {employee.last_name}</h2>
      </header>
      <dl className="employee-details-fields">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function EmployeeDetailsRequest({ id, token, logout }) {
  const heading = useRef(null)
  const [result, setResult] = useState({ status: 'loading' })

  useEffect(() => {
    heading.current?.focus()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    async function loadEmployee() {
      if (signal.aborted) return

      try {
        const response = await fetch(`${backendOrigin}${employeesPath}/${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` },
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

  return (
    <main className="employee-details-page">
      <header className="employee-details-header">
        <h1 ref={heading} tabIndex={-1}>Employee Details</h1>
        <Link className="employee-button employee-button-link" to="/employees">Back to Employees</Link>
      </header>
      {result.status === 'loading' && (
        <p className="employee-details-card" role="status">Loading employee details...</p>
      )}
      {result.status === 'missing' && (
        <p className="employee-details-card" role="status">Employee not found.</p>
      )}
      {result.status === 'error' && (
        <p className="employee-details-card" role="alert">{result.message}</p>
      )}
      {result.status === 'success' && <EmployeeDetails employee={result.employee} />}
    </main>
  )
}

export default function EmployeeDetailsPage() {
  const { id } = useParams()
  const { session, logout } = useAuth()

  return <EmployeeDetailsRequest key={id} id={id} token={session.token} logout={logout} />
}
