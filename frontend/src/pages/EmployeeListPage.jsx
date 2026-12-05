import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import './EmployeeListPage.css'

const backendOrigin = 'http://localhost:3000'
const employeesPath = '/api/v1/emp/employees'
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
  const [department, setDepartment] = useState('')
  const [position, setPosition] = useState('')
  const [result, setResult] = useState({ status: 'loading' })
  const [request, setRequest] = useState({ query: '' })
  const pendingRequest = useRef(null)

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()
    const { signal } = controller
    const { query } = request
    const path = query ? `${employeesPath}/search?${query}` : employeesPath
    pendingRequest.current = controller

    async function loadEmployees() {
      if (signal.aborted) return

      try {
        const response = await fetch(`${backendOrigin}${path}`, {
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

        const employees = query ? data : data?.employees
        if (Array.isArray(employees)) {
          setResult({ status: 'success', employees })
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
  }, [token, logout, request])

  function loadList(query) {
    pendingRequest.current?.abort()
    setResult({ status: 'loading' })
    setRequest({ query })
  }

  function search(event) {
    event.preventDefault()
    const params = new URLSearchParams()
    for (const [field, value] of Object.entries({ department, position })) {
      const filter = value.trim()
      if (filter) params.set(field, filter)
    }
    loadList(params.toString())
  }

  function clearSearch() {
    setDepartment('')
    setPosition('')
    loadList('')
  }

  return (
    <main className="employee-list-page">
      <header className="employee-list-header">
        <h1>Employee List</h1>
        <div className="employee-header-actions">
          <Link className="employee-button employee-add-link" to="/employees/add">Add Employee</Link>
          <button className="employee-button" type="button" onClick={logout}>Log out</button>
        </div>
      </header>

      <form className="employee-search" role="search" aria-label="Employee search" onSubmit={search}>
        <div className="employee-search-field">
          <label htmlFor="employee-search-department">Department</label>
          <input
            id="employee-search-department"
            name="department"
            type="search"
            maxLength={100}
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
          />
        </div>
        <div className="employee-search-field">
          <label htmlFor="employee-search-position">Position</label>
          <input
            id="employee-search-position"
            name="position"
            type="search"
            maxLength={100}
            value={position}
            onChange={(event) => setPosition(event.target.value)}
          />
        </div>
        <div className="employee-search-actions">
          <button className="employee-button employee-search-submit" type="submit">Search</button>
          <button className="employee-button" type="button" onClick={clearSearch}>Clear</button>
        </div>
      </form>

      {result.status === 'loading' && (
        <p className="employee-list-message" role="status">Loading employees...</p>
      )}

      {result.status === 'error' && (
        <div className="employee-list-message">
          <p role="alert">{result.message}</p>
          {result.canRetry && (
            <button className="employee-button" type="button" onClick={() => loadList(request.query)}>Retry</button>
          )}
        </div>
      )}

      {result.status === 'success' && (
        result.employees.length > 0
          ? <EmployeeTable employees={result.employees} />
          : (
            <p className="employee-list-message" role="status">
              {request.query ? 'No matching employees found' : 'No employees found.'}
            </p>
          )
      )}
    </main>
  )
}
