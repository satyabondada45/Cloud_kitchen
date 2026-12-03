import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Flame, Home, LogOut } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import Button from '../components/Button'

export default function DashboardLayout({ title, subtitle, navItems = [] }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar no-print">
        <div>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 26, padding: '0 6px' }}>
            <div className="brand-emblem">
              <Flame size={20} />
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 19, fontWeight: 700, color: '#fff' }}>
                Saffron &amp; Hearth
              </div>
              <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#c4b39f' }}>
                {user?.role === 'admin' ? 'Admin Control' : 'Kitchen Portal'}
              </div>
            </div>
          </Link>

          <nav>
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className="sidebar-nav-item">
                {item.icon}
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 16 }}>
          <div style={{ padding: '0 8px 12px', fontSize: 13 }}>
            <div style={{ fontWeight: 600, color: '#fff' }}>{user?.name}</div>
            <div style={{ fontSize: 12, color: '#b7a48f' }}>
              {user?.kitchen_name || user?.email}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <Link to="/" className="sidebar-nav-item">
              <Home size={16} />
              <span>View Storefront</span>
            </Link>
            <Button variant="ghost" size="sm" onClick={handleLogout} style={{ justifyContent: 'flex-start', color: '#e6b8b8' }}>
              <LogOut size={16} />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </aside>

      <main className="dashboard-main">
        <div style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 32, margin: 0, lineHeight: 1.1 }}>{title}</h1>
            {subtitle && (
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)', fontSize: 14 }}>{subtitle}</p>
            )}
          </div>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
