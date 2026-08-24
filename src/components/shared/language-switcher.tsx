'use client'

import { useT } from '@/hooks/use-t'
import { useI18nStore } from '@/stores/i18n-store'
import { LOCALES } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Check, Globe } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale } = useT()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={compact ? 'icon' : 'sm'} className="gap-2">
          <Globe className="h-4 w-4" />
          {!compact && (
            <span className="text-sm font-medium">
              {LOCALES.find((l) => l.code === locale)?.nativeName}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        {LOCALES.map((l) => (
          <DropdownMenuItem
            key={l.code}
            onClick={() => useI18nStore.getState().setLocale(l.code)}
            className="flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2">
              <span className="text-base">{l.flag}</span>
              <span className="text-sm">{l.nativeName}</span>
            </span>
            {locale === l.code && <Check className="h-4 w-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
