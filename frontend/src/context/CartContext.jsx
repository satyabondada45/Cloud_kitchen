import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { apiRequest } from '../services/api'
import { CartContext } from './contexts'

const EMPTY_CART = {
  items: [],
  item_count: 0,
  has_unavailable_items: false,
  pricing: {
    subtotal: 0,
    tax_rate: 5,
    tax_amount: 0,
    delivery_fee: 0,
    discount_amount: 0,
    grand_total: 0,
    promo_code: null,
  },
}

export function CartProvider({ children }) {
  const { isCustomer } = useAuth()
  const { showToast } = useToast()

  const [cart, setCart] = useState(EMPTY_CART)
  const [loading, setLoading] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [authPromptOpen, setAuthPromptOpen] = useState(false)

  const fetchCart = useCallback(async (promoOverride) => {
    if (!isCustomer) {
      setCart(EMPTY_CART)
      return
    }
    setLoading(true)
    try {
      const code = promoOverride !== undefined ? promoOverride : promoCode
      const qs = code ? `?promo=${encodeURIComponent(code)}` : ''
      const res = await apiRequest(`/customer/cart.php${qs}`)
      setCart(res.data)
    } catch {
      // ignore background sync errors cleanly
    } finally {
      setLoading(false)
    }
  }, [isCustomer, promoCode])

  useEffect(() => {
    let active = true
    if (!isCustomer) {
      Promise.resolve().then(() => {
        if (active) setCart(EMPTY_CART)
      })
      return () => { active = false }
    }
    const qs = promoCode ? `?promo=${encodeURIComponent(promoCode)}` : ''
    apiRequest(`/customer/cart.php${qs}`)
      .then((res) => {
        if (active) setCart(res.data)
      })
      .catch(() => {})
    return () => { active = false }
  }, [isCustomer, promoCode])

  const requireCustomerAuth = useCallback(() => {
    if (!isCustomer) {
      setAuthPromptOpen(true)
      return false
    }
    return true
  }, [isCustomer])

  const addItem = useCallback(async (menuItemId, quantity = 1) => {
    if (!requireCustomerAuth()) return false
    try {
      const res = await apiRequest('/customer/cart/manage.php', {
        method: 'POST',
        body: { action: 'add', menu_item_id: menuItemId, quantity },
      })
      showToast(res.message || 'Added to cart', 'success')
      await fetchCart()
      return true
    } catch (err) {
      showToast(err.message, 'error')
      return false
    }
  }, [requireCustomerAuth, showToast, fetchCart])

  const updateQuantity = useCallback(async (menuItemId, quantity) => {
    if (!requireCustomerAuth()) return
    try {
      await apiRequest('/customer/cart/manage.php', {
        method: 'POST',
        body: { action: 'update', menu_item_id: menuItemId, quantity },
      })
      await fetchCart()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }, [requireCustomerAuth, fetchCart, showToast])

  const removeItem = useCallback(async (menuItemId) => {
    if (!requireCustomerAuth()) return
    try {
      await apiRequest('/customer/cart/manage.php', {
        method: 'POST',
        body: { action: 'remove', menu_item_id: menuItemId },
      })
      await fetchCart()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }, [requireCustomerAuth, fetchCart, showToast])

  const clearCart = useCallback(async () => {
    if (!requireCustomerAuth()) return
    try {
      await apiRequest('/customer/cart/manage.php', {
        method: 'POST',
        body: { action: 'clear' },
      })
      setPromoCode('')
      await fetchCart('')
    } catch (err) {
      showToast(err.message, 'error')
    }
  }, [requireCustomerAuth, fetchCart, showToast])

  const applyPromo = useCallback(async (code) => {
    setPromoCode(code)
    await fetchCart(code)
  }, [fetchCart])

  const getItemQuantity = useCallback((menuItemId) => {
    const found = cart.items.find((i) => i.menu_item_id === menuItemId)
    return found ? found.quantity : 0
  }, [cart.items])

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        promoCode,
        authPromptOpen,
        setAuthPromptOpen,
        fetchCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        applyPromo,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}
