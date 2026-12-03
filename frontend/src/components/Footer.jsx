import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function Footer() {
  const { isAuthenticated, isCustomer } = useAuth()

  return (
    <footer className="site-footer" style={{ background: '#231a14', color: '#e6d8c5', padding: '48px 0 28px', marginTop: 64 }}>
      <div className="container">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 32, paddingBottom: 32, borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <div>
            <h3 style={{ fontSize: 24, color: '#fffdf9', marginBottom: 8 }}>Saffron &amp; Hearth</h3>
            <p style={{ fontSize: 13.5, color: '#c4b39f', margin: 0 }}>
              Artisanal cloud kitchen crafting slow-cooked heritage biryanis, tandoor classics, and fresh regional delicacies delivered hot to your door.
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Central Kitchen
            </h4>
            <p style={{ fontSize: 13.5, color: '#d7c6b3', margin: 0 }}>
              42 Residency Road, Shanthala Nagar<br />
              Bengaluru, Karnataka 560025<br />
              Phone: +91 80 4123 8900<br />
              Email: care@saffronhearth.in
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Working Hours
            </h4>
            <p style={{ fontSize: 13.5, color: '#d7c6b3', margin: 0 }}>
              Monday – Sunday<br />
              10:00 AM – 11:30 PM<br />
              Fresh batches prepared every hour
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: 13, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-gold)', marginBottom: 10 }}>
              Quick Links
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13.5 }}>
              <Link to="/menu">Browse Menu</Link>
              {!isAuthenticated && <Link to="/register">Customer Registration</Link>}
              {!isAuthenticated && <Link to="/login">Member Login</Link>}
              {isCustomer && <Link to="/orders">Track My Orders</Link>}
              <span style={{ color: '#9f8c78', fontSize: 12.5, marginTop: 4 }}>
                Terms of Service · Privacy Policy
              </span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingTop: 18, fontSize: 12.5, color: '#a89480' }}>
          <span>© {new Date().getFullYear()} Saffron &amp; Hearth Cloud Kitchen. All rights reserved.</span>
          <span>Single-Source Culinary Platform · FSSAI &amp; GST Compliant</span>
        </div>
      </div>
    </footer>
  )
}
