import { Download, Printer } from 'lucide-react'
import { BRAND } from '../config/brand'
import { buildApiUrl, formatCurrency, formatDateTimeDisplay } from '../services/api'
import BrandLogo from './BrandLogo'
import Button from './Button'
import Modal from './Modal'
import StatusBadge from './StatusBadge'

export default function InvoiceModal({ open, onClose, invoice, order }) {
  if (!open || !invoice || !order) return null

  const handlePrint = () => {
    window.print()
  }

  const downloadHref = buildApiUrl(`/invoices/download.php?order_id=${order.id}`)

  return (
    <Modal open={open} onClose={onClose} title={`Invoice ${invoice.invoice_number}`} large>
      <div style={{ padding: '4px 4px 10px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 16,
            paddingBottom: 18,
            borderBottom: '2px solid var(--brand-primary)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-start', minWidth: 0 }}>
            <BrandLogo size={48} />
            <div style={{ minWidth: 0 }}>
              <h2 style={{ fontSize: 'clamp(20px, 4vw, 26px)', margin: '0 0 2px', color: 'var(--brand-primary)', letterSpacing: '0.03em' }}>
                {BRAND.upperName}
              </h2>
              <div style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--brand-terracotta)', marginBottom: 6 }}>
                {BRAND.tagline}
              </div>
              <div className="break-anywhere" style={{ fontSize: 12.5, color: 'var(--ink-secondary)', maxWidth: 360 }}>
                <div>{invoice.kitchen_address || BRAND.addressLine}</div>
                <div>Contact: {invoice.kitchen_contact || BRAND.phone}</div>
                {invoice.kitchen_gst && <div>GSTIN: {invoice.kitchen_gst}</div>}
              </div>
            </div>
          </div>

          <div className="break-anywhere" style={{ fontSize: 13, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4, color: 'var(--brand-primary)' }}>
              TAX INVOICE
            </div>
            <div><strong>Invoice #:</strong> {invoice.invoice_number}</div>
            <div><strong>Order #:</strong> {order.order_number}</div>
            <div><strong>Order Date:</strong> {order.order_date} {order.order_time}</div>
            <div><strong>Issued:</strong> {formatDateTimeDisplay(invoice.issued_at)}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 16, margin: '18px 0' }}>
          <div className="break-anywhere" style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-sm)', minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 6 }}>
              Customer Details
            </div>
            <div style={{ fontWeight: 600 }}>{invoice.customer_name}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>{invoice.customer_phone}</div>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 4 }}>{invoice.delivery_address}</div>
          </div>

          <div style={{ background: 'var(--bg-cream)', padding: 14, borderRadius: 'var(--radius-sm)' }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 6 }}>
              Order &amp; Payment Status
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
              <StatusBadge status={invoice.payment_status} />
              <StatusBadge status={order.status} />
            </div>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
              Method: <strong>{String(order.payment_method || '').toUpperCase()}</strong>
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Item</th>
                <th style={{ textAlign: 'center' }}>Qty</th>
                <th style={{ textAlign: 'right' }}>Unit Price</th>
                <th style={{ textAlign: 'right' }}>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {(order.items || []).map((item, idx) => (
                <tr key={item.id}>
                  <td>{idx + 1}</td>
                  <td>{item.item_name}</td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'right' }}>{formatCurrency(item.unit_price)}</td>
                  <td style={{ textAlign: 'right', fontWeight: 600 }}>{formatCurrency(item.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ maxWidth: 300, marginLeft: 'auto', marginTop: 18, fontSize: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>Subtotal</span>
            <span>{formatCurrency(invoice.subtotal)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>Tax ({Number(invoice.tax_rate).toFixed(2)}%)</span>
            <span>{formatCurrency(invoice.tax_amount)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>Delivery Charges</span>
            <span>{formatCurrency(invoice.delivery_fee)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
            <span>Discount</span>
            <span>-{formatCurrency(invoice.discount_amount)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '10px 0 0',
              marginTop: 8,
              borderTop: '2px solid var(--ink-primary)',
              fontSize: 18,
              fontWeight: 700,
              color: 'var(--brand-primary)',
            }}
          >
            <span>Grand Total</span>
            <span>{formatCurrency(invoice.grand_total)}</span>
          </div>
        </div>

        <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 22, paddingTop: 14, borderTop: '1px solid var(--border-warm)' }}>
          <Button variant="secondary" onClick={handlePrint}>
            <Printer size={15} /> Print Invoice
          </Button>
          <a href={downloadHref} className="btn btn-primary" download>
            <Download size={15} /> Download Invoice
          </a>
        </div>
      </div>
    </Modal>
  )
}
