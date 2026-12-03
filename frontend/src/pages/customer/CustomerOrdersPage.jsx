import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'
import { apiRequest } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import OrderCard from '../../components/OrderCard'
import Pagination from '../../components/Pagination'

export default function CustomerOrdersPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await apiRequest(`/customer/orders.php?filter=${encodeURIComponent(filter)}&page=${page}&limit=8`)
      setOrders(res.data.orders || [])
      setPagination(res.data.pagination || { total_pages: 1 })
    } catch (err) {
      if (!silent) showToast(err.message || 'Unable to load orders', 'error')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [filter, page, showToast])

  useEffect(() => {
    let active = true
    apiRequest(`/customer/orders.php?filter=${encodeURIComponent(filter)}&page=${page}&limit=8`)
      .then((res) => {
        if (!active) return
        setOrders(res.data.orders || [])
        setPagination(res.data.pagination || { total_pages: 1 })
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load orders', 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [filter, page, showToast])

  // Lightweight polling every 10s when there are active in-flight orders
  useEffect(() => {
    const hasActive = orders.some((o) => !['delivered', 'cancelled'].includes(o.status))
    if (!hasActive) return undefined
    const timer = window.setInterval(() => loadOrders(true), 10000)
    return () => window.clearInterval(timer)
  }, [orders, loadOrders])

  const openInvoice = async (orderId) => {
    try {
      const res = await apiRequest(`/invoices/order.php?order_id=${orderId}`)
      setInvoiceModal({ open: true, invoice: res.data.invoice, order: res.data.order })
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 22 }}>
        <div>
          <h1 style={{ fontSize: 38, marginBottom: 4 }}>My Orders</h1>
          <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
            Track live kitchen preparation milestones and access historical invoices.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => loadOrders(false)}>
          <RefreshCw size={14} /> Refresh Status
        </Button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
        {[
          { id: 'all', label: 'All Orders' },
          { id: 'current', label: 'Current Orders' },
          { id: 'completed', label: 'Completed' },
          { id: 'cancelled', label: 'Cancelled' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn btn-sm ${filter === t.id ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => {
              setFilter(t.id)
              setPage(1)
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner label="Loading your order history..." />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders found"
          description="When you place an order from our menu, it will appear here with live kitchen tracking."
          action={<Link to="/menu" className="btn btn-primary">Explore Menu</Link>}
        />
      ) : (
        <>
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              detailPathPrefix="/orders"
              onOpenInvoice={openInvoice}
            />
          ))}
          <Pagination page={page} totalPages={pagination.total_pages} onPageChange={setPage} />
        </>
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
