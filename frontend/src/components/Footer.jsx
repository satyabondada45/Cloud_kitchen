import { Link } from 'react-router-dom'
import { BRAND } from '../config/brand'
import { useAuth } from '../hooks/useAuth'
import BrandLogo from './BrandLogo'

export default function Footer() {
  const { isAuthenticated, isAdmin, isRestaurant, isCustomer } = useAuth()

  return (
    <footer
      id="contact"
      className="site-footer"
      style={{ background: '#35251F', color: '#F5E9D6', padding: '48px 0 28px', marginTop: 64 }}
    >
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
            gap: 32,
            paddingBottom: 32,
            borderBottom: '1px solid rgba(255,248,237,0.14)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
              <BrandLogo size={46} variant="light" />
              <div style={{ minWidth: 0 }}>
                <h3 style={{ fontSize: 23, color: '#FFF8ED', margin: 0 }}>{BRAND.name}</h3>
                <p style={{ fontSize: 12.5, color: '#DECBB5', margin: '2px 0 0', fontStyle: 'italic' }}>
                  {BRAND.tagline}
                </p>
              </div>
            </div>
            <p style={{ fontSize: 13.5, color: '#D3BFA8', margin: 0 }}>
              Authentic homemade meals crafted with traditional family recipes, fresh ingredients, and the warmth of home cooking.
            </p>
          </div>

          <div style={{ minWidth: 0 }}>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Kitchen Address &amp; Contact
            </h4>
            <p className="break-anywhere" style={{ fontSize: 13.5, color: '#E8D8C5', margin: 0 }}>
              {BRAND.addressLine}<br />
              Phone: {BRAND.phone}<br />
              Email: {BRAND.email}
            </p>
          </div>

          <div style={{ minWidth: 0 }}>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Kitchen Hours
            </h4>
            <p style={{ fontSize: 13.5, color: '#E8D8C5', margin: 0 }}>
              Monday – Sunday<br />
              10:00 AM – 11:30 PM<br />
              Fresh homemade batches prepared daily
            </p>
          </div>

          <div style={{ minWidth: 0 }}>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Explore
            </h4>
            <nav aria-label="Footer navigation" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13.5 }}>
              <Link to="/">Home</Link>
              <Link to="/menu">Our Menu</Link>
              <Link to="/#about">About Us</Link>
              {!isAuthenticated && <Link to="/register">Customer Registration</Link>}
              {!isAuthenticated && <Link to="/login">Member Login</Link>}
              {isCustomer && <Link to="/cart">My Cart</Link>}
              {isCustomer && <Link to="/orders">My Orders</Link>}
              {isCustomer && <Link to="/customer/dashboard">My Account</Link>}
              {isAdmin && <Link to="/admin/dashboard">Admin Dashboard</Link>}
              {isRestaurant && <Link to="/restaurant/dashboard">Restaurant Panel</Link>}
            </nav>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            paddingTop: 18,
            fontSize: 12.5,
            color: '#C7B29C',
          }}
        >
          <span>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</span>
          <span>{BRAND.tagline}</span>
        </div>
      </div>
    </footer>
  )
}
