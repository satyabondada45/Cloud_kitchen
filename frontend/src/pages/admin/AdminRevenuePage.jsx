import { useCallback, useEffect, useState } from 'react'
import { apiRequest, formatCurrency } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import { BarChartCard, VerticalColumnChart } from '../../components/Charts'
import LoadingSpinner from '../../components/LoadingSpinner'

export default function AdminRevenuePage() {
  const { showToast } = useToast()
  const now = new Date()
  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
  const today = now.toISOString().slice(0, 10)

  const [from, setFrom] = useState(firstDay)
  const [to, setTo] = useState(today)
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadReport = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest(`/admin/reports/revenue.php?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      setReport(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [from, to, showToast])

  useEffect(() => {
    let active = true
    apiRequest(`/admin/reports/revenue.php?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      .then((res) => {
        if (active) setReport(res.data)
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [from, to, showToast])

  if (loading && !report) return <LoadingSpinner label="Calculating revenue analytics..." />

  const summary = report?.summary || {}
  const period = report?.period || {}
  const charts = report?.charts || {}

  return (
    <div>
      {/* Revenue Window Cards */}
      <div className="stats-grid" style={{ marginBottom: 22 }}>
        {[
          { label: "Today's Revenue", val: summary.today_revenue },
          { label: 'Weekly Revenue', val: summary.weekly_revenue },
          { label: 'Monthly Revenue', val: summary.monthly_revenue },
          { label: 'Yearly Revenue', val: summary.yearly_revenue },
          { label: 'Total Revenue', val: summary.total_revenue },
        ].map((card) => (
          <div key={card.label} className="card card-padded" style={{ padding: '16px 18px' }}>
            <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--ink-muted)' }}>
              {card.label}
            </div>
            <div style={{ fontSize: 26, fontWeight: 700, color: 'var(--brand-primary)', marginTop: 6 }}>
              {formatCurrency(card.val || 0)}
            </div>
          </div>
        ))}
      </div>

      {/* Date Filter Bar & Period Summary */}
      <div className="card card-padded" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', justifyContent: 'space-between', minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', minWidth: 0, maxWidth: '100%' }}>
            <div style={{ minWidth: 0, flex: '1 1 140px' }}>
              <label className="field-label">From Date</label>
              <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div style={{ minWidth: 0, flex: '1 1 140px' }}>
              <label className="field-label">To Date</label>
              <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <Button variant="primary" onClick={loadReport} loading={loading}>
              Apply Filter
            </Button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22 }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Total Orders</div>
              <strong style={{ fontSize: 20 }}>{period.total_orders || 0}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Completed Orders</div>
              <strong style={{ fontSize: 20, color: 'var(--sage)' }}>{period.completed_orders || 0}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Period Revenue</div>
              <strong style={{ fontSize: 20, color: 'var(--brand-primary)' }}>{formatCurrency(period.revenue || 0)}</strong>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Avg. Order Value</div>
              <strong style={{ fontSize: 20 }}>{formatCurrency(period.avg_order_value || 0)}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid-auto-2" style={{ gap: 20 }}>
        <VerticalColumnChart
          title="Revenue by Day"
          data={charts.revenue_by_day || []}
          valueKey="revenue"
          labelKey="label"
        />
        <VerticalColumnChart
          title="Revenue by Month"
          data={charts.revenue_by_month || []}
          valueKey="revenue"
          labelKey="label"
        />
        <BarChartCard
          title="Most Ordered Items (Revenue)"
          data={charts.most_ordered_items || []}
          valueKey="total_revenue"
          labelKey="item_name"
          color="var(--brand-primary)"
        />
        <BarChartCard
          title="Category Performance"
          data={charts.category_performance || []}
          valueKey="revenue"
          labelKey="category_name"
          color="var(--brand-gold)"
        />
        <BarChartCard
          title="Orders by Status"
          data={charts.orders_by_status || []}
          valueKey="count"
          labelKey="label"
          isCurrency={false}
          color="var(--sage)"
        />
      </div>
    </div>
  )
}
