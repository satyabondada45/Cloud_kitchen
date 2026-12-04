import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, FileText, RefreshCw } from 'lucide-react'
import { useToast } from '../../hooks/useToast'
import { apiRequest, downloadInvoicePdf, formatCurrency, formatDateTimeDisplay } from '../../services/api'
import Button from '../../components/Button'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import OrderTimeline from '../../components/OrderTimeline'
import StatusBadge from '../../components/StatusBadge'

export default function CustomerOrderDetailPage() {
  const { id } = useParams()
  const { showToast } = useToast()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })
  const [downloadingPdf, setDownloadingPdf] = useState(false)

  const loadOrder = useCallback(async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const res = await apiRequest(`/customer/orders/detail.php?id=${id}`)
      setOrder(res.data.order)
      setError('')
    } catch (err) {
      if (!silent) setError(err.message || 'Order not found')
    } finally {
      if (!silent) setLoading(false)
    }
  }, [id])

  useEffect(() => {
    let active = true
    apiRequest(`/customer/orders/detail.php?id=${id}`)
      .then((res) => {
        if (!active) return
        setOrder(res.data.order)
        setError('')
      })
      .catch((err) => {
        if (active) setError(err.message || 'Order not found')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id])

  useEffect(() => {
    if (!order || ['delivered', 'cancelled'].includes(order.status)) return undefined
    const timer = window.setInterval(() => loadOrder(true), 8000)
    return () => window.clearInterval(timer)
  }, [order, loadOrder])

  if (loading) return <LoadingSpinner label="Loading order tracking..." />

  if (error || !order) {
    return (
      <div className="container" style={{ padding: '44px 20px' }}>
        <div className="card card-padded" style={{ textAlign: 'center' }}>
          <h2>Order Not Found</h2>
          <p style={{ color: 'var(--ink-secondary)' }}>{error}</p>
          <Link to="/orders" className="btn btn-primary">Back to My Orders</Link>
        </div>
      </div>
    )
  }

  const handleViewInvoice = async () => {
    try {
      const res = await apiRequest(`/invoices/order.php?order_id=${order.id}`)
      setOrder(res.data.order)
      setInvoiceModal({ open: true, invoice: res.data.invoice, order: res.data.order })
    } catch (err) {
      showToast(err.message || 'Unable to load invoice', 'error')
    }
  }

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true)
    try {
      const fname = await downloadInvoicePdf(order.id, order.order_number)
      showToast(`Downloaded ${fname}`, 'success')
    } catch (err) {
      showToast(err.message || 'Unable to download PDF invoice', 'error')
    } finally {
      setDownloadingPdf(false)
    }
  }

  const invoiceEligible = order.status !== 'cancelled' && order.payment_status !== 'failed'

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <Link to="/orders" className="btn btn-ghost btn-sm">
          <ArrowLeft size={16} /> Back to My Orders
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Button variant="secondary" size="sm" onClick={() => loadOrder(false)}>
            <RefreshCw size={14} /> Refresh
          </Button>
          {invoiceEligible && (
            <>
              <Button variant="secondary" size="sm" onClick={handleViewInvoice}>
                <FileText size={14} /> View Invoice
              </Button>
              <Button variant="primary" size="sm" loading={downloadingPdf} onClick={handleDownloadPdf}>
                <Download size={14} /> Download Invoice PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="card card-padded" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 'clamp(24px, 4.5vw, 34px)', margin: 0 }}>Order #{order.order_number}</h1>
              <StatusBadge status={order.status} />
              <StatusBadge status={order.payment_status} />
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
              Kitchen: <strong>{order.kitchen_name}</strong> · Placed: {formatDateTimeDisplay(order.created_at)}
            </div>
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--brand-primary)' }}>
              {formatCurrency(order.grand_total)}
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Payment: {String(order.payment_method).toUpperCase()}
            </div>
          </div>
        </div>

        <OrderTimeline order={order} />
      </div>

      <div className="grid-auto-2" style={{ gap: 20 }}>
        {/* Ordered Dishes */}
        <div className="card card-padded">
          <h2 style={{ fontSize: 24, marginBottom: 14 }}>Ordered Dishes (Price Snapshot)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {order.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottom: '1px solid #f0e8dc' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <img
                    src={item.display_image || '/uploads/menu/chicken-biryani.svg'}
                    alt={item.item_name}
                    style={{ width: 52, height: 40, objectFit: 'cover', borderRadius: 6 }}
                  />
                  <div>
                    <div style={{ fontWeight: 600 }}>{item.item_name}</div>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {formatCurrency(item.unit_price)} × {item.quantity}
                    </div>
                  </div>
                </div>
                <strong>{formatCurrency(item.subtotal)}</strong>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax</span><span>{formatCurrency(order.tax_amount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery Fee</span><span>{formatCurrency(order.delivery_fee)}</span></div>
            {order.discount_amount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--sage)' }}>
                <span>Discount</span><span>-{formatCurrency(order.discount_amount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1.5px solid var(--border-warm)', fontWeight: 700, fontSize: 16 }}>
              <span>Grand Total</span><span>{formatCurrency(order.grand_total)}</span>
            </div>
          </div>
        </div>

        {/* Timestamps & Status History */}
        <div className="card card-padded">
          <h2 style={{ fontSize: 24, marginBottom: 14 }}>Delivery &amp; Status History</h2>
          <div className="break-anywhere" style={{ background: 'var(--bg-cream)', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13.5 }}>
            <strong>Deliver To:</strong> {order.customer_name} ({order.customer_phone})<br />
            <span style={{ color: 'var(--ink-secondary)' }}>{order.delivery_address}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(order.status_history || []).map((h) => (
              <div key={h.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, fontSize: 13, paddingBottom: 8, borderBottom: '1px solid #f2ebe1' }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{h.note || h.new_status}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                    {h.new_status.replaceAll('_', ' ')} {h.changed_by_name ? `· by ${h.changed_by_name}` : ''}
                  </div>
                </div>
                <span style={{ color: 'var(--ink-muted)' }}>
                  {formatDateTimeDisplay(h.created_at)}
                </span>
              </div>
            ))}
          </div>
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
