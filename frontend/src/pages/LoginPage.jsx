import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'
import { apiRequest } from '../lib/api.js'

function LoginPage() {
  const { token, role, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const session = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })

      if (!session?.token) {
        throw new Error('The server did not return an authentication token.')
      }

      if (token) {
        return (
          <Navigate
            to={role === 'doctor' || role === 'admin' ? '/doctor' : '/book'}
            replace
          />
        )
      }

      login(session)
      navigate(
        session.role === 'doctor' || session.role === 'admin'
          ? '/doctor'
          : '/book',
        {
          replace: true,
        },
      )
    } catch (requestError) {
      setError(requestError.message || 'Unable to sign in. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="login-layout">
      <div className="login-intro">
        <span className="section-kicker">YOUR HEALTH, IN GOOD HANDS</span>
        <h1>Better care starts with a booked visit.</h1>
        <p>
          Find the right specialist, choose a time that works, and keep every
          appointment in one place.
        </p>
        <div className="trust-note">
          <span className="trust-icon" aria-hidden="true">✓</span>
          <span>Simple, secure clinic scheduling</span>
        </div>
      </div>

      <div className="form-panel login-panel">
        <div className="panel-heading">
          <span className="section-kicker">WELCOME TO MEDISLOT</span>
          <h2>Sign in to continue</h2>
          <p>Use your patient, doctor, or admin account.</p>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              required
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="form-footnote">
          New to MediSlot? Your clinic administrator can create your account.
        </p>
      </div>
    </section>
  )
}

export default LoginPage
