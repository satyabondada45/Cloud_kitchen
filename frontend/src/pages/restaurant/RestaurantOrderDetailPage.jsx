import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Download, FileText } from 'lucide-react'
import { apiRequest, downloadInvoicePdf, formatCurrency, formatDateTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import OrderTimeline from '../../components/OrderTimeline'
import StatusBadge from '../../components/StatusBadge'

export default function RestaurantOrderDetailPage() {
  const { id } = useParams()
  const { showToast } = useToast()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [prepMinutes, setPrepMinutes] = useState(25)
  const [cancelReason, setCancelReason] = useState('')
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  useEffect(() => {
    let active = true
    apiRequest(`/restaurant/orders/detail.php?id=${id}`)
      .then((res) => {
        if (!active) return
        setOrder(res.data.order)
        if (res.data.order.estimated_prep_minutes) {
          setPrepMinutes(res.data.order.estimated_prep_minutes)
        }
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [id, showToast])

  const sendAction = async (payload) => {
    setBusy(true)
    try {
      const res = await apiRequest('/restaurant/orders/status.php', {
        method: 'POST',
        body: { order_id: Number(id), ...payload },
      })
      setOrder(res.data.order)
      showToast(res.message, 'success')
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  const handleInvoice = async () => {
    try {
      const res = await apiRequest('/invoices/generate.php', {
        method: 'POST',
        body: { order_id: Number(id) },
      })
      setOrder(res.data.order)
      setInvoiceModal({ open: true, invoice: res.data.invoice, order: res.data.order })
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleDownloadPdf = async () => {
    if (!order) return
    try {
      const fname = await downloadInvoicePdf(order.id, order.order_number)
      showToast(`Downloaded ${fname}`, 'success')
    } catch (err) {
      showToast(err.message || 'Unable to download PDF invoice', 'error')
    }
  }

  if (loading) return <LoadingSpinner label="Loading order ticket..." />
  if (!order) return <div className="card card-padded">Order not found.</div>

  const invoiceEligible = order.status !== 'cancelled' && order.payment_status !== 'failed'

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 18 }}>
        <Link to="/restaurant/orders" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to Orders
        </Link>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {order.payment_status === 'pending' && order.status !== 'cancelled' && (
            <Button variant="secondary" size="sm" loading={busy} onClick={() => sendAction({ action: 'mark_paid' })}>
              <CheckCircle2 size={15} /> Confirm Payment Paid
            </Button>
          )}
          {invoiceEligible && (
            <>
              <Button variant="secondary" size="sm" onClick={handleInvoice}>
                <FileText size={15} /> View Invoice
              </Button>
              <Button variant="primary" size="sm" onClick={handleDownloadPdf}>
                <Download size={15} /> Download Invoice PDF
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="card card-padded" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: 30, margin: 0 }}>Order #{order.order_number}</h2>
              <StatusBadge status={order.status} />
              <StatusBadge status={order.payment_status} />
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
              Customer: <strong>{order.customer_name}</strong> ({order.customer_phone}) · Booked: {formatDateTimeDisplay(`${order.order_date} ${order.order_time}`)}
            </div>
          </div>
          <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--brand-primary)' }}>
            {formatCurrency(order.grand_total)}
          </div>
        </div>

        <OrderTimeline order={order} />

        {/* Kitchen Action Controls */}
        {!['delivered', 'cancelled'].includes(order.status) && (
          <div style={{ marginTop: 18, paddingTop: 16, borderTop: '1px solid var(--border-warm)', display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            {['order_placed', 'order_received', 'accepted', 'started_preparing'].includes(order.status) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <label style={{ fontSize: 13, fontWeight: 600 }}>Estimated Prep Time (mins):</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  className="input"
                  style={{ width: 88 }}
                  value={prepMinutes}
                  onChange={(e) => setPrepMinutes(Number(e.target.value))}
                />
              </div>
            )}

            {order.status === 'order_placed' && (
              <>
                <Button variant="secondary" loading={busy} onClick={() => sendAction({ status: 'order_received' })}>
                  Order Received
                </Button>
                <Button variant="primary" loading={busy} onClick={() => sendAction({ status: 'accepted', estimated_prep_minutes: prepMinutes })}>
                  Accept Order
                </Button>
              </>
            )}

            {order.status === 'order_received' && (
              <Button variant="primary" loading={busy} onClick={() => sendAction({ status: 'accepted', estimated_prep_minutes: prepMinutes })}>
                Accept Order
              </Button>
            )}

            {order.status === 'accepted' && (
              <>
                <Button variant="secondary" loading={busy} onClick={() => sendAction({ action: 'set_prep_time', estimated_prep_minutes: prepMinutes })}>
                  Update Prep Time
                </Button>
                <Button variant="primary" loading={busy} onClick={() => sendAction({ status: 'started_preparing', estimated_prep_minutes: prepMinutes })}>
                  Start Preparing
                </Button>
              </>
            )}

            {order.status === 'started_preparing' && (
              <>
                <Button variant="secondary" loading={busy} onClick={() => sendAction({ action: 'set_prep_time', estimated_prep_minutes: prepMinutes })}>
                  Update Prep Time
                </Button>
                <Button variant="success" loading={busy} onClick={() => sendAction({ status: 'ready' })}>
                  Mark Ready
                </Button>
              </>
            )}

            {order.status === 'ready' && (
              <Button variant="primary" loading={busy} onClick={() => sendAction({ status: 'out_for_delivery' })}>
                Out for Delivery
              </Button>
            )}

            {order.status === 'out_for_delivery' && (
              <Button variant="success" loading={busy} onClick={() => sendAction({ status: 'delivered', mark_paid: order.payment_method === 'cod' })}>
                Mark Delivered
              </Button>
            )}

            {['order_placed', 'order_received', 'accepted', 'started_preparing'].includes(order.status) && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginLeft: 'auto', alignItems: 'center', maxWidth: '100%' }}>
                <input
                  className="input"
                  style={{ flex: '1 1 170px', maxWidth: 220 }}
                  placeholder="Cancellation reason..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                />
                <Button
                  variant="danger"
                  size="sm"
                  loading={busy}
                  onClick={() => sendAction({ status: 'cancelled', cancellation_reason: cancelReason || 'Cancelled by kitchen' })}
                >
                  Cancel Order
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="grid-auto-2" style={{ gap: 20 }}>
        <div className="card card-padded">
          <h3 style={{ fontSize: 22, marginBottom: 12 }}>Order Items</h3>
          {(order.items || []).map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0e8dc' }}>
              <span>{item.item_name} × {item.quantity} ({formatCurrency(item.unit_price)})</span>
              <strong>{formatCurrency(item.subtotal)}</strong>
            </div>
          ))}
          <div style={{ marginTop: 12, fontSize: 14, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tax</span><span>{formatCurrency(order.tax_amount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery</span><span>{formatCurrency(order.delivery_fee)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, paddingTop: 6, borderTop: '1px solid var(--border-warm)' }}>
              <span>Grand Total</span><span>{formatCurrency(order.grand_total)}</span>
            </div>
          </div>
        </div>

        <div className="card card-padded">
          <h3 style={{ fontSize: 22, marginBottom: 12 }}>Delivery &amp; Audit Timestamps</h3>
          <p className="break-anywhere" style={{ fontSize: 13.5, background: 'var(--bg-cream)', padding: 10, borderRadius: 8 }}>
            <strong>Delivery Address:</strong><br />{order.delivery_address}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            {(order.status_history || []).map((h) => (
              <div key={h.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, borderBottom: '1px solid #f2ebe1', paddingBottom: 6 }}>
                <span><strong>{h.new_status.replaceAll('_', ' ')}</strong> — {h.note}</span>
                <span style={{ color: 'var(--ink-muted)' }}>{formatDateTimeDisplay(h.created_at)}</span>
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
