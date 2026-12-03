const STATUS_CONFIG = {
  order_placed: { label: 'Order Placed', tone: 'gold' },
  order_received: { label: 'Order Received', tone: 'blue' },
  accepted: { label: 'Accepted', tone: 'blue' },
  started_preparing: { label: 'Preparing', tone: 'amber' },
  ready: { label: 'Ready', tone: 'sage' },
  out_for_delivery: { label: 'Out for Delivery', tone: 'blue' },
  delivered: { label: 'Delivered', tone: 'sage' },
  cancelled: { label: 'Cancelled', tone: 'crimson' },
  paid: { label: 'Paid', tone: 'sage' },
  pending: { label: 'Pending', tone: 'amber' },
  failed: { label: 'Failed', tone: 'crimson' },
  refunded: { label: 'Refunded', tone: 'neutral' },
  active: { label: 'Active', tone: 'sage' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  suspended: { label: 'Suspended', tone: 'crimson' },
}

export default function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || { label: String(status || 'Unknown'), tone: 'neutral' }
  return <span className={`badge badge-${cfg.tone}`}>{cfg.label}</span>
}
