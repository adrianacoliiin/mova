import api from '../lib/api.js'

// ── Auth ──────────────────────────────────────────────────────
export const authService = {
  register: (data)  => api.post('/auth/register', data),
  login:    (data)  => api.post('/auth/login', data),
  me:       ()      => api.get('/auth/me'),
}

// ── Hábitos ───────────────────────────────────────────────────
export const habitsService = {
  getAll:   ()            => api.get('/habits'),
  getToday: ()            => api.get('/habits/today'),
  create:   (data)        => api.post('/habits', data),
  update:   (id, data)    => api.patch(`/habits/${id}`, data),
  delete:   (id)          => api.delete(`/habits/${id}`),
  checkIn:  (id, note)    => api.post(`/habits/${id}/checkin`, { note }),
}

// ── Estadísticas ──────────────────────────────────────────────
export const statsService = {
  weekly:  ()           => api.get('/stats/weekly'),
  heatmap: (months = 3) => api.get(`/stats/heatmap?months=${months}`),
  habits:  ()           => api.get('/stats/habits'),
}

// ── Gamificación ──────────────────────────────────────────────
export const gamificationService = {
  profile:    ()   => api.get('/gamification/profile'),
  badges:     ()   => api.get('/gamification/badges'),
  challenges: ()   => api.get('/gamification/challenges'),
  joinChallenge: (id) => api.post(`/gamification/challenges/${id}/join`),
}