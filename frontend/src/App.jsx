import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import AddEmployeePage from './pages/AddEmployeePage.jsx'
import EditEmployeePage from './pages/EditEmployeePage.jsx'
import EmployeeDetailsPage from './pages/EmployeeDetailsPage.jsx'
import EmployeeListPage from './pages/EmployeeListPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import StatusPage from './pages/StatusPage.jsx'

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
          <Route
            path="/employees/add"
            element={(
              <ProtectedRoute>
                <AddEmployeePage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/employees/:id"
            element={(
              <ProtectedRoute>
                <EmployeeDetailsPage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/employees/:id/edit"
            element={(
              <ProtectedRoute>
                <EditEmployeePage />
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
