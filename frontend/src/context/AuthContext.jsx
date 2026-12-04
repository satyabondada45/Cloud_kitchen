import { useCallback, useEffect, useState } from 'react'
import {
  apiRequest,
  clearAuthCredentials,
  getAuthToken,
  registerUnauthorizedHandler,
  setAuthToken,
  setCsrfToken,
} from '../services/api'
import { normalizeRole } from '../utils/roles'
import { AuthContext } from './contexts'

function normalizeUserPayload(rawUser) {
  if (!rawUser) return null
  return {
    ...rawUser,
    role: normalizeRole(rawUser.role),
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setUser(null)
      clearAuthCredentials()
    })
  }, [])

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiRequest('/auth/me.php')
      const normalized = normalizeUserPayload(res.data.user)
      setUser(normalized)
      if (res.data.token) setAuthToken(res.data.token)
      setCsrfToken(res.data.csrf_token || '')
    } catch {
      setUser(null)
      clearAuthCredentials()
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    const hasToken = Boolean(getAuthToken())
    const endpoint = hasToken ? '/auth/me.php' : '/auth/me.php?passive=1'
    apiRequest(endpoint)
      .then((res) => {
        if (!active) return
        if (res.data?.user) {
          setUser(normalizeUserPayload(res.data.user))
          if (res.data.token) setAuthToken(res.data.token)
          setCsrfToken(res.data.csrf_token || '')
        } else {
          setUser(null)
          clearAuthCredentials()
        }
      })
      .catch(() => {
        if (!active) return
        setUser(null)
        clearAuthCredentials()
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
    const normalized = normalizeUserPayload(res.data.user)
    setUser(normalized)
    setAuthToken(res.data.token || '')
    setCsrfToken(res.data.csrf_token || '')
    return normalized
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
      clearAuthCredentials()
    }
  }, [])

  const role = normalizeRole(user?.role)

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: role === 'admin',
    isRestaurant: role === 'restaurant',
    isCustomer: role === 'customer',
    login,
    register,
    logout,
    refreshSession,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
