import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import './LoginPage.css'
import './AddEmployeePage.css'

const fields = [
  { name: 'first_name', label: 'First name', type: 'text', autoComplete: 'given-name', limit: 50 },
  { name: 'last_name', label: 'Last name', type: 'text', autoComplete: 'family-name', limit: 50 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'position', label: 'Position', type: 'text', autoComplete: 'organization-title', limit: 100 },
  { name: 'department', label: 'Department', type: 'text', limit: 100 },
  { name: 'salary', label: 'Salary', type: 'number', step: 'any' },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date' },
]

const initialValues = Object.fromEntries(fields.map(({ name }) => [name, '']))
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const pictureTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxPictureSize = 2 * 1024 * 1024
const createErrors = {
  400: 'Check the employee details and profile picture, then try again.',
  409: 'The employee details conflict with an existing record.',
  413: 'Profile picture must be 2 MiB or smaller.',
  429: 'Too many requests. Please try again later.',
  500: 'The server could not create the employee. Please try again later.',
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function validateEmployee(values) {
  const errors = {}

  for (const { name, label, limit } of fields) {
    const value = values[name].trim()

    if (!value) {
      errors[name] = `${label} is required.`
    } else if (limit && (value.length < 2 || value.length > limit)) {
      errors[name] = `${label} must contain 2 to ${limit} characters.`
    } else if (name === 'email' && !emailPattern.test(value)) {
      errors[name] = 'Enter a valid email address.'
    } else if (name === 'salary' && (!Number.isFinite(Number(value)) || Number(value) <= 0)) {
      errors[name] = 'Salary must be a positive number.'
    } else if (name === 'date_of_joining' && !isValidDate(value)) {
      errors[name] = 'Enter a valid date of joining.'
    }
  }

  return errors
}

function validatePicture(file) {
  if (!file) return ''
  if (!pictureTypes.includes(file.type)) return 'Choose a JPG, PNG, or WebP image.'
  if (file.size > maxPictureSize) return 'Profile picture must be 2 MiB or smaller.'
  return ''
}

export default function AddEmployeePage() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [picture, setPicture] = useState(null)
  const [preview, setPreview] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const pendingRequest = useRef(null)

  const pictureFileError = validatePicture(picture)
  const currentPreview = preview?.file === picture ? preview : null
  const pictureError = pictureFileError || currentPreview?.error
  const checkingPicture = Boolean(picture && !pictureError && !currentPreview)

  useEffect(() => {
    return () => pendingRequest.current?.abort()
  }, [])

  useEffect(() => {
    if (!picture || pictureFileError) return

    const url = URL.createObjectURL(picture)
    const image = new Image()
    image.onload = () => setPreview({ file: picture, url })
    image.onerror = () => setPreview({ file: picture, error: 'This image could not be opened. Choose another file.' })
    image.src = url

    return () => {
      image.onload = null
      image.onerror = null
      URL.revokeObjectURL(url)
    }
  }, [picture, pictureFileError])

  function handleChange(event) {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    setSubmitError('')

    if (Object.keys(errors).length > 0) {
      setErrors(validateEmployee(nextValues))
    }
  }

  function handlePictureChange(event) {
    setPicture(event.target.files[0] ?? null)
    setPreview(null)
    setSubmitError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (checkingPicture || pendingRequest.current) return

    const nextErrors = validateEmployee(values)
    const [firstInvalidField] = Object.keys(nextErrors)
    const invalidField = firstInvalidField || (pictureError ? 'profile_picture' : null)

    setErrors(nextErrors)
    setSubmitError('')

    if (invalidField) {
      event.currentTarget.elements.namedItem(invalidField).focus()
      return
    }

    const body = new FormData()
    for (const { name } of fields) {
      body.append(name, values[name].trim())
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

        <form className="login-form add-employee-form" onSubmit={handleSubmit} noValidate>
          {fields.map(({ label, name, type, autoComplete, step }) => (
            <div className="login-field" key={name}>
              <label htmlFor={`employee-${name}`}>{label}</label>
              <input
                id={`employee-${name}`}
                name={name}
                type={type}
                autoComplete={autoComplete}
                step={step}
                value={values[name]}
                onChange={handleChange}
                readOnly={isSubmitting}
                required
                aria-invalid={Boolean(errors[name])}
                aria-describedby={errors[name] ? `employee-${name}-error` : undefined}
              />
              {errors[name] && <p className="login-error" id={`employee-${name}-error`} role="alert">{errors[name]}</p>}
            </div>
          ))}

          <div className="login-field add-employee-picture">
            <label htmlFor="employee-profile-picture">Profile picture (optional)</label>
            <input
              id="employee-profile-picture"
              name="profile_picture"
              type="file"
              accept={pictureTypes.join(',')}
              onChange={handlePictureChange}
              disabled={isSubmitting}
              aria-invalid={Boolean(pictureError)}
              aria-describedby={pictureError ? 'employee-picture-hint employee-picture-error' : 'employee-picture-hint'}
            />
            <p id="employee-picture-hint" className="add-employee-hint">JPG, PNG, or WebP. Maximum 2 MiB.</p>
            {pictureError && <p id="employee-picture-error" className="login-error" role="alert">{pictureError}</p>}
            {checkingPicture && <p className="add-employee-hint" role="status">Checking picture...</p>}
            {currentPreview?.url && (
              <img className="add-employee-preview" src={currentPreview.url} alt="Selected profile picture preview" />
            )}
          </div>

          <div className="add-employee-actions">
            <button className="login-submit" type="submit" disabled={checkingPicture || isSubmitting}>
              {isSubmitting ? 'Creating employee...' : 'Add Employee'}
            </button>
            <Link className="add-employee-cancel" to="/employees">Cancel</Link>
          </div>
        </form>

        <p className="login-feedback" role="alert">{submitError}</p>
      </section>
    </main>
  )
}
