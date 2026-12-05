import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import EmployeeListPage from './pages/EmployeeListPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import StatusPage from './pages/StatusPage.jsx'

function SignupPage() {
  return (
    <main>
      <h1>Signup</h1>
      <Link to="/login">Log in</Link>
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
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route
            path="/employees"
            element={(
              <ProtectedRoute>
                <EmployeeListPage />
              </ProtectedRoute>
            )}
          />
          <Route path="/status" element={<StatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
