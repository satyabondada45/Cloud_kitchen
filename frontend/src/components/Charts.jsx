import { formatCurrency } from '../services/api'

export function BarChartCard({ title, data = [], valueKey = 'revenue', labelKey = 'label', isCurrency = true, color = 'var(--brand-primary)' }) {
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)))

  return (
    <div className="card card-padded">
      <h3 style={{ fontSize: 20, marginBottom: 14 }}>{title}</h3>
      {data.length === 0 ? (
        <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>No data available for this range.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {data.map((row, idx) => {
            const val = Number(row[valueKey] || 0)
            const pct = Math.max(4, Math.round((val / maxVal) * 100))
            return (
              <div key={`${row[labelKey]}-${idx}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                  <span style={{ fontWeight: 600, color: 'var(--ink-secondary)' }}>{row[labelKey]}</span>
                  <span style={{ fontWeight: 700 }}>
                    {isCurrency ? formatCurrency(val) : val}
                  </span>
                </div>
                <div style={{ height: 9, background: 'var(--bg-warm)', borderRadius: 999, overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 999 }} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export function VerticalColumnChart({ title, data = [], valueKey = 'revenue', labelKey = 'label', isCurrency = true }) {
  const maxVal = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)))

  return (
    <div className="card card-padded">
      <h3 style={{ fontSize: 20, marginBottom: 14 }}>{title}</h3>
      {data.length === 0 ? (
        <p style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>No records found in selected range.</p>
      ) : (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 210, paddingTop: 22, overflowX: 'auto' }}>
          {data.map((row, idx) => {
            const val = Number(row[valueKey] || 0)
            const heightPx = Math.max(12, Math.round((val / maxVal) * 145))
            return (
              <div
                key={`${row[labelKey]}-${idx}`}
                style={{ flex: '1 0 54px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
                title={`${row[labelKey]}: ${isCurrency ? formatCurrency(val) : val}`}
              >
                <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-secondary)', whiteSpace: 'nowrap' }}>
                  {isCurrency ? `₹${Math.round(val)}` : val}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 38,
                    height: heightPx,
                    background: 'linear-gradient(180deg, var(--brand-gold) 0%, var(--brand-primary) 100%)',
                    borderRadius: '6px 6px 2px 2px',
                  }}
                />
                <span style={{ fontSize: 11, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                  {String(row[labelKey]).slice(-5)}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
