import { Link } from 'react-router-dom'
import { Clock, Minus, Plus, ShoppingBag } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../services/api'
import Button from './Button'
import DietaryMark from './DietaryMark'

export default function MenuCard({ item, readOnly = false }) {
  const { isAdmin, isRestaurant } = useAuth()
  const { addItem, updateQuantity, getItemQuantity } = useCart()
  const qty = getItemQuantity(item.id)
  const hideCartControls = readOnly || isAdmin || isRestaurant

  return (
    <article
      className="card"
      style={{
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        opacity: item.is_available ? 1 : 0.85,
        transition: 'transform 0.18s ease, box-shadow 0.18s ease',
      }}
    >
      <Link to={`/menu/${item.id}`} style={{ position: 'relative', aspectRatio: '16 / 10', background: 'var(--bg-warm)', overflow: 'hidden', display: 'block' }}>
        <img
          src={item.image_path || '/uploads/menu/chicken-biryani.svg'}
          alt={item.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        {item.is_featured && (
          <span
            className="badge badge-gold"
            style={{ position: 'absolute', top: 12, left: 12, boxShadow: 'var(--shadow-sm)' }}
          >
            House Signature
          </span>
        )}
        {!item.is_available && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'rgba(36, 27, 21, 0.52)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <span className="badge badge-crimson" style={{ fontSize: 13, padding: '6px 14px' }}>
              Currently Unavailable
            </span>
          </div>
        )}
      </Link>

      <div style={{ padding: '18px 18px 20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <DietaryMark type={item.dietary_type} />
            <span style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {item.category_name}
            </span>
          </div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--ink-muted)' }}>
            <Clock size={13} /> {item.prep_time_minutes} min
          </span>
        </div>

        <Link to={`/menu/${item.id}`}>
          <h3 style={{ fontSize: 21, marginBottom: 6, lineHeight: 1.2 }}>{item.name}</h3>
        </Link>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', margin: '0 0 16px', flex: 1 }}>
          {item.description || 'Prepared fresh to order in our central kitchen.'}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid #f2ebe1' }}>
          <div style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink-primary)' }}>
            {formatCurrency(item.price)}
          </div>

          {!hideCartControls && (
            !item.is_available ? (
              <Button variant="secondary" size="sm" disabled>
                Unavailable
              </Button>
            ) : qty > 0 ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  border: '1px solid var(--brand-primary)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '3px 6px',
                  background: 'var(--brand-primary-soft)',
                }}
              >
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 4 }}
                  onClick={() => updateQuantity(item.id, qty - 1)}
                  aria-label="Decrease quantity"
                >
                  <Minus size={14} />
                </button>
                <span style={{ minWidth: 20, textAlign: 'center', fontWeight: 700, color: 'var(--brand-primary)' }}>
                  {qty}
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 4 }}
                  onClick={() => updateQuantity(item.id, qty + 1)}
                  aria-label="Increase quantity"
                >
                  <Plus size={14} />
                </button>
              </div>
            ) : (
              <Button variant="primary" size="sm" onClick={() => addItem(item.id, 1)}>
                <ShoppingBag size={14} /> Add to Cart
              </Button>
            )
          )}
        </div>
      </div>
    </article>
  )
}
