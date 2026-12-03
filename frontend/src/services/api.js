let csrfTokenMemory = '';

export function setCsrfToken(token) {
  csrfTokenMemory = token || '';
}

export function getCsrfToken() {
  return csrfTokenMemory;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export function buildApiUrl(path) {
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${clean}`;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body = null, headers = {} } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const requestHeaders = { ...headers };
  if (!isFormData && body !== null && !requestHeaders['Content-Type']) {
    requestHeaders['Content-Type'] = 'application/json';
  }
  if (csrfTokenMemory && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
    requestHeaders['X-CSRF-Token'] = csrfTokenMemory;
  }

  const response = await fetch(buildApiUrl(path), {
    method,
    credentials: 'include',
    headers: requestHeaders,
    body: body === null ? undefined : isFormData ? body : JSON.stringify(body),
  });

  let payload;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = { success: response.ok, message: text || 'Unexpected server response' };
  }

  if (!response.ok || !payload?.success) {
    const err = new Error(payload?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.errors = payload?.errors || null;
    throw err;
  }

  return payload;
}

export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatTimeDisplay(dateTimeStr) {
  if (!dateTimeStr) return '—';
  const normalized = dateTimeStr.replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

export function formatDateTimeDisplay(dateTimeStr) {
  if (!dateTimeStr) return '—';
  const normalized = dateTimeStr.replace(' ', 'T');
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return dateTimeStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
