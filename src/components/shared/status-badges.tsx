'use client'

import { cn } from '@/lib/utils'
import { ORDER_STATUS_CONFIG, PAYMENT_STATUS_CONFIG, MARKETER_STATUS_CONFIG } from '@/lib/status-config'

export function OrderStatusBadge({ status }: { status: string }) {
  const config = ORDER_STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-800 border-gray-300' }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', config.color)}>
      {config.label}
    </span>
  )
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const config = PAYMENT_STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-800 border-gray-300' }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', config.color)}>
      {config.label}
    </span>
  )
}

export function MarketerStatusBadge({ status }: { status: string }) {
  const config = MARKETER_STATUS_CONFIG[status] || { label: status, color: 'bg-gray-100 text-gray-800 border-gray-300' }
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium', config.color)}>
      {config.label}
    </span>
  )
}

export function Badge({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'default' | 'gold' | 'dark' | 'red' | 'success' | 'outline' }) {
  const variants = {
    default: 'bg-secondary text-secondary-foreground',
    gold: 'bg-primary/15 text-primary border border-primary/30',
    dark: 'bg-brand-brown text-brand-cream',
    red: 'bg-brand-red text-white',
    success: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
    outline: 'border border-border text-foreground',
  }
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium', variants[variant])}>
      {children}
    </span>
  )
}
