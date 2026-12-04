import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Clock, FileText, Power, RefreshCw, UtensilsCrossed } from 'lucide-react'
import { apiRequest, formatCurrency, formatTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'

export default function RestaurantDashboardPage() {
  const { showToast } = useToast()
  const [dashboard, setDashboard] = useState(null)
  const [liveOrders, setLiveOrders] = useState([])
  const [centralMenu, setCentralMenu] = useState([])
  const [loading, setLoading] = useState(true)
  const [prepInputs, setPrepInputs] = useState({})
  const [busyOrderId, setBusyOrderId] = useState(null)
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const [dashRes, ordRes, menuRes] = await Promise.all([
        apiRequest('/restaurant/dashboard.php'),
        apiRequest('/restaurant/orders.php?status=active&limit=12'),
        apiRequest('/menu/items.php'),
      ])
      setDashboard(dashRes.data)
      setLiveOrders(ordRes.data.orders || [])
      setCentralMenu((menuRes.data.items || []).slice(0, 6))
    } catch (err) {
      if (!silent) showToast(err.message, 'error')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/restaurant/dashboard.php'),
      apiRequest('/restaurant/orders.php?status=active&limit=12'),
      apiRequest('/menu/items.php'),
    ])
      .then(([dashRes, ordRes, menuRes]) => {
        if (!active) return
        setDashboard(dashRes.data)
        setLiveOrders(ordRes.data.orders || [])
        setCentralMenu((menuRes.data.items || []).slice(0, 6))
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [showToast])

  // Lightweight polling every 8 seconds + instant sync when real-time notification detects a new order
  useEffect(() => {
    const timer = window.setInterval(() => loadData(true), 8000)
    const onNewOrders = () => loadData(true)
    window.addEventListener('restaurant:new-orders', onNewOrders)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('restaurant:new-orders', onNewOrders)
    }
  }, [loadData])

  const handleToggleAvailability = async () => {
    if (!dashboard?.restaurant) return
    try {
      const next = !dashboard.restaurant.is_accepting_orders
      const res = await apiRequest('/restaurant/toggle-availability.php', {
        method: 'POST',
        body: { is_accepting_orders: next },
      })
      showToast(res.message, 'success')
      loadData(true)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const updateOrderStatus = async (orderId, nextStatus, extra = {}) => {
    setBusyOrderId(orderId)
    try {
      const res = await apiRequest('/restaurant/orders/status.php', {
        method: 'POST',
        body: { order_id: orderId, status: nextStatus, ...extra },
      })
      showToast(res.message, 'success')
      await loadData(true)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusyOrderId(null)
    }
  }

  const handleGenerateInvoice = async (orderId) => {
    try {
      const res = await apiRequest('/invoices/generate.php', {
        method: 'POST',
        body: { order_id: orderId },
      })
      setInvoiceModal({ open: true, invoice: res.data.invoice, order: res.data.order })
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  if (loading) return <LoadingSpinner label="Loading kitchen control center..." />

  const stats = dashboard?.stats || {}
  const restaurant = dashboard?.restaurant || {}

  const statCards = [
    { label: 'New Orders', value: stats.new_orders || 0, tone: 'var(--brand-primary)' },
    { label: 'Accepted', value: stats.accepted_orders || 0, tone: 'var(--slate-blue)' },
    { label: 'Preparing', value: stats.preparing_orders || 0, tone: 'var(--amber)' },
    { label: 'Ready', value: stats.ready_orders || 0, tone: 'var(--sage)' },
    { label: 'Out for Delivery', value: stats.out_for_delivery_orders || 0, tone: 'var(--slate-blue)' },
    { label: 'Delivered', value: stats.delivered_orders || 0, tone: 'var(--sage)' },
    { label: 'Cancelled', value: stats.cancelled_orders || 0, tone: 'var(--crimson)' },
    { label: "Today's Revenue", value: formatCurrency(stats.today_revenue || 0), tone: 'var(--brand-primary)' },
  ]

  return (
    <div>
      {/* Kitchen Header Control Bar */}
      <div className="card card-padded" style={{ marginBottom: 22, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 'clamp(21px, 3.5vw, 26px)' }}>{restaurant.kitchen_name}</h2>
            <span className={`badge ${restaurant.is_accepting_orders ? 'badge-sage' : 'badge-crimson'}`}>
              {restaurant.is_accepting_orders ? 'Accepting Orders' : 'Paused'}
            </span>
          </div>
          <div className="break-anywhere" style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
            {restaurant.address} · {restaurant.contact_phone}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button variant="secondary" size="sm" onClick={() => loadData(false)}>
            <RefreshCw size={14} /> Refresh Board
          </Button>
          <Button
            variant={restaurant.is_accepting_orders ? 'danger' : 'success'}
            size="sm"
            onClick={handleToggleAvailability}
          >
            <Power size={14} /> {restaurant.is_accepting_orders ? 'Pause Kitchen' : 'Resume Kitchen'}
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="stats-grid" style={{ marginBottom: 28 }}>
        {statCards.map((c) => (
          <div key={c.label} className="card card-padded" style={{ padding: '16px 18px' }}>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {c.label}
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: c.tone, marginTop: 4 }}>
              {c.value}
            </div>
          </div>
        ))}
      </div>

      {/* Active Kitchen Queue */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <h2 style={{ fontSize: 'clamp(22px, 3.8vw, 28px)', margin: 0 }}>Active Kitchen Queue</h2>
        <Link to="/restaurant/orders" className="btn btn-secondary btn-sm">View All Orders</Link>
      </div>

      {liveOrders.length === 0 ? (
        <EmptyState
          title="No new orders at the moment."
          description="Incoming customer orders will appear here automatically every few seconds."
        />
      ) : (
        <div className="grid-tickets" style={{ marginBottom: 32 }}>
          {liveOrders.map((order) => {
            const prepVal = prepInputs[order.id] ?? (order.estimated_prep_minutes || 25)
            const isBusy = busyOrderId === order.id

            return (
              <div key={order.id} className="card card-padded" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--brand-primary)' }}>
                      {order.status === 'order_placed' ? 'NEW ORDER' : 'ACTIVE TICKET'}
                    </div>
                    <h3 style={{ margin: '2px 0', fontSize: 23 }}>#{order.order_number}</h3>
                    <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
                      {order.customer_name} · Booking: {order.order_time}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <StatusBadge status={order.status} />
                    <div style={{ fontWeight: 700, fontSize: 17, marginTop: 6 }}>
                      {formatCurrency(order.grand_total)}
                    </div>
                  </div>
                </div>

                <div style={{ background: 'var(--bg-cream)', padding: 12, borderRadius: 8, fontSize: 13.5 }}>
                  {(order.items || []).map((item) => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                      <span>{item.item_name} × {item.quantity}</span>
                      <strong>{formatCurrency(item.subtotal)}</strong>
                    </div>
                  ))}
                  {order.special_instructions && (
                    <div style={{ marginTop: 8, paddingTop: 6, borderTop: '1px dashed var(--border-strong)', color: 'var(--brand-primary)', fontSize: 12.5 }}>
                      Note: {order.special_instructions}
                    </div>
                  )}
                </div>

                {order.estimated_ready_at && (
                  <div style={{ fontSize: 13, color: 'var(--ink-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} /> Prep: <strong>{order.estimated_prep_minutes} min</strong> · Ready by <strong>{formatTimeDisplay(order.estimated_ready_at)}</strong>
                  </div>
                )}

                {/* Lifecycle Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 'auto', paddingTop: 8, borderTop: '1px solid #f0e8dc' }}>
                  {order.status === 'order_placed' && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Button size="sm" variant="secondary" loading={isBusy} onClick={() => updateOrderStatus(order.id, 'order_received')}>
                        Order Received
                      </Button>
                      <Button size="sm" variant="primary" loading={isBusy} onClick={() => updateOrderStatus(order.id, 'accepted', { estimated_prep_minutes: Number(prepVal) })}>
                        Accept Order
                      </Button>
                    </div>
                  )}

                  {order.status === 'order_received' && (
                    <Button size="sm" variant="primary" loading={isBusy} onClick={() => updateOrderStatus(order.id, 'accepted', { estimated_prep_minutes: Number(prepVal) })}>
                      Accept Order
                    </Button>
                  )}

                  {(order.status === 'accepted' || order.status === 'started_preparing') && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <label style={{ fontSize: 12.5, fontWeight: 600 }}>Prep (min):</label>
                      <input
                        type="number"
                        min={1}
                        max={180}
                        className="input"
                        style={{ width: 78, padding: '6px 8px' }}
                        value={prepVal}
                        onChange={(e) => setPrepInputs((p) => ({ ...p, [order.id]: e.target.value }))}
                      />
                      {order.status === 'accepted' ? (
                        <Button
                          size="sm"
                          variant="primary"
                          loading={isBusy}
                          onClick={() => updateOrderStatus(order.id, 'started_preparing', { estimated_prep_minutes: Number(prepVal) })}
                        >
                          Start Preparing
                        </Button>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={isBusy}
                            onClick={() => updateOrderStatus(order.id, 'started_preparing', { action: 'set_prep_time', estimated_prep_minutes: Number(prepVal) })}
                          >
                            Set Time
                          </Button>
                          <Button
                            size="sm"
                            variant="success"
                            loading={isBusy}
                            onClick={() => updateOrderStatus(order.id, 'ready')}
                          >
                            Mark Ready
                          </Button>
                        </>
                      )}
                    </div>
                  )}

                  {order.status === 'ready' && (
                    <Button size="sm" variant="primary" loading={isBusy} onClick={() => updateOrderStatus(order.id, 'out_for_delivery')}>
                      Out for Delivery
                    </Button>
                  )}

                  {order.status === 'out_for_delivery' && (
                    <Button
                      size="sm"
                      variant="success"
                      loading={isBusy}
                      onClick={() => updateOrderStatus(order.id, 'delivered', { mark_paid: order.payment_method === 'cod' })}
                    >
                      Mark Delivered
                    </Button>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <Link to={`/restaurant/orders/${order.id}`} style={{ fontSize: 13, fontWeight: 600, color: 'var(--brand-primary)' }}>
                      Inspect Ticket →
                    </Link>
                    <Button size="sm" variant="ghost" onClick={() => handleGenerateInvoice(order.id)}>
                      <FileText size={14} /> Invoice
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Read-only Centralized Menu Reference (Always reflects Admin's latest DB values) */}
      <div className="card card-padded">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <UtensilsCrossed size={19} color="var(--brand-primary)" />
          <h3 style={{ margin: 0, fontSize: 22 }}>Centralized Menu Snapshot (Admin-Controlled)</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table responsive-cards">
            <thead>
              <tr>
                <th style={{ width: '34%' }}>Dish</th>
                <th style={{ width: '22%' }}>Category</th>
                <th style={{ width: '14%' }}>Current Price</th>
                <th style={{ width: '14%' }}>Prep Time</th>
                <th style={{ width: '16%' }}>Availability</th>
              </tr>
            </thead>
            <tbody>
              {centralMenu.map((item) => (
                <tr key={item.id}>
                  <td data-label="Dish">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={item.image_path || '/uploads/menu/chicken-biryani.svg'}
                        alt={item.name}
                        style={{ width: 42, height: 32, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                      />
                      <strong>{item.name}</strong>
                    </div>
                  </td>
                  <td data-label="Category">{item.category_name}</td>
                  <td data-label="Price"><strong>{formatCurrency(item.price)}</strong></td>
                  <td data-label="Prep Time">{item.prep_time_minutes} min</td>
                  <td data-label="Availability">
                    <span className={`badge ${item.is_available ? 'badge-sage' : 'badge-crimson'}`}>
                      {item.is_available ? 'Available' : 'Unavailable'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <InvoiceModal
        open={invoiceModal.open}
        onClose={() => setInvoiceModal({ open: false, invoice: null, order: null })}
        invoice={invoiceModal.invoice}
        order={invoiceModal.order}
      />
    </div>
  )
}
