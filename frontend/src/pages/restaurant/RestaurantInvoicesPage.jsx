import { useCallback, useEffect, useState } from 'react'
import { Download, FileText } from 'lucide-react'
import { apiRequest, downloadInvoicePdf, formatCurrency } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import EmptyState from '../../components/EmptyState'
import InvoiceModal from '../../components/InvoiceModal'
import LoadingSpinner from '../../components/LoadingSpinner'
import Pagination from '../../components/Pagination'
import StatusBadge from '../../components/StatusBadge'

export default function RestaurantInvoicesPage() {
  const { showToast } = useToast()
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [invoiceModal, setInvoiceModal] = useState({ open: false, invoice: null, order: null })

  const loadBilling = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest(`/restaurant/orders.php?status=all&page=${page}&limit=15`)
      setOrders(res.data.orders || [])
      setPagination(res.data.pagination || { total_pages: 1 })
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [page, showToast])

  useEffect(() => {
    let active = true
    apiRequest(`/restaurant/orders.php?status=all&page=${page}&limit=15`)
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
  }, [page, showToast])

  const handleOpenInvoice = async (orderId) => {
    try {
      const res = await apiRequest('/invoices/generate.php', {
        method: 'POST',
        body: { order_id: orderId },
      })
      setInvoiceModal({ open: true, invoice: res.data.invoice, order: res.data.order })
      loadBilling()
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

  if (loading) return <LoadingSpinner label="Loading kitchen billing & invoices..." />

  return (
    <div>
      {orders.length === 0 ? (
        <EmptyState title="No billing records yet" description="Orders received by your kitchen outlet will appear here." />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table responsive-cards">
              <thead>
                <tr>
                  <th style={{ width: '12%' }}>Order ID</th>
                  <th style={{ width: '15%' }}>Customer</th>
                  <th style={{ width: '12%' }}>Order Amount</th>
                  <th style={{ width: '13%' }}>Payment Status</th>
                  <th style={{ width: '14%' }}>Order Status</th>
                  <th style={{ width: '14%' }}>Order Date</th>
                  <th style={{ width: '20%' }}>Invoice</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td data-label="Order ID"><strong>#{ord.order_number}</strong></td>
                    <td data-label="Customer">{ord.customer_name}</td>
                    <td data-label="Amount"><strong>{formatCurrency(ord.grand_total)}</strong></td>
                    <td data-label="Payment"><StatusBadge status={ord.payment_status} /></td>
                    <td data-label="Status"><StatusBadge status={ord.status} /></td>
                    <td data-label="Order Date" style={{ fontSize: 12.5 }}>{ord.order_date} {ord.order_time}</td>
                    <td data-label="Invoice">
                      {ord.status !== 'cancelled' && ord.payment_status !== 'failed' ? (
                        <div className="table-actions">
                          <Button variant={ord.invoice_number ? 'secondary' : 'primary'} size="sm" className="btn-table" onClick={() => handleOpenInvoice(ord.id)}>
                            <FileText size={13} /> {ord.invoice_number || 'View Invoice'}
                          </Button>
                          <Button variant="secondary" size="sm" className="btn-table" onClick={() => handleDownloadPdf(ord)} title="Download Invoice PDF" aria-label={`Download PDF for ${ord.order_number}`}>
                            <Download size={13} /> PDF
                          </Button>
                        </div>
                      ) : (
                        <span className="badge badge-neutral">Not Eligible</span>
                      )}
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
