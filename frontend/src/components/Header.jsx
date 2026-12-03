import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { ChefHat, Flame, LogOut, Menu as MenuIcon, ShoppingBag, User, X } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import Button from './Button'

export default function Header({ onOpenCart }) {
  const { user, isAuthenticated, isAdmin, isRestaurant, isCustomer, logout } = useAuth()
  const { cart, setAuthPromptOpen } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const dashboardPath = isAdmin
    ? '/admin/dashboard'
    : isRestaurant
      ? '/restaurant/dashboard'
      : '/customer/dashboard'

  const handleLogout = async () => {
    await logout()
    setMobileOpen(false)
    navigate('/')
  }

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link to="/" className="brand-mark" onClick={() => setMobileOpen(false)}>
          <div className="brand-emblem">
            <Flame size={21} strokeWidth={2} />
          </div>
          <div>
            <div className="brand-text-main">Saffron &amp; Hearth</div>
            <div className="brand-text-sub">Cloud Kitchen</div>
          </div>
        </Link>

        <nav className={`nav-links ${mobileOpen ? 'open' : ''}`}>
          <NavLink to="/" end className="nav-link" onClick={() => setMobileOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/menu" className="nav-link" onClick={() => setMobileOpen(false)}>
            Explore Menu
          </NavLink>
          {isCustomer && (
            <>
              <NavLink to="/orders" className="nav-link" onClick={() => setMobileOpen(false)}>
                My Orders
              </NavLink>
              <NavLink to="/profile" className="nav-link" onClick={() => setMobileOpen(false)}>
                Profile
              </NavLink>
            </>
          )}
          {(isAdmin || isRestaurant) && (
            <NavLink to={dashboardPath} className="nav-link" onClick={() => setMobileOpen(false)}>
              <ChefHat size={14} style={{ display: 'inline', marginRight: 4 }} />
              {isAdmin ? 'Admin Console' : 'Kitchen Portal'}
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {(!isAuthenticated || isCustomer) && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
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

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link to={dashboardPath} className="btn btn-ghost btn-sm" title="Dashboard">
                <User size={15} />
                <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {user.name.split(' ')[0]}
                </span>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} title="Logout">
                <LogOut size={15} />
              </Button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
            </div>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm mobile-menu-toggle"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation"
          >
            {mobileOpen ? <X size={19} /> : <MenuIcon size={19} />}
          </button>
        </div>
      </div>
    </header>
  )
}
