import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck, Eye, Volume2, VolumeX, X } from 'lucide-react'
import { useRestaurantNotifications } from '../hooks/useRestaurantNotifications'
import { formatCurrency } from '../services/api'
import Button from './Button'

function formatItemsSummary(items = []) {
  if (!Array.isArray(items) || items.length === 0) return 'Fresh kitchen items'
  return items.map((it) => `${it.item_name} × ${it.quantity}`).join(', ')
}

export function RestaurantNotificationBell() {
  const ctx = useRestaurantNotifications()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  if (!ctx) return null

  const { unreadCount, unreadOrders, recentOrders, muted, toggleMuted, markOrderRead, markAllRead, dismissPopup } = ctx
  const listToDisplay = recentOrders.slice(0, 8)
  const unreadSet = new Set(unreadOrders.map((o) => o.id))

  const handleOpenPanel = () => {
    const next = !open
    setOpen(next)
    if (next && unreadCount > 0) {
      markAllRead()
    }
  }

  const handleViewOrder = (orderId) => {
    markOrderRead(orderId)
    dismissPopup(orderId)
    setOpen(false)
    navigate(`/restaurant/orders/${orderId}`)
  }

  return (
    <div ref={wrapRef} className="kitchen-notify-controls no-print">
      <Button
        variant="secondary"
        size="sm"
        onClick={toggleMuted}
        title={muted ? 'Unmute new order sound' : 'Mute new order sound'}
        aria-label={muted ? 'Unmute new order sound' : 'Mute new order sound'}
      >
        {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
        <span>{muted ? 'Muted' : 'Sound On'}</span>
      </Button>

      <div style={{ position: 'relative' }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm kitchen-bell-btn"
          onClick={handleOpenPanel}
          aria-label="New order notifications"
          aria-expanded={open}
        >
          <Bell size={16} />
          <span>Notifications</span>
          {unreadCount > 0 && (
            <span className="kitchen-bell-count" data-testid="kitchen-bell-count">
              {unreadCount}
            </span>
          )}
        </button>

        {open && (
          <div className="kitchen-bell-popover card" role="region" aria-label="Recent new order alerts">
            <div className="kitchen-bell-popover-head">
              <strong>Live New Orders</strong>
              {recentOrders.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#FFF8ED', padding: '4px 8px', fontSize: 12 }}
                  onClick={() => {
                    markAllRead()
                    setOpen(false)
                  }}
                >
                  <CheckCheck size={14} /> Clear Unread
                </button>
              )}
            </div>

            <div className="kitchen-bell-popover-body">
              {listToDisplay.length === 0 ? (
                <div style={{ padding: '20px 16px', textAlign: 'center', fontSize: 13, color: 'var(--ink-muted)' }}>
                  No new orders received during this session yet. Incoming orders appear here automatically.
                </div>
              ) : (
                listToDisplay.map((ord) => (
                  <div
                    key={ord.id}
                    className={`kitchen-bell-row ${unreadSet.has(ord.id) ? 'unread' : ''}`}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <strong style={{ fontSize: 13.5, color: 'var(--brand-primary)' }}>
                        Order #{ord.order_number}
                      </strong>
                      <strong style={{ fontSize: 13.5 }}>{formatCurrency(ord.grand_total)}</strong>
                    </div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                      Customer: <strong>{ord.customer_name}</strong>
                    </div>
                    <div className="break-anywhere" style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                      {formatItemsSummary(ord.items)}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                      <Button size="sm" variant="primary" onClick={() => handleViewOrder(ord.id)}>
                        <Eye size={13} /> View Order
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export function RestaurantOrderPopupStack() {
  const ctx = useRestaurantNotifications()
  const navigate = useNavigate()

  if (!ctx || ctx.activePopups.length === 0) return null

  const { activePopups, dismissPopup, markOrderRead } = ctx

  const handleViewOrder = (orderId) => {
    markOrderRead(orderId)
    dismissPopup(orderId)
    navigate(`/restaurant/orders/${orderId}`)
  }

  return (
    <div className="kitchen-popup-stack no-print" aria-live="polite" aria-label="New incoming order notifications">
      {activePopups.map((order) => (
        <div key={order.id} className="kitchen-popup-card" role="alert">
          <div className="kitchen-popup-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Bell size={16} color="var(--brand-gold)" style={{ flexShrink: 0 }} />
              <span>NEW ORDER RECEIVED!</span>
            </div>
            <button
              type="button"
              className="kitchen-popup-close"
              onClick={() => dismissPopup(order.id)}
              aria-label={`Dismiss notification for Order ${order.order_number}`}
            >
              <X size={16} />
            </button>
          </div>

          <div className="kitchen-popup-body">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, marginBottom: 6 }}>
              <strong style={{ fontSize: 16, color: 'var(--brand-primary)' }}>
                Order #{order.order_number}
              </strong>
              <strong style={{ fontSize: 16, color: 'var(--ink-primary)' }}>
                Total: {formatCurrency(order.grand_total)}
              </strong>
            </div>

            <div className="break-anywhere" style={{ fontSize: 13.5, color: 'var(--ink-primary)', marginBottom: 4 }}>
              <strong>Customer:</strong> {order.customer_name}
            </div>
            <div className="break-anywhere" style={{ fontSize: 13, color: 'var(--ink-secondary)', marginBottom: 12 }}>
              <strong>Items:</strong> {formatItemsSummary(order.items)}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' }}>
              <Button size="sm" variant="secondary" onClick={() => dismissPopup(order.id)}>
                Dismiss
              </Button>
              <Button size="sm" variant="primary" onClick={() => handleViewOrder(order.id)}>
                View Order
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
