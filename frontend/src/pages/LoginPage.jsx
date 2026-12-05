import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'
import './LoginPage.css'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function LoginPage() {
  const { startSession } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const from = state?.from
  const returnTo = typeof from === 'string' && /^\/(?![/\\\s])/.test(from)
    ? from
    : '/employees'
  const [loginMethod, setLoginMethod] = useState('username')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showErrors, setShowErrors] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const pendingRequest = useRef(null)

  useEffect(() => {
    return () => pendingRequest.current?.abort()
  }, [])

  const useEmail = loginMethod === 'email'
  const identifierLabel = useEmail ? 'Email' : 'Username'
  const trimmedIdentifier = identifier.trim()
  let identifierError = ''

  if (!trimmedIdentifier) {
    identifierError = useEmail ? 'Enter your email address.' : 'Enter your username.'
  } else if (useEmail && !emailPattern.test(trimmedIdentifier)) {
    identifierError = 'Enter a valid email address.'
  }

  const passwordError = password ? '' : 'Enter your password.'
  const invalidIdentifier = showErrors && Boolean(identifierError)
  const invalidPassword = showErrors && Boolean(passwordError)

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRequest.current) return

    const isValid = !identifierError && !passwordError

    setShowErrors(!isValid)
    setFeedback('')

    if (!isValid) {
      const firstInvalidField = identifierError ? 'identifier' : 'password'
      event.currentTarget.elements.namedItem(firstInvalidField).focus()
      return
    }

    const controller = new AbortController()
    pendingRequest.current = controller
    setIsSubmitting(true)

    try {
      const response = await fetch('http://localhost:3000/api/v1/user/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [useEmail ? 'email' : 'username']: trimmedIdentifier, password }),
        signal: controller.signal,
      })
      const { message, token, user } = (await response.json().catch(() => null)) ?? {}
      if (controller.signal.aborted) return

      if (response.status === 200) {
        const sessionError = startSession(token, user)
        if (sessionError) {
          setFeedback(sessionError)
        } else {
          setPassword('')
          navigate(returnTo, { replace: true })
        }
      } else {
        setFeedback(typeof message === 'string' && message.trim()
          ? message
          : 'Unable to sign in right now. Please try again.')
      }
    } catch {
      if (!controller.signal.aborted) {
        setFeedback('Could not reach the server. Check your connection and try again.')
      }
    } finally {
      pendingRequest.current = null
      if (!controller.signal.aborted) {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <header className="login-header">
          <p>Employee Management System</p>
          <h1 id="login-title">Login</h1>
        </header>

        <form
          className="login-form"
          onChange={() => setFeedback('')}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="login-field">
            <label htmlFor="login-method">Log in with</label>
            <select
              id="login-method"
              value={loginMethod}
              onChange={(event) => setLoginMethod(event.target.value)}
              disabled={isSubmitting}
            >
              <option value="username">Username</option>
              <option value="email">Email</option>
            </select>
          </div>

          <div className="login-field">
            <label htmlFor="login-identifier">{identifierLabel}</label>
            <input
              id="login-identifier"
              name="identifier"
              type={useEmail ? 'email' : 'text'}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              readOnly={isSubmitting}
              aria-invalid={invalidIdentifier}
              aria-describedby={invalidIdentifier ? 'login-identifier-error' : undefined}
              required
            />
            {invalidIdentifier && (
              <p className="login-error" id="login-identifier-error" role="alert">
                {identifierError}
              </p>
            )}
          </div>

          <div className="login-field">
            <label htmlFor="login-password">Password</label>
            <div className="login-password-row">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                readOnly={isSubmitting}
                aria-invalid={invalidPassword}
                aria-describedby={invalidPassword ? 'login-password-error' : undefined}
                required
              />
              <button
                className="login-password-toggle"
                type="button"
                aria-controls="login-password"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide password' : 'Show password'}
              </button>
            </div>
            {invalidPassword && (
              <p className="login-error" id="login-password-error" role="alert">
                {passwordError}
              </p>
            )}
          </div>

          <button className="login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        <p className="login-feedback" role="status">{feedback}</p>

        <p className="login-signup">Need an account? <Link to="/signup">Sign up</Link></p>
      </section>
    </main>
  )
}

export default LoginPage
