import { Check, Clock } from 'lucide-react'
import { formatTimeDisplay } from '../services/api'

const STEPS = [
  { key: 'order_placed', label: 'Order Placed' },
  { key: 'order_received', label: 'Order Received' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'started_preparing', label: 'Started Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
]

export default function OrderTimeline({ order }) {
  if (!order) return null

  if (order.status === 'cancelled') {
    return (
      <div style={{ padding: 14, borderRadius: 'var(--radius-sm)', background: 'var(--crimson-soft)', color: 'var(--crimson)', marginTop: 12 }}>
        <strong>Order Cancelled</strong>
        {order.cancellation_reason && (
          <div style={{ fontSize: 13, marginTop: 4 }}>Reason: {order.cancellation_reason}</div>
        )}
      </div>
    )
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status)

  return (
    <div>
      <div className="order-steps-track">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentIdx || order.status === 'delivered'
          const isCurrent = idx === currentIdx && order.status !== 'delivered'
          return (
            <div
              key={step.key}
              className={`order-step-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
            >
              <div className="order-step-circle">
                {isDone ? <Check size={15} /> : idx + 1}
              </div>
              <span className="order-step-label">{step.label}</span>
            </div>
          )
        })}
      </div>

      {(order.estimated_prep_minutes || order.estimated_ready_at) && order.status !== 'delivered' && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 18,
            padding: '12px 16px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--brand-gold-soft)',
            border: '1px solid #ebd7b3',
            fontSize: 13.5,
          }}
        >
          {order.estimated_prep_minutes && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Clock size={15} color="#8c5c17" />
              <strong>Estimated Preparation:</strong> {order.estimated_prep_minutes} minutes
            </span>
          )}
          {order.estimated_ready_at && (
            <span>
              <strong>Estimated Ready By:</strong> {formatTimeDisplay(order.estimated_ready_at)}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
