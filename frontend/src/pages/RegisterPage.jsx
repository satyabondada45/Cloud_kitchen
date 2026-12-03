import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import Button from '../components/Button'

export default function RegisterPage() {
  const { register } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirm_password: '',
  })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [successMsg, setSuccessMsg] = useState('')

  const handleChange = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldErrors({})
    setSuccessMsg('')

    if (form.password !== form.confirm_password) {
      setFieldErrors({ confirm_password: 'Passwords do not match.' })
      return
    }

    setSubmitting(true)
    try {
      const res = await register(form)
      const msg = res.message || 'Account Created Successfully'
      setSuccessMsg(msg)
      showToast(msg, 'success')
      window.setTimeout(() => navigate('/login'), 1400)
    } catch (err) {
      setError(err.message || 'Registration failed.')
      if (err.errors) setFieldErrors(err.errors)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container" style={{ padding: '44px 20px', maxWidth: 520 }}>
      <div className="card card-padded">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 12,
              background: 'var(--brand-gold-soft)',
              color: '#8c5c17',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 12px',
            }}
          >
            <UserPlus size={22} />
          </div>
          <h1 style={{ fontSize: 34, marginBottom: 4 }}>Customer Registration</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)', fontSize: 14 }}>
            Create your account to order freshly prepared dishes and track live kitchen updates.
          </p>
        </div>

        {successMsg && (
          <div style={{ padding: '12px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--sage-soft)', color: 'var(--sage)', fontSize: 14, fontWeight: 600, marginBottom: 16 }}>
            {successMsg} — Redirecting to login...
          </div>
        )}

        {error && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', background: 'var(--crimson-soft)', color: 'var(--crimson)', fontSize: 13.5, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="field-group">
            <label className="field-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              required
              className="input"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              placeholder="Aarav Sharma"
            />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              className="input"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              placeholder="aarav@example.com"
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="reg-phone">Phone Number</label>
            <input
              id="reg-phone"
              type="tel"
              required
              className="input"
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+91 98801 33004"
            />
            {fieldErrors.phone && <span className="field-error">{fieldErrors.phone}</span>}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field-group">
              <label className="field-label" htmlFor="reg-pass">Password</label>
              <input
                id="reg-pass"
                type="password"
                required
                minLength={8}
                className="input"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Min 8 characters"
              />
              {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="reg-cpass">Confirm Password</label>
              <input
                id="reg-cpass"
                type="password"
                required
                minLength={8}
                className="input"
                value={form.confirm_password}
                onChange={(e) => handleChange('confirm_password', e.target.value)}
                placeholder="Repeat password"
              />
              {fieldErrors.confirm_password && <span className="field-error">{fieldErrors.confirm_password}</span>}
            </div>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} style={{ width: '100%', marginTop: 6 }}>
            Create Account
          </Button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 14, color: 'var(--ink-secondary)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--brand-primary)', fontWeight: 600 }}>
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  )
}
