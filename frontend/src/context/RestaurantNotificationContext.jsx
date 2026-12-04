import { useCallback, useEffect, useRef, useState } from 'react'
import { RestaurantNotificationContext } from './contexts'
import { useAuth } from '../hooks/useAuth'
import { apiRequest } from '../services/api'
import { playNewOrderChime, unlockNotificationAudio } from '../utils/notificationSound'

const MUTE_STORAGE_KEY = 'sobha_kitchen_sound_muted'
const POLL_INTERVAL_MS = 3000

export function RestaurantNotificationProvider({ children }) {
  const { isAuthenticated, isRestaurant, user } = useAuth()
  const restaurantId = user?.restaurant_id || user?.id || null

  const [unreadOrders, setUnreadOrders] = useState([])
  const [recentOrders, setRecentOrders] = useState([])
  const [activePopups, setActivePopups] = useState([])
  const [baselineRestaurantId, setBaselineRestaurantId] = useState(null)
  const [muted, setMuted] = useState(() => {
    try {
      return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1'
    } catch {
      return false
    }
  })

  const baselineReady = Boolean(isAuthenticated && isRestaurant && restaurantId && baselineRestaurantId === restaurantId)

  const cursorIdRef = useRef(0)
  const notifiedIdsRef = useRef(new Set())
  const inFlightRef = useRef(false)
  const mutedRef = useRef(muted)

  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  // Unlock Web Audio cleanly on first user interaction
  useEffect(() => {
    if (!isAuthenticated || !isRestaurant) return undefined
    const unlock = () => unlockNotificationAudio()
    window.addEventListener('pointerdown', unlock, { passive: true, once: true })
    window.addEventListener('keydown', unlock, { passive: true, once: true })
    return () => {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [isAuthenticated, isRestaurant])

  // Initialize baseline of already-existing DB orders on login/refresh so old orders never popup as new
  useEffect(() => {
    if (!isAuthenticated || !isRestaurant || !restaurantId) {
      cursorIdRef.current = 0
      notifiedIdsRef.current = new Set()
      return undefined
    }

    let active = true
    notifiedIdsRef.current = new Set()

    apiRequest('/restaurant/notifications.php')
      .then((res) => {
        if (!active) return
        cursorIdRef.current = Number(res.data?.baseline_order_id || 0)
        setUnreadOrders([])
        setRecentOrders([])
        setActivePopups([])
        setBaselineRestaurantId(restaurantId)
      })
      .catch(() => {
        if (active) {
          cursorIdRef.current = 0
          setBaselineRestaurantId(restaurantId)
        }
      })

    return () => {
      active = false
    }
  }, [isAuthenticated, isRestaurant, restaurantId])

  // Poll every 3 seconds after baseline is established
  useEffect(() => {
    if (!isAuthenticated || !isRestaurant || !baselineReady) return undefined

    let active = true

    const pollOnce = async () => {
      if (!active || inFlightRef.current) return
      inFlightRef.current = true
      try {
        const res = await apiRequest(`/restaurant/notifications.php?since_id=${cursorIdRef.current}`)
        if (!active) return

        const incoming = res.data?.notifications || []
        const safeCursor = Number(res.data?.safe_cursor_id || cursorIdRef.current)
        if (safeCursor > cursorIdRef.current) {
          cursorIdRef.current = safeCursor
        }

        const genuinelyNew = incoming.filter((ord) => {
          if (!ord || !ord.id) return false
          if (ord.status === 'cancelled') return false
          if (notifiedIdsRef.current.has(ord.id)) return false
          return true
        })

        if (genuinelyNew.length > 0) {
          for (const ord of genuinelyNew) {
            notifiedIdsRef.current.add(ord.id)
          }

          setActivePopups((prev) => {
            const existingIds = new Set(prev.map((p) => p.id))
            const additions = genuinelyNew.filter((o) => !existingIds.has(o.id))
            return [...additions, ...prev].slice(0, 6)
          })

          setUnreadOrders((prev) => {
            const existingIds = new Set(prev.map((p) => p.id))
            const additions = genuinelyNew.filter((o) => !existingIds.has(o.id))
            return [...additions, ...prev]
          })

          setRecentOrders((prev) => {
            const existingIds = new Set(prev.map((p) => p.id))
            const additions = genuinelyNew.filter((o) => !existingIds.has(o.id))
            return [...additions, ...prev].slice(0, 20)
          })

          if (!mutedRef.current) {
            playNewOrderChime()
          }

          window.dispatchEvent(new CustomEvent('restaurant:new-orders', { detail: genuinelyNew }))
        }
      } catch {
        // Silent retry on next interval so transient network blips do not disrupt staff
      } finally {
        inFlightRef.current = false
      }
    }

    const timer = window.setInterval(pollOnce, POLL_INTERVAL_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [isAuthenticated, isRestaurant, baselineReady])

  const toggleMuted = useCallback(() => {
    setMuted((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0')
      } catch {
        // ignore storage errors
      }
      if (!next) {
        unlockNotificationAudio()
      }
      return next
    })
  }, [])

  const dismissPopup = useCallback((orderId) => {
    setActivePopups((prev) => prev.filter((o) => o.id !== orderId))
  }, [])

  const markOrderRead = useCallback((orderId) => {
    setUnreadOrders((prev) => prev.filter((o) => o.id !== orderId))
  }, [])

  const markAllRead = useCallback(() => {
    setUnreadOrders([])
  }, [])

  return (
    <RestaurantNotificationContext.Provider
      value={{
        unreadOrders,
        unreadCount: unreadOrders.length,
        recentOrders,
        activePopups,
        muted,
        toggleMuted,
        dismissPopup,
        markOrderRead,
        markAllRead,
      }}
    >
      {children}
    </RestaurantNotificationContext.Provider>
  )
}
