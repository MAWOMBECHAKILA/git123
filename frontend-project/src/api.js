const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function getToken() {
  return localStorage.getItem('sms_token')
}

async function request(method, path, body) {
  const token = getToken()
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`
  }
  if (body) options.body = JSON.stringify(body)

  const res = await fetch(`${BASE_URL}${path}`, options)
  const data = await res.json()

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('sms_token')
      localStorage.removeItem('sms_user')
      window.location.href = '/login'
    }
    throw new Error(data.error || `Request failed with status ${res.status}`)
  }
  return data
}

const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  del: (path) => request('DELETE', path),
}

export default api
