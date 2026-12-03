import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { MapPin, ShieldCheck } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import { useToast } from '../../hooks/useToast'
import { apiRequest, formatCurrency } from '../../services/api'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function CheckoutPage() {
  const { user } = useAuth()
  const { cart, promoCode, fetchCart } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [addresses, setAddresses] = useState([])
  const [restaurants, setRestaurants] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [selectedAddressId, setSelectedAddressId] = useState('new')
  const [selectedRestaurantId, setSelectedRestaurantId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cod')
  const [specialInstructions, setSpecialInstructions] = useState('')

  const [newAddress, setNewAddress] = useState({
    customer_name: user?.name || '',
    customer_phone: user?.phone || '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    postal_code: '',
    save_address: true,
    address_label: 'Home',
  })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [addrRes, restRes] = await Promise.all([
          apiRequest('/customer/addresses.php'),
          apiRequest('/menu/restaurants.php'),
        ])
        if (!active) return
        const addrList = addrRes.data.addresses || []
        const restList = restRes.data.restaurants || []
        setAddresses(addrList)
        setRestaurants(restList)

        const defAddr = addrList.find((a) => a.is_default) || addrList[0]
        if (defAddr) setSelectedAddressId(String(defAddr.id))

        const openKitchen = restList.find((r) => r.is_accepting_orders) || restList[0]
        if (openKitchen) setSelectedRestaurantId(String(openKitchen.id))
      } catch (err) {
        showToast(err.message, 'error')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => { active = false }
  }, [showToast])

  if (loading) return <LoadingSpinner label="Preparing checkout..." />

  if (cart.items.length === 0) {
    return (
      <div className="container" style={{ padding: '44px 20px' }}>
        <EmptyState
          title="Your cart is empty"
          description="Add dishes to your cart before checking out."
          action={<Link to="/menu" className="btn btn-primary">Explore Menu</Link>}
        />
      </div>
    )
  }

  const pricing = cart.pricing || {}

  const handlePlaceOrder = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {
        restaurant_id: Number(selectedRestaurantId),
        payment_method: paymentMethod,
        promo_code: promoCode || '',
        special_instructions: specialInstructions,
      }

      if (selectedAddressId !== 'new') {
        payload.address_id = Number(selectedAddressId)
      } else {
        Object.assign(payload, newAddress)
      }

      const res = await apiRequest('/customer/orders/create.php', {
        method: 'POST',
        body: payload,
      })

      await fetchCart('')
      showToast(`Order #${res.data.order.order_number} placed successfully!`, 'success')
      navigate(`/orders/${res.data.order.id}`, { replace: true })
    } catch (err) {
      showToast(err.message || 'Unable to place order', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <h1 style={{ fontSize: 38, marginBottom: 6 }}>Checkout</h1>
      <p style={{ margin: '0 0 26px', color: 'var(--ink-secondary)' }}>
        Confirm your delivery details and kitchen outlet. Final totals are verified securely by our server.
      </p>

      <form onSubmit={handlePlaceOrder} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Customer Info */}
          <div className="card card-padded">
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Customer Information</h2>
            <div style={{ fontSize: 14, color: 'var(--ink-secondary)' }}>
              <div><strong>Name:</strong> {user?.name}</div>
              <div><strong>Email:</strong> {user?.email}</div>
              <div><strong>Phone:</strong> {user?.phone}</div>
            </div>
          </div>

          {/* Kitchen Outlet */}
          <div className="card card-padded">
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Select Cloud Kitchen Outlet</h2>
            <select
              className="select"
              value={selectedRestaurantId}
              onChange={(e) => setSelectedRestaurantId(e.target.value)}
              required
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id} disabled={!r.is_accepting_orders}>
                  {r.kitchen_name} {!r.is_accepting_orders ? '(Paused)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Delivery Address */}
          <div className="card card-padded">
            <h2 style={{ fontSize: 24, marginBottom: 14 }}>
              <MapPin size={20} style={{ display: 'inline', marginRight: 6 }} />
              Delivery Address
            </h2>

            {addresses.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                {addresses.map((addr) => (
                  <label
                    key={addr.id}
                    style={{
                      display: 'flex',
                      gap: 10,
                      padding: 12,
                      borderRadius: 8,
                      border: `1.5px solid ${selectedAddressId === String(addr.id) ? 'var(--brand-primary)' : 'var(--border-warm)'}`,
                      background: selectedAddressId === String(addr.id) ? 'var(--brand-primary-soft)' : 'var(--surface-soft)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="address_choice"
                      checked={selectedAddressId === String(addr.id)}
                      onChange={() => setSelectedAddressId(String(addr.id))}
                    />
                    <div style={{ fontSize: 13.5 }}>
                      <strong>{addr.label}</strong> — {addr.recipient_name} ({addr.recipient_phone})
                      <div style={{ color: 'var(--ink-secondary)' }}>
                        {addr.address_line1}{addr.address_line2 ? `, ${addr.address_line2}` : ''}, {addr.city}, {addr.state} - {addr.postal_code}
                      </div>
                    </div>
                  </label>
                ))}

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: 10,
                    borderRadius: 8,
                    border: `1.5px solid ${selectedAddressId === 'new' ? 'var(--brand-primary)' : 'var(--border-warm)'}`,
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="radio"
                    name="address_choice"
                    checked={selectedAddressId === 'new'}
                    onChange={() => setSelectedAddressId('new')}
                  />
                  <span style={{ fontWeight: 600, fontSize: 13.5 }}>Enter a new delivery address</span>
                </label>
              </div>
            )}

            {selectedAddressId === 'new' && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field-group">
                    <label className="field-label">Recipient Name</label>
                    <input
                      className="input"
                      required
                      value={newAddress.customer_name}
                      onChange={(e) => setNewAddress((p) => ({ ...p, customer_name: e.target.value }))}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Phone Number</label>
                    <input
                      className="input"
                      required
                      value={newAddress.customer_phone}
                      onChange={(e) => setNewAddress((p) => ({ ...p, customer_phone: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Address Line 1</label>
                  <input
                    className="input"
                    required
                    placeholder="Flat / House No., Building, Street"
                    value={newAddress.address_line1}
                    onChange={(e) => setNewAddress((p) => ({ ...p, address_line1: e.target.value }))}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="field-group">
                    <label className="field-label">Area / Locality</label>
                    <input
                      className="input"
                      value={newAddress.address_line2}
                      onChange={(e) => setNewAddress((p) => ({ ...p, address_line2: e.target.value }))}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Landmark</label>
                    <input
                      className="input"
                      value={newAddress.landmark}
                      onChange={(e) => setNewAddress((p) => ({ ...p, landmark: e.target.value }))}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div className="field-group">
                    <label className="field-label">City</label>
                    <input
                      className="input"
                      required
                      value={newAddress.city}
                      onChange={(e) => setNewAddress((p) => ({ ...p, city: e.target.value }))}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">State</label>
                    <input
                      className="input"
                      required
                      value={newAddress.state}
                      onChange={(e) => setNewAddress((p) => ({ ...p, state: e.target.value }))}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">PIN Code</label>
                    <input
                      className="input"
                      required
                      value={newAddress.postal_code}
                      onChange={(e) => setNewAddress((p) => ({ ...p, postal_code: e.target.value }))}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="field-group" style={{ marginTop: 8 }}>
              <label className="field-label">Kitchen / Delivery Instructions (Optional)</label>
              <textarea
                rows={2}
                className="textarea"
                placeholder="Spice preference, gate code, or cutlery note..."
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="card card-padded">
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Payment Method</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
              {[
                { id: 'cod', label: 'Cash on Delivery' },
                { id: 'upi', label: 'UPI (Pending Verify)' },
                { id: 'card', label: 'Card (Pending Verify)' },
                { id: 'netbanking', label: 'Netbanking' },
              ].map((pm) => (
                <label
                  key={pm.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: `1.5px solid ${paymentMethod === pm.id ? 'var(--brand-primary)' : 'var(--border-warm)'}`,
                    cursor: 'pointer',
                    fontSize: 13.5,
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="radio"
                    name="payment_method"
                    checked={paymentMethod === pm.id}
                    onChange={() => setPaymentMethod(pm.id)}
                  />
                  {pm.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Order Review Summary */}
        <div className="card card-padded">
          <h2 style={{ fontSize: 26, marginBottom: 14 }}>Order Items ({cart.item_count})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 18 }}>
            {cart.items.map((item) => (
              <div key={item.menu_item_id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span>{item.name} × {item.quantity}</span>
                <strong>{formatCurrency(item.line_subtotal)}</strong>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border-warm)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span>
              <span>{formatCurrency(pricing.subtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Tax ({Number(pricing.tax_rate || 5).toFixed(0)}%)</span>
              <span>{formatCurrency(pricing.tax_amount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery Fee</span>
              <span>{pricing.delivery_fee === 0 ? 'Free' : formatCurrency(pricing.delivery_fee)}</span>
            </div>
            {pricing.discount_amount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sage)' }}>
                <span>Discount</span>
                <span>-{formatCurrency(pricing.discount_amount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 10, borderTop: '2px solid var(--ink-primary)', fontSize: 19, fontWeight: 700 }}>
              <span>Total Amount</span>
              <span style={{ color: 'var(--brand-primary)' }}>{formatCurrency(pricing.grand_total)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, fontSize: 12.5, color: 'var(--ink-muted)' }}>
            <ShieldCheck size={16} color="var(--sage)" />
            <span>Prices locked server-side at order confirmation.</span>
          </div>

          <Button type="submit" variant="primary" size="lg" loading={submitting} style={{ width: '100%', marginTop: 18 }}>
            Place Order ({formatCurrency(pricing.grand_total)})
          </Button>
        </div>
      </form>
    </div>
  )
}
