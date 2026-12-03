import { Link } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { formatCurrency, formatDateTimeDisplay } from '../services/api'
import Button from './Button'
import OrderTimeline from './OrderTimeline'
import StatusBadge from './StatusBadge'

export default function OrderCard({ order, detailPathPrefix = '/orders', onOpenInvoice = null, showTimeline = true }) {
  return (
    <div className="card card-padded" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, paddingBottom: 14, borderBottom: '1px solid #f0e8dc' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: 22 }}>Order #{order.order_number}</h3>
            <StatusBadge status={order.status} />
            <StatusBadge status={order.payment_status} />
          </div>
          <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 4 }}>
            {order.kitchen_name} · Booked: {formatDateTimeDisplay(`${order.order_date} ${order.order_time}`)}
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{formatCurrency(order.grand_total)}</div>
          <div style={{ fontSize: 12, color: 'var(--ink-muted)', textTransform: 'uppercase' }}>
            {order.payment_method}
          </div>
        </div>
      </div>

      <div style={{ padding: '12px 0', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {(order.items || []).map((item) => (
          <span
            key={item.id}
            style={{
              background: 'var(--bg-cream)',
              border: '1px solid var(--border-warm)',
              borderRadius: 'var(--radius-sm)',
              padding: '5px 10px',
              fontSize: 13,
            }}
          >
            {item.item_name} <strong>× {item.quantity}</strong>
          </span>
        ))}
      </div>

      {showTimeline && <OrderTimeline order={order} />}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 14 }}>
        {order.invoice_number && onOpenInvoice && (
          <Button variant="secondary" size="sm" onClick={() => onOpenInvoice(order.id)}>
            <FileText size={14} /> View Invoice ({order.invoice_number})
          </Button>
        )}
        <Link to={`${detailPathPrefix}/${order.id}`} className="btn btn-primary btn-sm">
          View Details
        </Link>
      </div>
    </div>
  )
}
