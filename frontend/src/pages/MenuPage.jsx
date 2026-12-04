import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { BRAND } from '../config/brand'
import { apiRequest } from '../services/api'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import MenuCard from '../components/MenuCard'

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const activeCategory = searchParams.get('category') || 'all'
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [dietary, setDietary] = useState('all')

  useEffect(() => {
    apiRequest('/menu/categories.php')
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      try {
        const params = new URLSearchParams()
        if (activeCategory !== 'all') params.set('category', activeCategory)
        if (search.trim()) params.set('search', search.trim())
        if (dietary !== 'all') params.set('dietary', dietary)

        const res = await apiRequest(`/menu/items.php?${params.toString()}`)
        if (active) setItems(res.data.items || [])
      } catch (err) {
        if (active) setError(err.message || 'Unable to load menu')
      } finally {
        if (active) setLoading(false)
      }
    }, 180)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [activeCategory, search, dietary])

  const selectCategory = (slug) => {
    const next = new URLSearchParams(searchParams)
    if (slug === 'all') next.delete('category')
    else next.set('category', slug)
    setSearchParams(next)
  }

  return (
    <div className="container" style={{ padding: '36px 20px' }}>
      <div style={{ marginBottom: 26 }}>
        <h1 style={{ fontSize: 'clamp(28px, 4.5vw, 40px)', marginBottom: 6 }}>Our Homemade Menu</h1>
        <p style={{ margin: 0, color: 'var(--ink-secondary)' }}>
          Freshly prepared traditional dishes from {BRAND.name}, updated live from our kitchen.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="card card-padded" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: '1 1 220px', maxWidth: 420, minWidth: 0 }}>
            <Search size={17} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: 38 }}
              placeholder="Search dishes, ingredients, or categories..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[
              { id: 'all', label: 'All Dietary' },
              { id: 'veg', label: 'Pure Veg' },
              { id: 'non_veg', label: 'Non-Veg' },
              { id: 'vegan', label: 'Vegan' },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDietary(d.id)}
                className={`btn btn-sm ${dietary === d.id ? 'btn-primary' : 'btn-secondary'}`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dynamic Category Tabs */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            onClick={() => selectCategory('all')}
            className={`btn btn-sm ${activeCategory === 'all' ? 'btn-gold' : 'btn-ghost'}`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.slug)}
              className={`btn btn-sm ${activeCategory === cat.slug ? 'btn-gold' : 'btn-ghost'}`}
            >
              {cat.name} ({cat.item_count})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Fetching fresh dishes from kitchen..." />
      ) : error ? (
        <EmptyState
          title="Unable to load menu."
          description={error}
          action={
            <button type="button" className="btn btn-primary" onClick={() => setDietary((d) => d)}>
              Retry
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching dishes found"
          description="Try clearing your search filter or choosing a different culinary category."
          action={
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setSearch('')
                setDietary('all')
                selectCategory('all')
              }}
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="menu-grid">
          {items.map((item) => (
            <MenuCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}
