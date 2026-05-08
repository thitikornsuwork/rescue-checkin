import axios from 'axios'

const API_BASE = 'http://localhost:4000/api'

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('rescue_admin_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('rescue_admin_token')
        if (!window.location.pathname.includes('/admin/login')) {
          window.location.href = '/admin/login'
        }
      }
    }
    return Promise.reject(err)
  }
)

export default api