import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Lock } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import Button from '../components/Button'

export default function LoginPage() {
  const { login } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const loggedInUser = await login(email, password)
      showToast(`Welcome back, ${loggedInUser.name}`, 'success')

      const requestedPath = location.state?.from
      if (requestedPath && !['/login', '/register'].includes(requestedPath)) {
        navigate(requestedPath, { replace: true })
        return
      }
      if (loggedInUser.role === 'admin') {
        navigate('/admin/dashboard', { replace: true })
      } else if (loggedInUser.role === 'restaurant') {
        navigate('/restaurant/dashboard', { replace: true })
      } else {
        navigate('/menu', { replace: true })
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail)
    setPassword(demoPass)
  }

  return (
    <div className="container" style={{ padding: '48px 20px', maxWidth: 480 }}>
      <div className="card card-padded">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 12px',
            }}
          >
            <Lock size={22} />
          </div>
          <h1 style={{ fontSize: 34, marginBottom: 4 }}>Welcome Back</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 14 }}>
            Sign in to your Customer, Kitchen, or Admin account.
          </p>
        </div>

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--crimson-soft)', color: 'var(--crimson)', fontSize: 13.5, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              required
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
            />
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} style={{ width: '100%', marginTop: 6 }}>
            Sign In
          </Button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--ink-secondary)' }}>
          New customer?{' '}
          <Link to="/register" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
            Create an account
          </Link>
        </div>

        {/* Seeded Development Access Helpers */}
        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border-warm)' }}>
          <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-muted)', marginBottom: 10 }}>
            Seeded Role Accounts (Quick Fill)
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button size="sm" variant="secondary" onClick={() => fillDemo('admin@cloudkitchen.local', 'Admin@12345')}>
              Admin
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fillDemo('restaurant@cloudkitchen.local', 'Restaurant@12345')}>
              Restaurant Kitchen
            </Button>
            <Button size="sm" variant="secondary" onClick={() => fillDemo('customer@cloudkitchen.local', 'Customer@12345')}>
              Customer
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
