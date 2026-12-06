import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import '../pages/LoginPage.css'
import '../pages/AddEmployeePage.css'

const fields = [
  { name: 'first_name', label: 'First name', type: 'text', autoComplete: 'given-name', limit: 50 },
  { name: 'last_name', label: 'Last name', type: 'text', autoComplete: 'family-name', limit: 50 },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'position', label: 'Position', type: 'text', autoComplete: 'organization-title', limit: 100 },
  { name: 'department', label: 'Department', type: 'text', limit: 100 },
  { name: 'salary', label: 'Salary', type: 'number', step: 'any' },
  { name: 'date_of_joining', label: 'Date of joining', type: 'date' },
]

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const pictureTypes = ['image/jpeg', 'image/png', 'image/webp']
const maxPictureSize = 2 * 1024 * 1024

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

function getInitialValues(employee) {
  const joiningDate = new Date(employee?.date_of_joining ?? NaN)
  const dateValue = Number.isNaN(joiningDate.getTime()) ? '' : joiningDate.toISOString().slice(0, 10)

  return Object.fromEntries(fields.map(({ name }) => [
    name,
    name === 'date_of_joining' ? dateValue : String(employee?.[name] ?? ''),
  ]))
}

export default function EmployeeForm({
  employee,
  onSubmit,
  onChange,
  submitLabel,
  cancelTo,
  isSubmitting = false,
  currentPicture,
}) {
  const [values, setValues] = useState(() => getInitialValues(employee))
  const [errors, setErrors] = useState({})
  const [picture, setPicture] = useState(null)
  const [preview, setPreview] = useState(null)
  const pictureInput = useRef(null)

  const pictureFileError = validatePicture(picture)
  const currentPreview = preview?.file === picture ? preview : null
  const pictureError = pictureFileError || currentPreview?.error
  const checkingPicture = Boolean(picture && !pictureError && !currentPreview)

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
    onChange()

    if (Object.keys(errors).length > 0) {
      setErrors(validateEmployee(nextValues))
    }
  }

  function selectPicture(file) {
    setPicture(file)
    setPreview(null)
    onChange()
  }

  function clearPicture() {
    pictureInput.current.value = ''
    pictureInput.current.focus()
    selectPicture(null)
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (checkingPicture || isSubmitting) return

    const nextErrors = validateEmployee(values)
    const [firstInvalidField] = Object.keys(nextErrors)
    const invalidField = firstInvalidField || (pictureError ? 'profile_picture' : null)

    setErrors(nextErrors)
    onChange()

    if (invalidField) {
      event.currentTarget.elements.namedItem(invalidField).focus()
      return
    }

    onSubmit(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()])), picture)
  }

  return (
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
        {currentPicture}
        <label htmlFor="employee-profile-picture">
          {employee ? 'Replacement profile picture (optional)' : 'Profile picture (optional)'}
        </label>
        <input
          ref={pictureInput}
          id="employee-profile-picture"
          name="profile_picture"
          type="file"
          accept={pictureTypes.join(',')}
          onChange={(event) => selectPicture(event.target.files[0] ?? null)}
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
        {employee && picture && (
          <button className="employee-form-clear-picture" type="button" onClick={clearPicture} disabled={isSubmitting}>
            Clear replacement
          </button>
        )}
      </div>

      <div className="add-employee-actions">
        <button className="login-submit" type="submit" disabled={checkingPicture || isSubmitting}>
          {submitLabel}
        </button>
        <Link className="add-employee-cancel" to={cancelTo}>Cancel</Link>
      </div>
    </form>
  )
}
