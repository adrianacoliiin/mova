import { create } from 'zustand'

const getStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem('mova_user')) || null
  } catch {
    return null
  }
}

export const useAuthStore = create((set) => ({
  user:  getStoredUser(),
  token: localStorage.getItem('mova_token') || null,

  login: (user, token) => {
    localStorage.setItem('mova_token', token)
    localStorage.setItem('mova_user', JSON.stringify(user))
    set({ user, token })
  },

  logout: () => {
    localStorage.removeItem('mova_token')
    localStorage.removeItem('mova_user')
    set({ user: null, token: null })
  },

  updateUser: (updates) => set((state) => {
    const updated = { ...state.user, ...updates }
    localStorage.setItem('mova_user', JSON.stringify(updated))
    return { user: updated }
  }),
}))