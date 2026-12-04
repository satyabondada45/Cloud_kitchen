import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../services/api'
import Button from './Button'

export default function CartDrawer({ open, onClose }) {
  const { cart, updateQuantity, removeItem } = useCart()
  const navigate = useNavigate()

  if (!open) return null

  const pricing = cart.pricing || {}

  return (
    <div
      className="modal-backdrop"
      style={{ justifyContent: 'flex-end', padding: 0 }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          height: '100vh',
          background: 'var(--surface)',
          borderLeft: '1px solid var(--border-warm)',
          boxShadow: 'var(--shadow-lg)',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px', borderBottom: '1px solid var(--border-warm)' }}>
          <h3 style={{ margin: 0, fontSize: 24 }}>Your Cart ({cart.item_count})</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} aria-label="Close cart drawer">
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {cart.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '48px 16px' }}>
              <ShoppingBag size={36} color="var(--brand-primary)" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: 20, margin: '0 0 6px' }}>Your cart is empty</h4>
              <p style={{ color: 'var(--ink-secondary)', fontSize: 13.5, marginBottom: 18 }}>
                Explore our freshly prepared dishes and add your favourites.
              </p>
              <Link to="/menu" className="btn btn-primary btn-sm" onClick={onClose}>
                Explore Menu
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {cart.items.map((item) => (
                <div
                  key={item.cart_item_id}
                  style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottom: '1px solid #f0e8dc' }}
                >
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 14.5 }}>{item.name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {formatCurrency(item.unit_price)} each
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 7px' }}
                      onClick={() => updateQuantity(item.menu_item_id, item.quantity - 1)}
                    >
                      <Minus size={12} />
                    </button>
                    <span style={{ fontWeight: 700, minWidth: 18, textAlign: 'center' }}>{item.quantity}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 7px' }}
                      onClick={() => updateQuantity(item.menu_item_id, item.quantity + 1)}
                    >
                      <Plus size={12} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 4, color: 'var(--crimson)' }}
                      onClick={() => removeItem(item.menu_item_id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <div style={{ padding: 20, borderTop: '1px solid var(--border-warm)', background: 'var(--bg-cream)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 14 }}>
              <span>Subtotal</span>
              <strong>{formatCurrency(pricing.subtotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14, fontSize: 16, fontWeight: 700 }}>
              <span>Estimated Total</span>
              <span style={{ color: 'var(--brand-primary)' }}>{formatCurrency(pricing.grand_total)}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              <Link to="/cart" className="btn btn-secondary" onClick={onClose}>
                View Cart
              </Link>
              <Button
                variant="primary"
                disabled={cart.has_unavailable_items}
                onClick={() => {
                  onClose()
                  navigate('/checkout')
                }}
              >
                Checkout
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
