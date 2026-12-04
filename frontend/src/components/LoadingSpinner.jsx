import { Loader2 } from 'lucide-react'
import BrandLogo from './BrandLogo'

export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 20px', gap: 12, color: 'var(--ink-muted)' }}>
      <BrandLogo size={48} />
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', color: 'var(--brand-primary)' }} />
        <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
