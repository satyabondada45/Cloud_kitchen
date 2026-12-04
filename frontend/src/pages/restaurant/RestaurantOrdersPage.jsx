import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, RefreshCw, Search } from 'lucide-react'
import { apiRequest, formatCurrency, formatDateTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'started_preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
]

export default function RestaurantOrdersPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const qs = new URLSearchParams({ status, page: String(page), limit: '15' })
      if (search.trim()) qs.set('search', search.trim())
      const res = await apiRequest(`/restaurant/orders.php?${qs.toString()}`)
      setOrders(res.data.orders || [])
      setPagination(res.data.pagination || { total_pages: 1 })
    } catch (err) {
      if (!silent) showToast(err.message, 'error')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [status, search, page, showToast])

  useEffect(() => {
    let active = true
    const qs = new URLSearchParams({ status, page: String(page), limit: '15' })
    if (search.trim()) qs.set('search', search.trim())
    apiRequest(`/restaurant/orders.php?${qs.toString()}`)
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
  }, [status, search, page, showToast])

  useEffect(() => {
    const timer = window.setInterval(() => loadOrders(true), 10000)
    const onNewOrders = () => loadOrders(true)
    window.addEventListener('restaurant:new-orders', onNewOrders)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('restaurant:new-orders', onNewOrders)
    }
  }, [loadOrders])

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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 380, minWidth: 0 }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 36 }}
              placeholder="Search Order #, Customer name or phone..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
            />
          </div>
          <Button variant="secondary" size="sm" onClick={() => loadOrders(false)}>
            <RefreshCw size={14} /> Refresh
          </Button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${status === t.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setStatus(t.id)
                setPage(1)
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading kitchen orders..." />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="No orders match the selected kitchen status filter." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Amount</th>
                  <th>Prep Est.</th>
                  <th>Status</th>
                  <th>Booking Time</th>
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
                    <td style={{ fontSize: 13 }}>
                      {(ord.items || []).map((i) => `${i.item_name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td>
                      <strong>{formatCurrency(ord.grand_total)}</strong>
                      <div style={{ marginTop: 2 }}><StatusBadge status={ord.payment_status} /></div>
                    </td>
                    <td>{ord.estimated_prep_minutes ? `${ord.estimated_prep_minutes} min` : '—'}</td>
                    <td><StatusBadge status={ord.status} /></td>
                    <td style={{ fontSize: 13 }}>{formatDateTimeDisplay(`${ord.order_date} ${ord.order_time}`)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <Link to={`/restaurant/orders/${ord.id}`} className="btn btn-primary btn-sm">Manage</Link>
                        <Button variant="secondary" size="sm" onClick={() => openInvoice(ord.id)}>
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

      <InvoiceModal
        open={invoiceModal.open}
        onClose={() => setInvoiceModal({ open: false, invoice: null, order: null })}
        invoice={invoiceModal.invoice}
        order={invoiceModal.order}
      />
    </div>
  )
}
