import { Link } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function NavBar() {
  const { user, role, token, logout } = useAuth()

  return (
    <header className="site-header">
      <Link className="brand" to={token ? '/book' : '/'}>
        <span className="brand-mark" aria-hidden="true">
          M
        </span>
        <span>
          <strong>MediSlot</strong>
          <small>Care, right on time</small>
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        {token ? (
          <>
            <Link to="/book">Book a visit</Link>
            <Link to="/my-appointments">My appointments</Link>
            {(role === 'doctor' || role === 'admin') && (
              <Link to="/doctor">Doctor panel</Link>
            )}
            <span className="nav-user">{user?.name || 'Patient'}</span>
            <button className="nav-logout" type="button" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <Link className="nav-login" to="/">
            Sign in
          </Link>
        )}
      </nav>
    </header>
  )
}

export default NavBar
