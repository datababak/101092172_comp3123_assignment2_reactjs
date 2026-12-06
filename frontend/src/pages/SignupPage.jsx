import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiClient } from '../api/client.js'
import './LoginPage.css'
import './SignupPage.css'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const initialValues = { username: '', email: '', password: '', confirmPassword: '' }
const signupErrors = {
  400: 'Check your registration details and try again.',
  409: 'Username or email already exists.',
  429: 'Too many requests. Please try again later.',
  500: 'The server could not create your account. Please try again later.',
}

function signupResponseMessage(status, data) {
  const message = typeof data?.message === 'string' && data.message.trim() ? data.message : ''
  if (status === 201) return `${message || 'User registered successfully'}. You can now log in.`
  return message || signupErrors[status] || 'Unable to sign up right now. Please try again.'
}

function validateSignup(values) {
  const errors = {}
  const username = values.username.trim()
  const email = values.email.trim()

  if (!username) {
    errors.username = 'Enter a username.'
  } else if (username.length < 3 || username.length > 30) {
    errors.username = 'Username must be 3–30 characters.'
  }

  if (!email) {
    errors.email = 'Enter your email address.'
  } else if (!emailPattern.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Enter a password.'
  } else if (values.password.length < 8 || values.password.length > 72) {
    errors.password = 'Password must be 8–72 characters.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords must match.'
  }

  return errors
}

function SignupField({ label, name, error, children, ...inputProps }) {
  const id = `signup-${name}`
  const input = (
    <input
      {...inputProps}
      id={id}
      name={name}
      required
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    />
  )

  return (
    <div className="login-field">
      <label htmlFor={id}>{label}</label>
      {children ? <div className="login-password-row signup-password-row">{input}{children}</div> : input}
      {error && <p id={`${id}-error`} className="login-error" role="alert">{error}</p>}
    </div>
  )
}

export default function SignupPage() {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [showPasswords, setShowPasswords] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const pendingRequest = useRef(null)
  const passwordType = showPasswords ? 'text' : 'password'

  useEffect(() => {
    return () => pendingRequest.current?.abort()
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    const nextValues = { ...values, [name]: value }
    setValues(nextValues)
    setFeedback('')

    if (Object.keys(errors).length > 0) {
      setErrors(validateSignup(nextValues))
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRequest.current) return

    const nextErrors = validateSignup(values)
    const [firstInvalidField] = Object.keys(nextErrors)
    setErrors(nextErrors)
    setFeedback('')

    if (firstInvalidField) {
      event.currentTarget.elements.namedItem(firstInvalidField).focus()
      return
    }

    const controller = new AbortController()
    const { signal } = controller
    pendingRequest.current = controller
    setIsSubmitting(true)

    try {
      const { data, status } = await apiClient.post('/api/v1/user/signup', {
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
      }, { signal })
      if (signal.aborted) return

      if (status === 201) {
        setValues(initialValues)
        setShowPasswords(false)
      }
      setFeedback(signupResponseMessage(status, data))
    } catch (error) {
      if (!signal.aborted) {
        const response = error?.response
        setFeedback(response
          ? signupResponseMessage(response.status, response.data)
          : 'Could not reach the server. Check your connection and try again.')
      }
    } finally {
      pendingRequest.current = null
      if (!signal.aborted) {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <main className="login-page signup-page">
      <section className="login-card" aria-labelledby="signup-title">
        <header className="login-header">
          <p>Employee Management System</p>
          <h1 id="signup-title">Sign Up</h1>
        </header>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <SignupField
            label="Username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={values.username}
            error={errors.username}
            onChange={handleChange}
            readOnly={isSubmitting}
          />
          <SignupField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            error={errors.email}
            onChange={handleChange}
            readOnly={isSubmitting}
          />
          <SignupField
            label="Password"
            name="password"
            type={passwordType}
            autoComplete="new-password"
            value={values.password}
            error={errors.password}
            onChange={handleChange}
            readOnly={isSubmitting}
          >
            <button
              className="login-password-toggle"
              type="button"
              aria-controls="signup-password signup-confirmPassword"
              onClick={() => setShowPasswords((visible) => !visible)}
            >
              {showPasswords ? 'Hide password' : 'Show password'}
            </button>
          </SignupField>
          <SignupField
            label="Confirm Password"
            name="confirmPassword"
            type={passwordType}
            autoComplete="new-password"
            value={values.confirmPassword}
            error={errors.confirmPassword}
            onChange={handleChange}
            readOnly={isSubmitting}
          />
          <button className="login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="login-feedback" role="status">{feedback}</p>

        <p className="login-signup">Already have an account? <Link to="/login">Log in</Link></p>
      </section>
    </main>
  )
}
