import { useEffect, useState } from 'react'
import { Eye, FileText, Search } from 'lucide-react'
import { apiRequest, formatCurrency, formatDateTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import Modal from '../../components/Modal'
import OrderTimeline from '../../components/OrderTimeline'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'order_received', label: 'Received' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'started_preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function AdminOrdersPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total_pages: 1 })
  const [loading, setLoading] = useState(true)

  const [inspectOrder, setInspectOrder] = useState(null)
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  useEffect(() => {
    let active = true
    const qs = new URLSearchParams({ status, page: String(page), limit: '15' })
    if (search.trim()) qs.set('search', search.trim())
    if (from) qs.set('from', from)
    if (to) qs.set('to', to)
    apiRequest(`/admin/orders/list.php?${qs.toString()}`)
      .then((res) => {
        if (!active) return
        setOrders(res.data.orders || [])
        setPagination(res.data.pagination || { total_pages: 1 })
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [status, search, from, to, page, showToast])

  const openOrderDetail = async (id) => {
    try {
      const res = await apiRequest(`/admin/orders/detail.php?id=${id}`)
      setInspectOrder(res.data.order)
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const openInvoice = async (orderId) => {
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

  return (
    <div>
      <div className="card card-padded" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 340, minWidth: 0 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Order #, Customer, Kitchen..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
            />
          </div>
          <input type="date" className="input" style={{ flex: '1 1 140px', maxWidth: 180 }} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1) }} />
          <input type="date" className="input" style={{ flex: '1 1 140px', maxWidth: 180 }} value={to} onChange={(e) => { setTo(e.target.value); setPage(1) }} />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`btn btn-sm ${status === f.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => { setStatus(f.id); setPage(1) }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading platform orders..." />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found for the selected period." description="Try adjusting the status or date filter." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Restaurant</th>
                  <th>Items</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Booking / Est. Prep</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>#{ord.order_number}</strong></td>
                    <td>
                      <div>{ord.customer_name}</div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ord.customer_phone}</div>
                    </td>
                    <td style={{ fontSize: 13 }}>{ord.kitchen_name}</td>
                    <td style={{ fontSize: 12.5, maxWidth: 220 }}>
                      {(ord.items || []).map((i) => `${i.item_name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td><strong>{formatCurrency(ord.grand_total)}</strong></td>
                    <td><StatusBadge status={ord.payment_status} /></td>
                    <td><StatusBadge status={ord.status} /></td>
                    <td style={{ fontSize: 12.5 }}>
                      <div>{ord.order_date} {ord.order_time}</div>
                      <div style={{ color: 'var(--ink-muted)' }}>
                        Prep: {ord.estimated_prep_minutes ? `${ord.estimated_prep_minutes}m` : '—'}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Button size="sm" variant="secondary" onClick={() => openOrderDetail(ord.id)}>
                          <Eye size={14} /> Inspect
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openInvoice(ord.id)}>
                          <FileText size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ padding: '0 16px 18px' }}>
            <Pagination page={page} totalPages={pagination.total_pages} onPageChange={setPage} />
          </div>
        </div>
      )}

      <Modal open={Boolean(inspectOrder)} onClose={() => setInspectOrder(null)} title={`Order #${inspectOrder?.order_number || ''}`} large>
        {inspectOrder && (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
              <div className="break-anywhere" style={{ minWidth: 0 }}>
                <div><strong>Customer:</strong> {inspectOrder.customer_name} ({inspectOrder.customer_phone})</div>
                <div><strong>Restaurant:</strong> {inspectOrder.kitchen_name}</div>
                <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}><strong>Address:</strong> {inspectOrder.delivery_address}</div>
              </div>
              <div>
                <StatusBadge status={inspectOrder.status} />
                <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>{formatCurrency(inspectOrder.grand_total)}</div>
              </div>
            </div>

            <OrderTimeline order={inspectOrder} />

            <h4 style={{ marginTop: 18, marginBottom: 8 }}>Line Items (Historical Price Snapshot)</h4>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Subtotal</th></tr>
                </thead>
                <tbody>
                  {inspectOrder.items.map((i) => (
                    <tr key={i.id}>
                      <td>{i.item_name}</td>
                      <td>{i.quantity}</td>
                      <td>{formatCurrency(i.unit_price)}</td>
                      <td><strong>{formatCurrency(i.subtotal)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 14, fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Created: {formatDateTimeDisplay(inspectOrder.created_at)}
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal
        open={invoiceModal.open}
        onClose={() => setInvoiceModal({ open: false, invoice: null, order: null })}
        invoice={invoiceModal.invoice}
        order={invoiceModal.order}
      />
    </div>
  )
}
