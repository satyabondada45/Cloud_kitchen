import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Edit2, Plus, RefreshCw, Trash2, Upload } from 'lucide-react'
import { apiRequest, formatCurrency } from '../../services/api'
import { useToast } from '../../hooks/useToast'
import Button from '../../components/Button'
import DietaryMark from '../../components/DietaryMark'
import LoadingSpinner from '../../components/LoadingSpinner'
import Modal from '../../components/Modal'

const EMPTY_ITEM = {
  id: null,
  category_id: '',
  name: '',
  description: '',
  price: '',
  dietary_type: 'veg',
  prep_time_minutes: 20,
  is_available: true,
  is_featured: false,
}

const EMPTY_CATEGORY = {
  id: null,
  name: '',
  description: '',
  display_order: 0,
  is_active: true,
}

export default function AdminMenuPage({ initialMode = null }) {
  const { id: editParamId } = useParams()
  const { showToast } = useToast()
  const [tab, setTab] = useState('items')
  const [items, setItems] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  // Dynamic dropdown categories loaded from /api/menu/categories.php
  const [dropdownCategories, setDropdownCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(false)
  const [categoriesError, setCategoriesError] = useState('')

  const [itemModalOpen, setItemModalOpen] = useState(false)
  const [itemForm, setItemForm] = useState(EMPTY_ITEM)
  const [itemFormError, setItemFormError] = useState('')
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [savingItem, setSavingItem] = useState(false)

  const [catModalOpen, setCatModalOpen] = useState(false)
  const [catForm, setCatForm] = useState(EMPTY_CATEGORY)
  const [savingCat, setSavingCat] = useState(false)

  const fetchDropdownCategories = useCallback(async () => {
    setCategoriesLoading(true)
    setCategoriesError('')
    try {
      const res = await apiRequest('/menu/categories.php')
      setDropdownCategories(res.data?.categories || [])
    } catch {
      setCategoriesError('Unable to load categories. Please try again.')
    } finally {
      setCategoriesLoading(false)
    }
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    try {
      const [itemsRes, catRes, menuCatRes] = await Promise.all([
        apiRequest('/admin/menu/list.php'),
        apiRequest('/admin/categories/list.php'),
        apiRequest('/menu/categories.php'),
      ])
      setItems(itemsRes.data.items || [])
      setCategories(catRes.data.categories || [])
      setDropdownCategories(menuCatRes.data?.categories || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    let active = true
    Promise.all([
      apiRequest('/admin/menu/list.php'),
      apiRequest('/admin/categories/list.php'),
      apiRequest('/menu/categories.php'),
    ])
      .then(([itemsRes, catRes, menuCatRes]) => {
        if (!active) return
        const fetchedItems = itemsRes.data.items || []
        const fetchedCats = catRes.data.categories || []
        const fetchedMenuCats = menuCatRes.data?.categories || []
        setItems(fetchedItems)
        setCategories(fetchedCats)
        setDropdownCategories(fetchedMenuCats)
        if (initialMode === 'create') {
          setItemForm({ ...EMPTY_ITEM, category_id: '' })
          setItemFormError('')
          setItemModalOpen(true)
        } else if (initialMode === 'edit' && editParamId) {
          const found = fetchedItems.find((it) => String(it.id) === String(editParamId))
          if (found) {
            setItemForm({
              id: found.id,
              category_id: found.category_id ? String(found.category_id) : '',
              name: found.name,
              description: found.description || '',
              price: found.price,
              dietary_type: found.dietary_type,
              prep_time_minutes: found.prep_time_minutes,
              is_available: found.is_available,
              is_featured: found.is_featured,
            })
            setItemFormError('')
            setImagePreview(found.image_path || '')
            setItemModalOpen(true)
          }
        }
      })
      .catch((err) => {
        if (active) showToast(err.message, 'error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [showToast, initialMode, editParamId])

  const openCreateItem = () => {
    setItemForm({ ...EMPTY_ITEM, category_id: '' })
    setItemFormError('')
    setImageFile(null)
    setImagePreview('')
    setItemModalOpen(true)
    fetchDropdownCategories()
  }

  const openEditItem = (item) => {
    setItemForm({
      id: item.id,
      category_id: item.category_id ? String(item.category_id) : '',
      name: item.name,
      description: item.description || '',
      price: item.price,
      dietary_type: item.dietary_type,
      prep_time_minutes: item.prep_time_minutes,
      is_available: item.is_available,
      is_featured: item.is_featured,
    })
    setItemFormError('')
    setImageFile(null)
    setImagePreview(item.image_path || '')
    setItemModalOpen(true)
    fetchDropdownCategories()
  }

  const handleSaveItem = async (e) => {
    e.preventDefault()
    setItemFormError('')

    if (!itemForm.category_id) {
      setItemFormError('Category is required.')
      return
    }
    if (!itemForm.name.trim()) {
      setItemFormError('Dish name is required.')
      return
    }
    if (!itemForm.price || Number(itemForm.price) <= 0) {
      setItemFormError('Please enter a valid positive price.')
      return
    }

    setSavingItem(true)
    try {
      const fd = new FormData()
      if (itemForm.id) fd.append('id', String(itemForm.id))
      fd.append('category_id', String(itemForm.category_id))
      fd.append('name', itemForm.name)
      fd.append('description', itemForm.description)
      fd.append('price', String(itemForm.price))
      fd.append('dietary_type', itemForm.dietary_type)
      fd.append('prep_time_minutes', String(itemForm.prep_time_minutes))
      fd.append('is_available', itemForm.is_available ? '1' : '0')
      fd.append('is_featured', itemForm.is_featured ? '1' : '0')
      if (imageFile) fd.append('image', imageFile)

      const endpoint = itemForm.id ? '/admin/menu/update.php' : '/admin/menu/create.php'
      const res = await apiRequest(endpoint, { method: 'POST', body: fd })
      showToast(res.message, 'success')
      setItemModalOpen(false)
      loadAll()
    } catch (err) {
      setItemFormError(err.message || 'Unable to save menu item.')
      showToast(err.message, 'error')
    } finally {
      setSavingItem(false)
    }
  }

  const toggleAvailability = async (item) => {
    try {
      await apiRequest('/admin/menu/update.php', {
        method: 'POST',
        body: { id: item.id, is_available: !item.is_available },
      })
      showToast(`${item.name} marked ${!item.is_available ? 'Available' : 'Unavailable'}`, 'success')
      loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleDeleteItem = async (item) => {
    if (!window.confirm(`Archive "${item.name}"? Historical orders will remain intact.`)) return
    try {
      const res = await apiRequest('/admin/menu/delete.php', {
        method: 'POST',
        body: { id: item.id },
      })
      showToast(res.message, 'success')
      loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  const handleSaveCategory = async (e) => {
    e.preventDefault()
    setSavingCat(true)
    try {
      const res = await apiRequest('/admin/categories/save.php', {
        method: 'POST',
        body: catForm,
      })
      showToast(res.message, 'success')
      setCatModalOpen(false)
      loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSavingCat(false)
    }
  }

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete/disable category "${cat.name}"?`)) return
    try {
      const res = await apiRequest('/admin/categories/delete.php', {
        method: 'POST',
        body: { id: cat.id },
      })
      showToast(res.message, 'success')
      loadAll()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  if (loading) return <LoadingSpinner label="Loading centralized menu catalog..." />

  const noCategoriesAvailable = !categoriesLoading && !categoriesError && dropdownCategories.length === 0

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button variant={tab === 'items' ? 'primary' : 'secondary'} onClick={() => setTab('items')}>
            Menu Items ({items.length})
          </Button>
          <Button variant={tab === 'categories' ? 'primary' : 'secondary'} onClick={() => setTab('categories')}>
            Categories ({categories.length})
          </Button>
        </div>

        {tab === 'items' ? (
          <Button variant="primary" onClick={openCreateItem}>
            <Plus size={16} /> Add Menu Item
          </Button>
        ) : (
          <Button variant="primary" onClick={() => { setCatForm(EMPTY_CATEGORY); setCatModalOpen(true) }}>
            <Plus size={16} /> Add Category
          </Button>
        )}
      </div>

      {tab === 'items' ? (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table responsive-cards">
              <thead>
                <tr>
                  <th style={{ width: '7%' }}>Image</th>
                  <th style={{ width: '29%' }}>Dish &amp; Description</th>
                  <th style={{ width: '13%' }}>Category</th>
                  <th style={{ width: '10%' }}>Price</th>
                  <th style={{ width: '9%' }}>Prep</th>
                  <th style={{ width: '12%' }}>Availability</th>
                  <th style={{ width: '9%' }}>Featured</th>
                  <th style={{ width: '11%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Image">
                      <img
                        src={item.image_path || '/uploads/menu/chicken-biryani.svg'}
                        alt={item.name}
                        className="menu-thumb"
                      />
                    </td>
                    <td data-label="Dish">
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <DietaryMark type={item.dietary_type} />
                          <strong>{item.name}</strong>
                        </div>
                        {item.description && (
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3, lineHeight: 1.4, overflowWrap: 'break-word' }}>
                            {item.description}
                          </div>
                        )}
                      </div>
                    </td>
                    <td data-label="Category">
                      <span className="badge badge-neutral">
                        {item.category_name || 'Uncategorized'}
                      </span>
                    </td>
                    <td data-label="Price"><strong>{formatCurrency(item.price)}</strong></td>
                    <td data-label="Prep Time">{item.prep_time_minutes} min</td>
                    <td data-label="Availability">
                      <button
                        type="button"
                        className={`badge ${item.is_available ? 'badge-sage' : 'badge-crimson'}`}
                        style={{ border: 'none', cursor: 'pointer' }}
                        onClick={() => toggleAvailability(item)}
                        title="Click to toggle availability"
                      >
                        {item.is_available ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td data-label="Featured">{item.is_featured ? <span className="badge badge-gold">Featured</span> : '—'}</td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button size="sm" variant="secondary" className="btn-table" onClick={() => openEditItem(item)}>
                          <Edit2 size={13} /> Edit
                        </Button>
                        <Button size="sm" variant="danger" className="btn-table" onClick={() => handleDeleteItem(item)} aria-label={`Delete ${item.name}`}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table responsive-cards">
              <thead>
                <tr>
                  <th style={{ width: '9%' }}>Order</th>
                  <th style={{ width: '24%' }}>Category Name</th>
                  <th style={{ width: '24%' }}>Slug</th>
                  <th style={{ width: '13%' }}>Active Dishes</th>
                  <th style={{ width: '14%' }}>Status</th>
                  <th style={{ width: '16%' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id}>
                    <td data-label="Order">{cat.display_order}</td>
                    <td data-label="Category"><strong>{cat.name}</strong></td>
                    <td data-label="Slug" className="break-anywhere" style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{cat.slug}</td>
                    <td data-label="Active Dishes">{cat.active_item_count}</td>
                    <td data-label="Status">
                      <span className={`badge ${cat.is_active ? 'badge-sage' : 'badge-neutral'}`}>
                        {cat.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="table-actions">
                        <Button
                          size="sm"
                          variant="secondary"
                          className="btn-table"
                          onClick={() => {
                            setCatForm({
                              id: cat.id,
                              name: cat.name,
                              description: cat.description || '',
                              display_order: cat.display_order,
                              is_active: cat.is_active,
                            })
                            setCatModalOpen(true)
                          }}
                        >
                          <Edit2 size={13} /> Edit
                        </Button>
                        <Button size="sm" variant="danger" className="btn-table" onClick={() => handleDeleteCategory(cat)} aria-label={`Delete ${cat.name}`}>
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Menu Item Modal */}
      <Modal open={itemModalOpen} onClose={() => setItemModalOpen(false)} title={itemForm.id ? 'Edit Menu Item' : 'Add Menu Item'}>
        <form onSubmit={handleSaveItem} noValidate>
          {itemFormError && (
            <div style={{ padding: '10px 13px', borderRadius: 8, background: 'var(--crimson-soft)', color: 'var(--crimson)', fontSize: 13.5, fontWeight: 600, marginBottom: 14 }}>
              {itemFormError}
            </div>
          )}

          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label" htmlFor="dish-name">Dish Name *</label>
              <input
                id="dish-name"
                className="input"
                required
                value={itemForm.name}
                onChange={(e) => setItemForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>

            <div className="field-group">
              <label className="field-label" htmlFor="dish-category">Category *</label>
              {categoriesLoading ? (
                <div className="input" style={{ color: 'var(--ink-muted)', background: 'var(--bg-cream)' }}>
                  Loading categories...
                </div>
              ) : categoriesError ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--crimson-soft)', color: 'var(--crimson)', fontSize: 12.5 }}>
                    {categoriesError}
                  </div>
                  <Button size="sm" variant="secondary" onClick={fetchDropdownCategories}>
                    <RefreshCw size={13} /> Retry
                  </Button>
                </div>
              ) : noCategoriesAvailable ? (
                <div style={{ padding: '8px 10px', borderRadius: 8, background: 'var(--amber-soft)', color: 'var(--amber)', fontSize: 12.5, fontWeight: 600 }}>
                  No categories available. Please create a category first.
                </div>
              ) : (
                <select
                  id="dish-category"
                  className="select"
                  value={itemForm.category_id}
                  onChange={(e) => {
                    setItemForm((p) => ({ ...p, category_id: e.target.value }))
                    if (itemFormError === 'Category is required.') {
                      setItemFormError('')
                    }
                  }}
                >
                  <option value="">Select Category</option>
                  {dropdownCategories.map((c) => (
                    <option key={c.id} value={String(c.id)}>{c.name}</option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="dish-desc">Description</label>
            <textarea
              id="dish-desc"
              rows={3}
              className="textarea"
              value={itemForm.description}
              onChange={(e) => setItemForm((p) => ({ ...p, description: e.target.value }))}
            />
          </div>

          <div className="form-grid-3">
            <div className="field-group">
              <label className="field-label" htmlFor="dish-price">Price (₹) *</label>
              <input
                id="dish-price"
                type="number"
                step="0.01"
                min="1"
                className="input"
                required
                value={itemForm.price}
                onChange={(e) => setItemForm((p) => ({ ...p, price: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="dish-prep">Prep Time (min)</label>
              <input
                id="dish-prep"
                type="number"
                min="1"
                max="240"
                className="input"
                required
                value={itemForm.prep_time_minutes}
                onChange={(e) => setItemForm((p) => ({ ...p, prep_time_minutes: e.target.value }))}
              />
            </div>
            <div className="field-group">
              <label className="field-label" htmlFor="dish-diet">Dietary Type</label>
              <select
                id="dish-diet"
                className="select"
                value={itemForm.dietary_type}
                onChange={(e) => setItemForm((p) => ({ ...p, dietary_type: e.target.value }))}
              >
                <option value="veg">Veg</option>
                <option value="non_veg">Non-Veg</option>
                <option value="vegan">Vegan</option>
                <option value="egg">Egg</option>
              </select>
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">Dish Image (JPG, PNG, WebP · max 5MB)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                <Upload size={14} /> Choose Image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) {
                      setImageFile(file)
                      setImagePreview(URL.createObjectURL(file))
                    }
                  }}
                />
              </label>
              {imagePreview && (
                <img src={imagePreview} alt="Preview" style={{ width: 72, height: 52, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border-warm)' }} />
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, margin: '10px 0 18px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input type="checkbox" checked={itemForm.is_available} onChange={(e) => setItemForm((p) => ({ ...p, is_available: e.target.checked }))} />
              Available for ordering
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
              <input type="checkbox" checked={itemForm.is_featured} onChange={(e) => setItemForm((p) => ({ ...p, is_featured: e.target.checked }))} />
              Featured on homepage
            </label>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
            <Button variant="secondary" onClick={() => setItemModalOpen(false)}>Cancel</Button>
            <Button
              type="submit"
              variant="primary"
              loading={savingItem}
              disabled={categoriesLoading || Boolean(categoriesError) || noCategoriesAvailable}
            >
              {itemForm.id ? 'Save Changes' : 'Create Dish'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal open={catModalOpen} onClose={() => setCatModalOpen(false)} title={catForm.id ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSaveCategory}>
          <div className="field-group">
            <label className="field-label">Category Name</label>
            <input className="input" required value={catForm.name} onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))} />
          </div>
          <div className="field-group">
            <label className="field-label">Description</label>
            <textarea rows={2} className="textarea" value={catForm.description} onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="form-grid-2">
            <div className="field-group">
              <label className="field-label">Display Order</label>
              <input type="number" className="input" value={catForm.display_order} onChange={(e) => setCatForm((p) => ({ ...p, display_order: Number(e.target.value) }))} />
            </div>
            <div className="field-group" style={{ justifyContent: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <input type="checkbox" checked={catForm.is_active} onChange={(e) => setCatForm((p) => ({ ...p, is_active: e.target.checked }))} />
                Active Category
              </label>
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
            <Button variant="secondary" onClick={() => setCatModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={savingCat}>Save Category</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
