import { create } from 'zustand'

interface Admin {
  id: number
  username: string
  full_name: string
  is_super_admin: boolean
}

interface AuthStore {
  token: string | null
  admin: Admin | null
  setAuth: (token: string, admin: Admin) => void
  logout: () => void
  initFromStorage: () => void
}

export const useAuthStore = create<AuthStore>((set) => ({
  token: null,
  admin: null,

  setAuth: (token, admin) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('rescue_admin_token', token)
      localStorage.setItem('rescue_admin_info', JSON.stringify(admin))
    }
    set({ token, admin })
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('rescue_admin_token')
      localStorage.removeItem('rescue_admin_info')
    }
    set({ token: null, admin: null })
  },

  initFromStorage: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('rescue_admin_token')
      const adminStr = localStorage.getItem('rescue_admin_info')
      if (token && adminStr) {
        try {
          set({ token, admin: JSON.parse(adminStr) })
        } catch {}
      }
    }
  },
}))
