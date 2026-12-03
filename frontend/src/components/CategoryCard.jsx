import { Link } from 'react-router-dom'

export default function CategoryCard({ category }) {
  return (
    <Link
      to={`/menu?category=${encodeURIComponent(category.slug)}`}
      className="card"
      style={{
        padding: '18px 16px',
        transition: 'transform 0.16s ease, border-color 0.16s ease',
        background: 'var(--surface-soft)',
        display: 'block',
      }}
    >
      <div style={{ fontFamily: 'var(--font-serif)', fontSize: 21, fontWeight: 700, marginBottom: 4 }}>
        {category.name}
      </div>
      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
        {category.item_count} {category.item_count === 1 ? 'dish' : 'dishes'}
      </div>
    </Link>
  )
}
