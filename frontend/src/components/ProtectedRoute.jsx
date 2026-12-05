import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.js'

export default function ProtectedRoute({ children }) {
  const { session } = useAuth()
  const { pathname, search, hash } = useLocation()

  if (!session) {
    return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />
  }

  return children
}
