const TOKEN_STORAGE_KEY = 'ck_auth_bearer_token'
const CSRF_STORAGE_KEY = 'ck_auth_csrf_token'

let authTokenMemory = ''
let csrfTokenMemory = ''
let unauthorizedHandler = null

function readStorage(key) {
  try {
    return window.localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function writeStorage(key, value) {
  try {
    if (value) {
      window.localStorage.setItem(key, value)
    } else {
      window.localStorage.removeItem(key)
    }
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

authTokenMemory = readStorage(TOKEN_STORAGE_KEY)
csrfTokenMemory = readStorage(CSRF_STORAGE_KEY)

export function setAuthToken(token) {
  authTokenMemory = token || ''
  writeStorage(TOKEN_STORAGE_KEY, authTokenMemory)
}

export function getAuthToken() {
  return authTokenMemory || readStorage(TOKEN_STORAGE_KEY)
}

export function setCsrfToken(token) {
  csrfTokenMemory = token || ''
  writeStorage(CSRF_STORAGE_KEY, csrfTokenMemory)
}

export function getCsrfToken() {
  return csrfTokenMemory || readStorage(CSRF_STORAGE_KEY)
}

export function clearAuthCredentials() {
  setAuthToken('')
  setCsrfToken('')
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

export function buildApiUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path
  }
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}${clean}`
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body = null, headers = {} } = options
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const upperMethod = method.toUpperCase()

  const requestHeaders = { ...headers }
  // Never force Content-Type for FormData so the browser sets the multipart boundary
  if (!isFormData && body !== null && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  const token = getAuthToken()
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  const csrf = getCsrfToken()
  if (csrf && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(upperMethod)) {
    requestHeaders['X-CSRF-Token'] = csrf
  }

  const response = await fetch(buildApiUrl(path), {
    method: upperMethod,
    credentials: 'include',
    headers: requestHeaders,
    body: body === null ? undefined : isFormData ? body : JSON.stringify(body),
  })

  let payload
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    payload = await response.json()
  } else {
    const text = await response.text()
    payload = { success: response.ok, message: text || 'Unexpected server response' }
  }

  if (!response.ok || !payload?.success) {
    const isAuthProbe =
      path.includes('/auth/login.php') ||
      path.includes('/auth/register.php') ||
      path.includes('/auth/me.php')

    if (response.status === 401 && !isAuthProbe && unauthorizedHandler) {
      clearAuthCredentials()
      unauthorizedHandler()
    }

    const fallbackMsg =
      response.status === 403
        ? 'Access denied.'
        : `Request failed (${response.status})`

    const err = new Error(payload?.message || fallbackMsg)
    err.status = response.status
    err.errors = payload?.errors || null
    throw err
  }

  return payload
}

export function formatCurrency(amount) {
  const num = Number(amount || 0)
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatTimeDisplay(dateTimeStr) {
  if (!dateTimeStr) return '—'
  const normalized = dateTimeStr.replace(' ', 'T')
  const d = new Date(normalized)
  if (Number.isNaN(d.getTime())) return dateTimeStr
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
}

export function formatDateTimeDisplay(dateTimeStr) {
  if (!dateTimeStr) return '—'
  const normalized = dateTimeStr.replace(' ', 'T')
  const d = new Date(normalized)
  if (Number.isNaN(d.getTime())) return dateTimeStr
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}
