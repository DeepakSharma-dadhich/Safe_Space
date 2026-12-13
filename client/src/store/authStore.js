import { create } from 'zustand'
import { disconnectSocket } from '../services/socketService'

const normalizeUser = (user) => {
  if (!user) return null
  const id = user.id || user._id
  return { ...user, id, _id: id }
}

const storedUser = (() => {
  try {
    return normalizeUser(JSON.parse(localStorage.getItem('user')))
  } catch {
    return null
  }
})()

export const useAuthStore = create((set) => ({
  token: localStorage.getItem('token') || null,
  user: storedUser,

  setAuth: (token, user) => {
    const normalized = normalizeUser(user)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(normalized))
    set({ token, user: normalized })
  },

  updateUser: (updates) =>
    set((state) => {
      const merged = normalizeUser({ ...state.user, ...updates })
      localStorage.setItem('user', JSON.stringify(merged))
      return { user: merged }
    }),

  logout: () => {
    disconnectSocket()
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    set({ token: null, user: null })
  }
}))