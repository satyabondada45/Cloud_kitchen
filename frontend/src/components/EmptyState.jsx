import { Utensils } from 'lucide-react'

export default function EmptyState({ icon, title, description, action = null }) {
  return (
    <div className="card card-padded" style={{ textAlign: 'center', padding: '44px 24px' }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          background: 'var(--bg-warm)',
          color: 'var(--brand-primary)',
          display: 'grid',
          placeItems: 'center',
          margin: '0 auto 14px',
        }}
      >
        {icon || <Utensils size={24} />}
      </div>
      <h3 style={{ fontSize: 22, marginBottom: 6 }}>{title}</h3>
      {description && (
        <p style={{ color: 'var(--ink-secondary)', maxWidth: 420, margin: '0 auto 18px', fontSize: 14 }}>
          {description}
        </p>
      )}
      {action}
    </div>
  )
}
