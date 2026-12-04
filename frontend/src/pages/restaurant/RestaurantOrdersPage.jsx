import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, FileText, RefreshCw, Search } from 'lucide-react'
import { apiRequest, downloadInvoicePdf, formatCurrency, formatDateTimeDisplay } from '../../services/api'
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
            <table className="data-table responsive-cards">
              <thead>
                <tr>
                  <th style={{ width: '11%' }}>Order #</th>
                  <th style={{ width: '14%' }}>Customer</th>
                  <th style={{ width: '19%' }}>Items</th>
                  <th style={{ width: '12%' }}>Amount</th>
                  <th style={{ width: '9%' }}>Prep Est.</th>
                  <th style={{ width: '12%' }}>Status</th>
                  <th style={{ width: '11%' }}>Booking Time</th>
                  <th style={{ width: '12%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td data-label="Order #"><strong>#{ord.order_number}</strong></td>
                    <td data-label="Customer">
                      <div>
                        <div>{ord.customer_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{ord.customer_phone}</div>
                      </div>
                    </td>
                    <td data-label="Items" style={{ fontSize: 12.5 }}>
                      {(ord.items || []).map((i) => `${i.item_name} ×${i.quantity}`).join(', ')}
                    </td>
                    <td data-label="Amount">
                      <div>
                        <strong>{formatCurrency(ord.grand_total)}</strong>
                        <div style={{ marginTop: 2 }}><StatusBadge status={ord.payment_status} /></div>
                      </div>
                    </td>
                    <td data-label="Prep Est.">{ord.estimated_prep_minutes ? `${ord.estimated_prep_minutes} min` : '—'}</td>
                    <td data-label="Status"><StatusBadge status={ord.status} /></td>
                    <td data-label="Booked" style={{ fontSize: 12.5 }}>{formatDateTimeDisplay(`${ord.order_date} ${ord.order_time}`)}</td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Link to={`/restaurant/orders/${ord.id}`} className="btn btn-primary btn-sm btn-table">Manage</Link>
                        {ord.status !== 'cancelled' && ord.payment_status !== 'failed' && (
                          <>
                            <Button variant="secondary" size="sm" className="btn-table" onClick={() => openInvoice(ord.id)} title="View Invoice" aria-label={`View Invoice for ${ord.order_number}`}>
                              <FileText size={13} />
                            </Button>
                            <Button variant="secondary" size="sm" className="btn-table" onClick={() => handleDownloadPdf(ord)} title="Download Invoice PDF" aria-label={`Download PDF for ${ord.order_number}`}>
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

      <InvoiceModal
        open={invoiceModal.open}
        onClose={() => setInvoiceModal({ open: false, invoice: null, order: null })}
        invoice={invoiceModal.invoice}
        order={invoiceModal.order}
      />
    </div>
  )
}
