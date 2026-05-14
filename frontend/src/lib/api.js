import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api'

const api = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
})

// Adjuntar token JWT en cada request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('mova_token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Manejar 401 globalmente — redirigir al login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('mova_token')
      localStorage.removeItem('mova_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api