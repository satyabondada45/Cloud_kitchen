import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapPin, Plus, Trash2, User } from 'lucide-react'
import { BRAND } from '../../config/brand'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { apiRequest } from '../../services/api'
import BrandLogo from '../../components/BrandLogo'
import Button from '../../components/Button'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function CustomerDashboardPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    label: 'Home',
    recipient_name: user?.name || '',
    recipient_phone: user?.phone || '',
    address_line1: '',
    address_line2: '',
    landmark: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    postal_code: '',
    is_default: true,
  })

  const loadAddresses = useCallback(async () => {
    try {
      const res = await apiRequest('/customer/addresses.php')
      setAddresses(res.data.addresses || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    apiRequest('/customer/addresses.php')
      .then((res) => {
        if (active) setAddresses(res.data.addresses || [])
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [showToast])

  const handleSaveAddress = async (e) => {
    e.preventDefault()
    try {
      await apiRequest('/customer/addresses.php', {
        method: 'POST',
        body: { action: 'create', ...form },
      })
      showToast('Address saved', 'success')
      setShowForm(false)
      setForm((p) => ({ ...p, address_line1: '', address_line2: '', landmark: '', postal_code: '' }))
      loadAddresses()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleSetDefault = async (id) => {
    await apiRequest('/customer/addresses.php', { method: 'POST', body: { action: 'set_default', id } })
    loadAddresses()
  }

  const handleDelete = async (id) => {
    await apiRequest('/customer/addresses.php', { method: 'POST', body: { action: 'delete', id } })
    loadAddresses()
  }

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
          <BrandLogo size={48} />
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: 'clamp(24px, 4.5vw, 36px)', marginBottom: 4 }}>Welcome, {user?.name}</h1>
            <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>Manage your {BRAND.name} profile, saved addresses, and orders.</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Link to="/menu" className="btn btn-primary">Order Food</Link>
          <Link to="/orders" className="btn btn-secondary">My Orders</Link>
        </div>
      </div>

      <div className="grid-auto-2" style={{ gap: 22 }}>
        <div className="card card-padded">
          <h2 style={{ fontSize: 24, marginBottom: 14 }}>
            <User size={20} style={{ display: 'inline', marginRight: 6 }} /> Account Profile
          </h2>
          <div className="break-anywhere" style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 14.5 }}>
            <div><strong>Name:</strong> {user?.name}</div>
            <div><strong>Email:</strong> {user?.email}</div>
            <div><strong>Phone:</strong> {user?.phone}</div>
            <div><strong>Role:</strong> Customer</div>
          </div>
        </div>

        <div className="card card-padded">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <h2 style={{ fontSize: 24, margin: 0 }}>
              <MapPin size={20} style={{ display: 'inline', marginRight: 6 }} /> Saved Addresses
            </h2>
            <Button size="sm" variant="secondary" onClick={() => setShowForm((s) => !s)}>
              <Plus size={14} /> Add Address
            </Button>
          </div>

          {showForm && (
            <form onSubmit={handleSaveAddress} style={{ marginBottom: 18, padding: 14, background: 'var(--bg-cream)', borderRadius: 10 }}>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">Label</label>
                  <input className="input" value={form.label} onChange={(e) => setForm((p) => ({ ...p, label: e.target.value }))} />
                </div>
                <div className="field-group">
                  <label className="field-label">PIN Code</label>
                  <input className="input" required value={form.postal_code} onChange={(e) => setForm((p) => ({ ...p, postal_code: e.target.value }))} />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">Address Line 1</label>
                <input className="input" required value={form.address_line1} onChange={(e) => setForm((p) => ({ ...p, address_line1: e.target.value }))} />
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">City</label>
                  <input className="input" required value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} />
                </div>
                <div className="field-group">
                  <label className="field-label">State</label>
                  <input className="input" required value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} />
                </div>
              </div>
              <Button type="submit" size="sm" variant="primary">Save Address</Button>
            </form>
          )}

          {loading ? (
            <LoadingSpinner label="Loading addresses..." />
          ) : addresses.length === 0 ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>No saved addresses yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {addresses.map((addr) => (
                <div key={addr.id} style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border-warm)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 }}>
                  <div className="break-anywhere" style={{ fontSize: 13.5, minWidth: 0, flex: '1 1 200px' }}>
                    <strong>{addr.label}</strong> {addr.is_default && <span className="badge badge-sage">Default</span>}
                    <div style={{ color: 'var(--ink-secondary)', marginTop: 4 }}>
                      {addr.address_line1}, {addr.city}, {addr.state} - {addr.postal_code}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start' }}>
                    {!addr.is_default && (
                      <Button size="sm" variant="ghost" onClick={() => handleSetDefault(addr.id)}>Set Default</Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(addr.id)} style={{ color: 'var(--crimson)' }}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
