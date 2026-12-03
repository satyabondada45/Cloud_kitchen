import { useCallback, useEffect, useState } from 'react'
import { apiRequest, setCsrfToken } from '../services/api'
import { AuthContext } from './contexts'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiRequest('/auth/me.php')
      setUser(res.data.user)
      setCsrfToken(res.data.csrf_token || '')
    } catch {
      setUser(null)
      setCsrfToken('')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    apiRequest('/auth/me.php')
      .then((res) => {
        if (!active) return
        setUser(res.data.user)
        setCsrfToken(res.data.csrf_token || '')
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        setCsrfToken('')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const login = useCallback(async (email, password) => {
    const res = await apiRequest('/auth/login.php', {
      method: 'POST',
      body: { email, password },
    })
    setUser(res.data.user)
    setCsrfToken(res.data.csrf_token || '')
    return res.data.user
  }, [])

  const register = useCallback(async (payload) => {
    const res = await apiRequest('/auth/register.php', {
      method: 'POST',
      body: payload,
    })
    return res
  }, [])

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout.php', { method: 'POST', body: {} })
    } finally {
      setUser(null)
      setCsrfToken('')
    }
  }, [])

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === 'admin',
    isRestaurant: user?.role === 'restaurant',
    isCustomer: user?.role === 'customer',
    login,
    register,
    logout,
    refreshSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
