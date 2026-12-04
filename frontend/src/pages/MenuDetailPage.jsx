import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Clock, Minus, Plus, ShoppingBag } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { apiRequest, formatCurrency } from '../services/api'
import Button from '../components/Button'
import DietaryMark from '../components/DietaryMark'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'

export default function MenuDetailPage() {
  const { id } = useParams()
  const { isAdmin, isRestaurant } = useAuth()
  const { addItem, updateQuantity, getItemQuantity } = useCart()

  const [item, setItem] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiRequest(`/menu/item.php?id=${encodeURIComponent(id)}`)
      .then((res) => {
        if (active) {
          setItem(res.data.item)
          setError('')
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load dish details.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  if (loading) return <LoadingSpinner label="Loading dish details..." />

  if (error || !item) {
    return (
      <div className="container" style={{ padding: '44px 20px' }}>
        <EmptyState
          title="Dish not available"
          description={error}
          action={<Link to="/menu" className="btn btn-primary">Back to Menu</Link>}
        />
      </div>
    )
  }

  const qty = getItemQuantity(item.id)
  const hideCart = isAdmin || isRestaurant

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: 980 }}>
      <Link to="/menu" className="btn btn-ghost btn-sm" style={{ marginBottom: 18 }}>
        <ArrowLeft size={16} /> Back to Menu
      </Link>

      <div className="card card-padded grid-auto-2" style={{ gap: 28, alignItems: 'center' }}>
        <img
          src={item.image_path || '/uploads/menu/chicken-biryani.svg'}
          alt={item.name}
          style={{ width: '100%', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-warm)' }}
        />

        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <DietaryMark type={item.dietary_type} showLabel />
            <span className="badge badge-neutral">{item.category_name}</span>
            {item.is_featured && <span className="badge badge-gold">House Signature</span>}
          </div>

          <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 38px)', marginBottom: 10, lineHeight: 1.1 }}>{item.name}</h1>
          <p style={{ color: 'var(--ink-secondary)', fontSize: 15.5, marginBottom: 18 }}>
            {item.description}
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18, marginBottom: 22 }}>
            <span style={{ fontSize: 28, fontWeight: 700, color: 'var(--brand-primary)' }}>
              {formatCurrency(item.price)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--ink-muted)' }}>
              <Clock size={16} /> Preparation: {item.prep_time_minutes} minutes
            </span>
          </div>

          {!hideCart && (
            !item.is_available ? (
              <span className="badge badge-crimson" style={{ fontSize: 14, padding: '8px 16px' }}>
                Currently Unavailable
              </span>
            ) : qty > 0 ? (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, border: '1px solid var(--brand-primary)', borderRadius: 8, padding: '4px 10px', background: 'var(--brand-primary-soft)' }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateQuantity(item.id, qty - 1)}>
                  <Minus size={15} />
                </button>
                <strong style={{ minWidth: 24, textAlign: 'center', color: 'var(--brand-primary)' }}>{qty}</strong>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateQuantity(item.id, qty + 1)}>
                  <Plus size={15} />
                </button>
              </div>
            ) : (
              <Button variant="primary" size="lg" onClick={() => addItem(item.id, 1)}>
                <ShoppingBag size={18} /> Add to Cart
              </Button>
            )
          )}
        </div>
      </div>
    </div>
  )
}
