import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import StatusPage from './pages/StatusPage.jsx'

function LoginPage() {
  return (
    <main>
      <h1>Login</h1>
      <Link to="/signup">Sign up</Link>
    </main>
  )
}

function SignupPage() {
  return (
    <main>
      <h1>Signup</h1>
      <Link to="/login">Log in</Link>
    </main>
  )
}

function EmployeeListPage() {
  return (
    <main>
      <h1>Employee List</h1>
    </main>
  )
}

function NotFoundPage() {
  return (
    <main>
      <h1>Page Not Found</h1>
      <Link to="/login">Go to login</Link>
    </main>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/employees" element={<EmployeeListPage />} />
        <Route path="/status" element={<StatusPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
