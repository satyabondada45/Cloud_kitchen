import { useEffect, useState } from 'react'
import { Download, Eye, FileText, Search } from 'lucide-react'
import { apiRequest, downloadInvoicePdf, formatCurrency, formatDateTimeDisplay } from '../../services/api'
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

  const handleDownloadPdf = async (ord) => {
    try {
      const fname = await downloadInvoicePdf(ord.id, ord.order_number)
      showToast(`Downloaded ${fname}`, 'success')
    } catch (err) {
      showToast(err.message || 'Unable to download PDF invoice', 'error')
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
            <table className="data-table responsive-cards">
              <thead>
                <tr>
                  <th style={{ width: '10%' }}>Order ID</th>
                  <th style={{ width: '13%' }}>Customer</th>
                  <th style={{ width: '12%' }}>Restaurant</th>
                  <th style={{ width: '16%' }}>Items</th>
                  <th style={{ width: '9%' }}>Amount</th>
                  <th style={{ width: '9%' }}>Payment</th>
                  <th style={{ width: '10%' }}>Status</th>
                  <th style={{ width: '10%' }}>Booking / Prep</th>
                  <th style={{ width: '11%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td data-label="Order ID"><strong>#{ord.order_number}</strong></td>
                    <td data-label="Customer">
                      <div>
                        <div>{ord.customer_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ord.customer_phone}</div>
                      </div>
                    </td>
                    <td data-label="Restaurant" style={{ fontSize: 12.5 }}>{ord.kitchen_name}</td>
                    <td data-label="Items" style={{ fontSize: 12.5 }}>
                      {(ord.items || []).map((i) => `${i.item_name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td data-label="Amount"><strong>{formatCurrency(ord.grand_total)}</strong></td>
                    <td data-label="Payment"><StatusBadge status={ord.payment_status} /></td>
                    <td data-label="Status"><StatusBadge status={ord.status} /></td>
                    <td data-label="Booking / Prep" style={{ fontSize: 12 }}>
                      <div>
                        <div>{ord.order_date} {ord.order_time}</div>
                        <div style={{ color: 'var(--ink-muted)' }}>
                          Prep: {ord.estimated_prep_minutes ? `${ord.estimated_prep_minutes}m` : '—'}
                        </div>
                      </div>
                    </td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button size="sm" variant="secondary" className="btn-table" onClick={() => openOrderDetail(ord.id)}>
                          <Eye size={13} /> Inspect
                        </Button>
                        {ord.status !== 'cancelled' && ord.payment_status !== 'failed' && (
                          <>
                            <Button size="sm" variant="ghost" className="btn-table" onClick={() => openInvoice(ord.id)} title="View Invoice" aria-label={`View Invoice for ${ord.order_number}`}>
                              <FileText size={13} />
                            </Button>
                            <Button size="sm" variant="ghost" className="btn-table" onClick={() => handleDownloadPdf(ord)} title="Download Invoice PDF" aria-label={`Download PDF for ${ord.order_number}`}>
                              <Download size={13} />
                            </Button>
                          </>
                        )}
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
              <table className="data-table responsive-cards">
                <thead>
                  <tr>
                    <th style={{ width: '40%' }}>Item</th>
                    <th style={{ width: '15%' }}>Qty</th>
                    <th style={{ width: '22%' }}>Unit Price</th>
                    <th style={{ width: '23%' }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {inspectOrder.items.map((i) => (
                    <tr key={i.id}>
                      <td data-label="Item">{i.item_name}</td>
                      <td data-label="Qty">{i.quantity}</td>
                      <td data-label="Unit Price">{formatCurrency(i.unit_price)}</td>
                      <td data-label="Subtotal"><strong>{formatCurrency(i.subtotal)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 12.5, color: 'var(--ink-muted)' }}>
              <span>Created: {formatDateTimeDisplay(inspectOrder.created_at)}</span>
              {inspectOrder.status !== 'cancelled' && inspectOrder.payment_status !== 'failed' && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Button size="sm" variant="secondary" onClick={() => openInvoice(inspectOrder.id)}>
                    <FileText size={14} /> View Invoice
                  </Button>
                  <Button size="sm" variant="primary" onClick={() => handleDownloadPdf(inspectOrder)}>
                    <Download size={14} /> Download Invoice PDF
                  </Button>
                </div>
              )}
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
