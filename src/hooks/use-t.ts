'use client'

import { useI18nStore } from '@/stores/i18n-store'
import { Locale, getDir } from '@/lib/i18n'

export function useT() {
  const { locale, t, setLocale, toggleLocale } = useI18nStore()
  const dir = getDir(locale)
  const isRTL = dir === 'rtl'
  const isArabic = locale === 'ar'

  return { t, locale, setLocale, toggleLocale, dir, isRTL, isArabic }
}

// Re-export for convenience
export type { Locale }
