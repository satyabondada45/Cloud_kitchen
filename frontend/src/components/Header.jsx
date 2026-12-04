import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChefHat, LogOut, Menu as MenuIcon, ShoppingBag, User, X } from 'lucide-react'
import { BRAND } from '../config/brand'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import BrandLogo from './BrandLogo'
import Button from './Button'

export default function Header({ onOpenCart }) {
  const { isAuthenticated, isAdmin, isRestaurant, isCustomer, logout } = useAuth()
  const { cart, setAuthPromptOpen } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  const dashboardPath = isAdmin
    ? '/admin/dashboard'
    : isRestaurant
      ? '/restaurant/dashboard'
      : '/customer/dashboard'

  const handleLogout = async () => {
    setMobileOpen(false)
    navigate('/', { replace: true })
    await logout()
  }

  const handleAboutClick = (e) => {
    e.preventDefault()
    setMobileOpen(false)
    if (location.pathname === '/') {
      document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      navigate('/#about')
    }
  }

  const handleContactClick = (e) => {
    e.preventDefault()
    setMobileOpen(false)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link to="/" className="brand-mark" onClick={() => setMobileOpen(false)}>
          <BrandLogo size={38} />
          <div className="brand-mark-text">
            <div className="brand-text-main">{BRAND.name}</div>
            <div className="brand-text-sub">Homemade Tradition</div>
          </div>
        </Link>

        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
          <NavLink to="/" end className="nav-link" onClick={() => setMobileOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/menu" className="nav-link" onClick={() => setMobileOpen(false)}>
            Our Menu
          </NavLink>
          <a href="/#about" className="nav-link" onClick={handleAboutClick}>
            About Us
          </a>
          <a href="#contact" className="nav-link" onClick={handleContactClick}>
            Contact
          </a>
          {isCustomer && (
            <NavLink to="/orders" className="nav-link" onClick={() => setMobileOpen(false)}>
              My Orders
            </NavLink>
          )}
          {(isAdmin || isRestaurant) && (
            <NavLink to={dashboardPath} className="nav-link" onClick={() => setMobileOpen(false)}>
              <ChefHat size={14} />
              <span>{isAdmin ? 'Admin Dashboard' : 'Restaurant Panel'}</span>
            </NavLink>
          )}

          <div className="mobile-only-nav">
            {isAuthenticated ? (
              <>
                {isCustomer && (
                  <Link
                    to="/customer/dashboard"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setMobileOpen(false)}
                  >
                    <User size={15} /> My Account
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={handleLogout} style={{ justifyContent: 'flex-start', color: 'var(--crimson)' }}>
                  <LogOut size={15} /> Logout
                </Button>
              </>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <Link to="/login" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => setMobileOpen(false)}>
                  Register
                </Link>
              </div>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          {(!isAuthenticated || isCustomer) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMobileOpen(false)
                if (!isCustomer) {
                  setAuthPromptOpen(true)
                  return
                }
                onOpenCart()
              }}
            >
              <ShoppingBag size={16} />
              <span>Cart</span>
              {cart.item_count > 0 && (
                <span
                  style={{
                    background: 'var(--brand-primary)',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '1px 7px',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {cart.item_count}
                </span>
              )}
            </button>
          )}

          <div className="desktop-only-auth">
            {isAuthenticated ? (
              <>
                {isCustomer && (
                  <Link to="/customer/dashboard" className="btn btn-ghost btn-sm" title="My Account">
                    <User size={15} />
                    <span>My Account</span>
                  </Link>
                )}
                <Button variant="ghost" size="sm" onClick={handleLogout} title="Logout" aria-label="Logout">
                  <LogOut size={15} />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={19} /> : <MenuIcon size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}
