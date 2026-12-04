import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiRequest, formatCurrency, formatDateTimeDisplay } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'

export default function AdminDashboardPage() {
  const { showToast } = useToast()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest('/admin/dashboard.php')
      .then((res) => setData(res.data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false))
  }, [showToast])

  if (loading) return <LoadingSpinner label="Loading platform overview..." />

  const s = data?.stats || {}
  const kpis = [
    { label: 'Total Customers', value: s.total_customers || 0 },
    { label: 'Total Restaurants', value: s.total_restaurants || 0 },
    { label: 'Total Menu Items', value: s.total_menu_items || 0 },
    { label: 'Total Orders', value: s.total_orders || 0 },
    { label: "Today's Orders", value: s.today_orders || 0 },
    { label: 'Pending Orders', value: s.pending_orders || 0, tone: 'var(--amber)' },
    { label: 'Completed Orders', value: s.completed_orders || 0, tone: 'var(--sage)' },
    { label: 'Cancelled Orders', value: s.cancelled_orders || 0, tone: 'var(--crimson)' },
    { label: "Today's Revenue", value: formatCurrency(s.today_revenue || 0), tone: 'var(--brand-primary)' },
    { label: 'Monthly Revenue', value: formatCurrency(s.monthly_revenue || 0), tone: 'var(--brand-primary)' },
    { label: 'Total Revenue', value: formatCurrency(s.total_revenue || 0), tone: 'var(--brand-primary)' },
  ]

  return (
    <div>
      <div className="stats-grid" style={{ marginBottom: 28 }}>
        {kpis.map((k) => (
          <div key={k.label} className="card card-padded" style={{ padding: '16px 18px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-muted)' }}>
              {k.label}
            </div>
            <div style={{ fontSize: 27, fontWeight: 700, color: k.tone || 'var(--ink-primary)', marginTop: 6 }}>
              {k.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid-auto-2" style={{ gap: 22 }}>
        <div className="card card-padded">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <h2 style={{ fontSize: 24, margin: 0 }}>Recent Orders</h2>
            <Link to="/admin/orders" className="btn btn-secondary btn-sm">Monitor All</Link>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Kitchen</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(data?.recent_orders || []).map((ord) => (
                  <tr key={ord.id}>
                    <td><strong>#{ord.order_number}</strong></td>
                    <td>{ord.customer_name}</td>
                    <td style={{ fontSize: 12.5 }}>{ord.kitchen_name}</td>
                    <td><strong>{formatCurrency(ord.grand_total)}</strong></td>
                    <td><StatusBadge status={ord.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card card-padded">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <h2 style={{ fontSize: 24, margin: 0 }}>Audit Log Activity</h2>
            <Link to="/admin/revenue" className="btn btn-secondary btn-sm">Revenue Analytics</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(data?.recent_audits || []).length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>No audit actions recorded yet.</p>
            ) : (
              data.recent_audits.map((a) => (
                <div key={a.id} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, paddingBottom: 8, borderBottom: '1px solid #f0e8dc', fontSize: 13 }}>
                  <div style={{ minWidth: 0 }}>
                    <strong>{a.action}</strong> ({a.entity_type} #{a.entity_id || '—'})
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {a.actor_name || 'System'} · {a.user_role}
                    </div>
                  </div>
                  <span style={{ color: 'var(--ink-muted)' }}>
                    {formatDateTimeDisplay(a.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
