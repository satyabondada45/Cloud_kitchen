import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { BRAND } from '../config/brand'
import { useToast } from '../hooks/useToast'
import { downloadInvoicePdf, formatCurrency, formatDateTimeDisplay } from '../services/api'
import BrandLogo from './BrandLogo'
import Button from './Button'
import Modal from './Modal'
import StatusBadge from './StatusBadge'

export default function InvoiceModal({ open, onClose, invoice, order }) {
  const { showToast } = useToast()
  const [downloading, setDownloading] = useState(false)

  if (!open || !invoice || !order) return null

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPdf = async () => {
    setDownloading(true)
    try {
      const fname = await downloadInvoicePdf(order.id, order.order_number)
      showToast(`Downloaded ${fname}`, 'success')
    } catch (err) {
      showToast(err.message || 'Unable to download PDF invoice', 'error')
    } finally {
      setDownloading(false)
    }
  }

  const hasTax = Number(invoice.tax_amount || 0) > 0
  const hasDelivery = Number(invoice.delivery_fee || 0) > 0
  const hasDiscount = Number(invoice.discount_amount || 0) > 0
  const hasGst = Boolean(invoice.kitchen_gst && String(invoice.kitchen_gst).trim().toUpperCase() !== 'N/A')

  return (
    <Modal open={open} onClose={onClose} title={`Invoice ${invoice.invoice_number}`} large>
      <div className="invoice-print-sheet" style={{ background: '#FFFFFF', padding: '8px 6px 10px' }}>
        {/* Header with Sobha's Home Food Logo & Invoice Metadata */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 18,
            borderBottom: '2px solid #641E16',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start', minWidth: 0 }}>
            <BrandLogo size={58} />
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 'clamp(20px, 4vw, 26px)', margin: '0 0 2px', color: '#641E16', letterSpacing: '0.02em' }}>
                {BRAND.name}
              </h2>
              <div style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--brand-terracotta)', marginBottom: 6 }}>
                {BRAND.tagline}
              </div>
              <div className="break-anywhere" style={{ fontSize: 12.5, color: 'var(--ink-secondary)', maxWidth: 340 }}>
                <div>{invoice.kitchen_address || BRAND.addressLine}</div>
                <div>Contact: {invoice.kitchen_contact || BRAND.phone}</div>
                {hasGst && <div>GSTIN: {invoice.kitchen_gst}</div>}
              </div>
            </div>
          </div>

          <div className="break-anywhere" style={{ fontSize: 13, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 4, color: '#641E16', letterSpacing: '0.05em' }}>
              INVOICE
            </div>
            <div><strong>Invoice No.:</strong> {invoice.invoice_number}</div>
            <div><strong>Order ID:</strong> #{order.order_number}</div>
            <div><strong>Invoice Date:</strong> {formatDateTimeDisplay(invoice.issued_at)}</div>
            <div><strong>Order Date:</strong> {order.order_date} {order.order_time}</div>
          </div>
        </div>

        {/* Customer & Payment Details */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 16, margin: '18px 0' }}>
          <div className="break-anywhere" style={{ background: '#FFFDF9', border: '1px solid var(--border-warm)', padding: 14, borderRadius: 'var(--radius-sm)', minWidth: 0 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#641E16', marginBottom: 6 }}>
              Customer Details
            </div>
            <div style={{ fontWeight: 600 }}>{invoice.customer_name}</div>
            {invoice.customer_phone && (
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>Phone: {invoice.customer_phone}</div>
            )}
            {invoice.delivery_address && (
              <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>{invoice.delivery_address}</div>
            )}
          </div>

          <div style={{ background: '#FFFDF9', border: '1px solid var(--border-warm)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#641E16', marginBottom: 6 }}>
              Payment &amp; Order Status
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <StatusBadge status={invoice.payment_status} />
              <StatusBadge status={order.status} />
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
              Payment Method: <strong>{String(order.payment_method || '').toUpperCase()}</strong>
            </div>
          </div>
        </div>

        {/* Formatted Line Items Table */}
        <div className="table-wrap">
          <table className="data-table responsive-cards">
            <thead>
              <tr>
                <th style={{ width: '46%' }}>Item</th>
                <th style={{ width: '14%', textAlign: 'center' }}>Quantity</th>
                <th style={{ width: '20%', textAlign: 'right' }}>Unit Price</th>
                <th style={{ width: '20%', textAlign: 'right' }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item) => (
                <tr key={item.id}>
                  <td data-label="Item"><strong>{item.item_name}</strong></td>
                  <td data-label="Quantity" style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td data-label="Unit Price" style={{ textAlign: 'right' }}>{formatCurrency(item.unit_price)}</td>
                  <td data-label="Total" style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Applicable Charges Summary Only */}
        <div style={{ maxWidth: 310, marginLeft: 'auto', marginTop: 18, fontSize: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>Subtotal</span>
            <span>{formatCurrency(invoice.subtotal)}</span>
          </div>
          {hasDelivery && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span>Delivery Charges</span>
              <span>{formatCurrency(invoice.delivery_fee)}</span>
            </div>
          )}
          {hasDiscount && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', color: 'var(--sage)' }}>
              <span>Discount</span>
              <span>-{formatCurrency(invoice.discount_amount)}</span>
            </div>
          )}
          {hasTax && (
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span>Tax / GST ({Number(invoice.tax_rate).toFixed(2)}%)</span>
              <span>{formatCurrency(invoice.tax_amount)}</span>
            </div>
          )}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 8px',
              marginTop: 8,
              borderTop: '2px solid #641E16',
              background: '#FFF8ED',
              borderRadius: 6,
              fontSize: 17,
              fontWeight: 700,
              color: '#641E16',
            }}
          >
            <span>Final Payable Amount</span>
            <span>{formatCurrency(invoice.grand_total)}</span>
          </div>
        </div>

        {/* Branded Footer */}
        <div style={{ marginTop: 22, paddingTop: 12, borderTop: '1px solid var(--border-warm)', textAlign: 'center', fontSize: 13, fontWeight: 600, color: '#641E16' }}>
          Thank you for ordering from {BRAND.name}!
        </div>

        {/* Action Controls */}
        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 18, paddingTop: 14, borderTop: '1px solid var(--border-warm)' }}>
          <Button variant="secondary" onClick={handlePrint}>
            <Printer size={15} /> Print Invoice
          </Button>
          <Button variant="primary" loading={downloading} onClick={handleDownloadPdf}>
            <Download size={15} /> Download Invoice PDF
          </Button>
        </div>
      </div>
    </Modal>
  )
}
