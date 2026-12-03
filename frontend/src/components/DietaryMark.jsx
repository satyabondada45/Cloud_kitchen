export default function DietaryMark({ type = 'veg', showLabel = false }) {
  const labels = {
    veg: 'Veg',
    non_veg: 'Non-Veg',
    vegan: 'Vegan',
    egg: 'Egg',
  }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600 }}>
      <span className={`dietary-mark dietary-${type}`} title={labels[type] || 'Veg'}>
        <span />
      </span>
      {showLabel && <span style={{ color: 'var(--ink-secondary)' }}>{labels[type] || 'Veg'}</span>}
    </span>
  )
}
