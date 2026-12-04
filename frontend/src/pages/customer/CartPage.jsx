import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Minus, Plus, ShoppingBag, Tag, Trash2 } from 'lucide-react'
import { useCart } from '../../hooks/useCart'
import { formatCurrency } from '../../services/api'
import Button from '../../components/Button'
import DietaryMark from '../../components/DietaryMark'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function CartPage() {
  const { cart, loading, updateQuantity, removeItem, clearCart, applyPromo, promoCode } = useCart()
  const [promoInput, setPromoInput] = useState(promoCode || '')
  const navigate = useNavigate()

  if (loading && cart.items.length === 0) {
    return <LoadingSpinner label="Loading your cart..." />
  }

  const pricing = cart.pricing || {}

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 38, marginBottom: 4 }}>Your Cart</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Live prices verified directly from our kitchen database.
          </p>
        </div>
        {cart.items.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearCart} style={{ color: 'var(--crimson)' }}>
            <Trash2 size={15} /> Clear Cart
          </Button>
        )}
      </div>

      {cart.items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag size={26} />}
          title="Your cart is empty."
          description="Explore our menu and add something delicious."
          action={
            <Link to="/menu" className="btn btn-primary">
              Explore Menu
            </Link>
          }
        />
      ) : (
        <div className="grid-auto-2" style={{ gap: 24 }}>
          <div className="card card-padded">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {cart.items.map((item) => (
                <div
                  key={item.cart_item_id}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                    paddingBottom: 16,
                    borderBottom: '1px solid #f0e8dc',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 200px', minWidth: 0 }}>
                    <img
                      src={item.image_path || '/uploads/menu/chicken-biryani.svg'}
                      alt={item.name}
                      style={{ width: 64, height: 48, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--border-warm)', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <DietaryMark type={item.dietary_type} />
                        <strong style={{ fontSize: 16 }}>{item.name}</strong>
                      </div>
                      <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                        {formatCurrency(item.unit_price)} each · {item.prep_time_minutes} min prep
                      </div>
                      {!item.is_available && (
                        <span className="badge badge-crimson" style={{ marginTop: 4 }}>Currently Unavailable</span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid var(--border-strong)', borderRadius: 8, padding: '2px 6px' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: 4 }}
                        onClick={() => updateQuantity(item.menu_item_id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={14} />
                      </button>
                      <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 700 }}>{item.quantity}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: 4 }}
                        onClick={() => updateQuantity(item.menu_item_id, item.quantity + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <div style={{ minWidth: 68, textAlign: 'right', fontWeight: 700 }}>
                      {formatCurrency(item.line_subtotal)}
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => removeItem(item.menu_item_id)}
                      aria-label="Remove item"
                      style={{ color: 'var(--crimson)' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Summary Panel */}
          <div className="card card-padded">
            <h2 style={{ fontSize: 26, marginBottom: 14 }}>Order Summary</h2>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
              <div style={{ position: 'relative', flex: '1 1 180px', minWidth: 0 }}>
                <Tag size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                <input
                  type="text"
                  className="input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Promo (WELCOME10 or FEAST50)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
              </div>
              <Button variant="secondary" onClick={() => applyPromo(promoInput)}>
                Apply
              </Button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-secondary)' }}>Subtotal</span>
                <span>{formatCurrency(pricing.subtotal)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-secondary)' }}>Tax ({Number(pricing.tax_rate || 5).toFixed(0)}%)</span>
                <span>{formatCurrency(pricing.tax_amount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--ink-secondary)' }}>Delivery Fee</span>
                <span>{pricing.delivery_fee === 0 ? 'Free' : formatCurrency(pricing.delivery_fee)}</span>
              </div>
              {pricing.discount_amount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sage)', fontWeight: 600 }}>
                  <span>Discount ({pricing.promo_code})</span>
                  <span>-{formatCurrency(pricing.discount_amount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 12, borderTop: '2px solid var(--border-warm)', fontSize: 18, fontWeight: 700 }}>
                <span>Grand Total</span>
                <span style={{ color: 'var(--brand-primary)' }}>{formatCurrency(pricing.grand_total)}</span>
              </div>
            </div>

            {cart.has_unavailable_items && (
              <div style={{ marginTop: 14, padding: 10, borderRadius: 8, background: 'var(--crimson-soft)', color: 'var(--crimson)', fontSize: 13 }}>
                Please remove unavailable items before proceeding to checkout.
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              disabled={cart.has_unavailable_items || cart.items.length === 0}
              onClick={() => navigate('/checkout')}
              style={{ width: '100%', marginTop: 18 }}
            >
              Proceed to Checkout
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
