export function normalizeRole(role) {
  return String(role || '').trim().toLowerCase()
}

export function getDefaultRouteForRole(role) {
  const normalized = normalizeRole(role)
  if (normalized === 'admin') return '/admin/dashboard'
  if (normalized === 'restaurant') return '/restaurant/dashboard'
  if (normalized === 'customer') return '/customer/dashboard'
  return '/'
}

export function isPathAllowedForRole(pathname, role) {
  const path = String(pathname || '').trim()
  const normalized = normalizeRole(role)

  if (!path || path === '/login' || path === '/register' || path === '/403') {
    return false
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return normalized === 'admin'
  }
  if (path === '/restaurant' || path.startsWith('/restaurant/')) {
    return normalized === 'restaurant'
  }
  if (
    path === '/cart' ||
    path === '/checkout' ||
    path === '/orders' ||
    path.startsWith('/orders/') ||
    path === '/customer' ||
    path.startsWith('/customer/') ||
    path === '/profile'
  ) {
    return normalized === 'customer'
  }
  return true
}
