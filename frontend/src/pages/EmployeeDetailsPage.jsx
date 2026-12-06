import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import DeleteEmployeeAction from '../components/DeleteEmployeeAction.jsx'
import EmployeeAvatar from '../components/EmployeeAvatar.jsx'
import { formatJoiningDate, formatSalary } from '../employees.js'
import useEmployee from '../useEmployee.js'
import './EmployeeListPage.css'
import './EmployeeDetailsPage.css'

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

function EmployeeDetailsRequest({ id }) {
  const heading = useRef(null)
  const result = useEmployee(id)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <main className="employee-details-page">
      <header className="employee-details-header">
        <h1 ref={heading} tabIndex={-1}>Employee Details</h1>
        <div className="employee-header-actions">
          {result.status === 'success' && (
            <Link
              className="employee-button employee-button-link"
              to={`/employees/${encodeURIComponent(id)}/edit`}
            >
              Edit
            </Link>
          )}
          {result.status === 'success' && <DeleteEmployeeAction employee={result.employee} />}
          <Link className="employee-button employee-button-link" to="/employees">Back to Employees</Link>
        </div>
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
  return <EmployeeDetailsRequest key={id} id={id} />
}
