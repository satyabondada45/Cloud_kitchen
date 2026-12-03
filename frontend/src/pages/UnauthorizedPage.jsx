import { Link } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

export default function UnauthorizedPage() {
  const { user } = useAuth()

  const homeByRole = user?.role === 'admin'
    ? '/admin/dashboard'
    : user?.role === 'restaurant'
      ? '/restaurant/dashboard'
      : '/'

  return (
    <div className="container" style={{ padding: '72px 20px', textAlign: 'center', maxWidth: 560 }}>
      <div className="card card-padded">
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'var(--crimson-soft)',
            color: 'var(--crimson)',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 16px',
          }}
        >
          <ShieldAlert size={30} />
        </div>
        <h1 style={{ fontSize: 38, marginBottom: 8 }}>403 Unauthorized</h1>
        <p style={{ color: 'var(--ink-secondary)', marginBottom: 24 }}>
          You do not have permission to access this area with your current role ({user?.role || 'guest'}).
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 12 }}>
          <Link to={homeByRole} className="btn btn-primary">
            Return to Your Workspace
          </Link>
          <Link to="/menu" className="btn btn-secondary">
            Browse Menu
          </Link>
        </div>
      </div>
    </div>
  )
}
