'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Locale, DEFAULT_LOCALE, getDir, translate } from '@/lib/i18n'

interface I18nState {
  locale: Locale
  setLocale: (locale: Locale) => void
  toggleLocale: () => void
  t: (key: string, params?: Record<string, string | number>) => string
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set, get) => ({
      locale: DEFAULT_LOCALE,
      setLocale: (locale) => {
        set({ locale })
        // Apply dir/lang to document
        if (typeof document !== 'undefined') {
          const dir = getDir(locale)
          document.documentElement.dir = dir
          document.documentElement.lang = locale
        }
      },
      toggleLocale: () => {
        const current = get().locale
        const next = current === 'en' ? 'ar' : 'en'
        get().setLocale(next)
      },
      t: (key, params) => translate(get().locale, key, params),
    }),
    {
      name: 'bosy-locale',
      partialize: (state) => ({ locale: state.locale }),
      onRehydrateStorage: () => (state) => {
        if (state && typeof document !== 'undefined') {
          const dir = getDir(state.locale)
          document.documentElement.dir = dir
          document.documentElement.lang = state.locale
        }
      },
    }
  )
)
