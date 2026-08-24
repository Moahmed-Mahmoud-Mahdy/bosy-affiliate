'use client'

import { useEffect } from 'react'
import { useI18nStore } from '@/stores/i18n-store'
import { getDir } from '@/lib/i18n'

/**
 * Applies the saved locale's dir/lang to <html> on mount.
 * Renders nothing. Placed at the root of the body.
 */
export function I18nInit() {
  const locale = useI18nStore((s) => s.locale)

  useEffect(() => {
    const dir = getDir(locale)
    document.documentElement.dir = dir
    document.documentElement.lang = locale
  }, [locale])

  return null
}
