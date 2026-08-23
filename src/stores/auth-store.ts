'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: 'ADMIN' | 'MARKETER'
  status: string
  phone?: string | null
  governorate?: string | null
  city?: string | null
  address?: string | null
  avatar?: string | null
}

interface AuthState {
  user: AuthUser | null
  loading: boolean
  setUser: (user: AuthUser | null) => void
  setLoading: (loading: boolean) => void
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      loading: true,
      setUser: (user) => set({ user, loading: false }),
      setLoading: (loading) => set({ loading }),
      logout: async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST' })
        } catch {}
        set({ user: null })
      },
      refresh: async () => {
        try {
          const res = await fetch('/api/auth/me')
          if (res.ok) {
            const data = await res.json()
            set({ user: data.user, loading: false })
          } else {
            set({ user: null, loading: false })
          }
        } catch {
          set({ user: null, loading: false })
        }
      },
    }),
    {
      name: 'bosy-auth',
      partialize: (state) => ({ user: state.user }),
    }
  )
)
