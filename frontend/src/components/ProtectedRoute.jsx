import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth()

  if (!token) {
    return <Navigate to="/" replace />
  }

  if (role && userRole !== role && userRole !== 'admin') {
    return <Navigate to="/my-appointments" replace />
  }

  return children
}

export default ProtectedRoute
