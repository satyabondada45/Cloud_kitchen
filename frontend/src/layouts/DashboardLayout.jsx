import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Home, LogOut, Menu as MenuIcon, X } from 'lucide-react'
import { BRAND } from '../config/brand'
import { useAuth } from '../hooks/useAuth'
import BrandLogo from '../components/BrandLogo'
import Button from '../components/Button'
import { RestaurantNotificationBell, RestaurantOrderPopupStack } from '../components/RestaurantNotificationsUI'

export default function DashboardLayout({ title, subtitle, navItems = [] }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const mainRef = useRef(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  useEffect(() => {
    if (title) {
      document.title = title
    }
  }, [title])

  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0
    }
  }, [location.pathname])

  const handleLogout = async () => {
    setSidebarOpen(false)
    navigate('/login', { replace: true, state: null })
    await logout()
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar no-print">
        <div className="dashboard-mobile-bar">
          <Link to="/" onClick={() => setSidebarOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <BrandLogo size={34} variant="light" />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, fontWeight: 700, color: '#FFF8ED', lineHeight: 1.1 }}>
                {BRAND.name}
              </div>
              <div style={{ fontSize: 10.5, letterSpacing: '0.09em', textTransform: 'uppercase', color: '#C69C45' }}>
                {user?.role === 'admin' ? 'Admin Panel' : 'Restaurant Panel'}
              </div>
            </div>
          </Link>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: '#FFF8ED', borderColor: 'rgba(255,248,237,0.22)' }}
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle dashboard navigation"
            aria-expanded={sidebarOpen}
          >
            {sidebarOpen ? <X size={18} /> : <MenuIcon size={18} />}
            <span>Menu</span>
          </button>
        </div>

        <div className={`dashboard-sidebar-body ${sidebarOpen ? 'open' : ''}`}>
          <div>
            <Link
              to="/"
              className="dashboard-brand-desktop"
              style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 26, padding: '0 6px' }}
            >
              <BrandLogo size={40} variant="light" />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 19, fontWeight: 700, color: '#FFF8ED', lineHeight: 1.1 }}>
                  {BRAND.name}
                </div>
                <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#C69C45', marginTop: 2 }}>
                  {user?.role === 'admin' ? 'Admin Panel' : 'Restaurant Panel'}
                </div>
              </div>
            </Link>

            <nav aria-label="Dashboard navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="sidebar-nav-item"
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div style={{ borderTop: '1px solid rgba(255,248,237,0.12)', paddingTop: 16 }}>
            <div style={{ padding: '0 8px 12px', fontSize: 13 }}>
              <div style={{ fontWeight: 600, color: '#FFF8ED' }}>{user?.name}</div>
              <div className="break-anywhere" style={{ fontSize: 12, color: '#D3BFA8' }}>
                {user?.kitchen_name || user?.email}
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <Link to="/" className="sidebar-nav-item" onClick={() => setSidebarOpen(false)}>
                <Home size={16} />
                <span>View Website</span>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} style={{ justifyContent: 'flex-start', color: '#F3C5BF' }}>
                <LogOut size={16} />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </aside>

      <main ref={mainRef} className="dashboard-main">
        <div style={{ marginBottom: 24, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ minWidth: 0, maxWidth: '100%' }}>
            <h1 style={{ fontSize: 'clamp(24px, 4vw, 32px)', margin: 0, lineHeight: 1.15 }}>{title}</h1>
            {subtitle && (
              <p style={{ margin: '4px 0 0', color: 'var(--ink-secondary)', fontSize: 14 }}>{subtitle}</p>
            )}
          </div>
          {user?.role === 'restaurant' && <RestaurantNotificationBell />}
        </div>
        <Outlet />
      </main>
      {user?.role === 'restaurant' && <RestaurantOrderPopupStack />}
    </div>
  )
}
