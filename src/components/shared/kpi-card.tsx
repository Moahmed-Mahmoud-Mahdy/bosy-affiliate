'use client'

import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { LucideIcon } from 'lucide-react'

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon?: LucideIcon
  trend?: { value: string; positive?: boolean }
  variant?: 'default' | 'gold' | 'dark' | 'red'
  className?: string
}

export function KpiCard({ title, value, subtitle, icon: Icon, trend, variant = 'default', className }: KpiCardProps) {
  const variantStyles = {
    default: 'bg-card',
    gold: 'bg-brand-gold text-brand-brown border-primary/30',
    dark: 'bg-brand-brown text-brand-cream border-brand-brown',
    red: 'bg-brand-red text-white border-brand-red',
  }

  return (
    <Card className={cn('overflow-hidden transition-all hover:shadow-lg', variantStyles[variant], className)}>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className={cn('text-sm font-medium truncate', variant === 'default' ? 'text-muted-foreground' : 'opacity-80')}>
              {title}
            </p>
            <p className="mt-2 text-2xl font-bold tracking-tight truncate">
              {value}
            </p>
            {subtitle && (
              <p className={cn('mt-1 text-xs', variant === 'default' ? 'text-muted-foreground' : 'opacity-70')}>
                {subtitle}
              </p>
            )}
            {trend && (
              <p className={cn(
                'mt-2 text-xs font-medium',
                trend.positive === undefined ? '' : trend.positive ? 'text-emerald-600' : 'text-red-600'
              )}>
                {trend.value}
              </p>
            )}
          </div>
          {Icon && (
            <div className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              variant === 'default' ? 'bg-primary/10 text-primary' : 'bg-white/20'
            )}>
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
