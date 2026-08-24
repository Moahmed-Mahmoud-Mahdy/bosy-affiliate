'use client'

import { useUIStore, AdminView } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { cn } from '@/lib/utils'
import { Sparkles } from 'lucide-react'
import {
  LayoutDashboard,
  Package,
  Tags,
  Percent,
  Users,
  ShoppingCart,
  Receipt,
  Truck,
  Wallet,
  BarChart3,
  Bell,
  ScrollText,
  Settings,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const navItems: { view: AdminView; labelKey: string; icon: any }[] = [
  { view: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { view: 'products', labelKey: 'nav.products', icon: Package },
  { view: 'categories', labelKey: 'nav.categories', icon: Tags },
  { view: 'offers', labelKey: 'nav.offers', icon: Percent },
  { view: 'marketers', labelKey: 'nav.marketers', icon: Users },
  { view: 'orders', labelKey: 'nav.allOrders', icon: ShoppingCart },
  { view: 'commission-orders', labelKey: 'nav.commissionOrders', icon: ScrollText },
  { view: 'payments', labelKey: 'nav.payments', icon: Receipt },
  { view: 'shipping', labelKey: 'nav.shipping', icon: Truck },
  { view: 'earnings', labelKey: 'nav.earnings', icon: Wallet },
  { view: 'analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { view: 'notifications', labelKey: 'common.notifications', icon: Bell },
  { view: 'audit-logs', labelKey: 'nav.auditLogs', icon: ScrollText },
  { view: 'settings', labelKey: 'common.settings', icon: Settings },
]

export function AdminSidebar() {
  const { view, setView, setSidebarOpen } = useUIStore()
  const { t } = useT()

  return (
    <div className="flex h-full flex-col bg-brand-brown text-brand-cream">
      {/* Logo */}
      <div className="flex h-16 items-center justify-between gap-2 border-b border-white/10 px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gold">
            <Sparkles className="h-5 w-5 text-brand-brown" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Bosy</p>
            <p className="text-[10px] uppercase tracking-wider text-brand-gold">{t('auth.brandTagline')}</p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-brand-cream hover:bg-white/10 lg:hidden h-8 w-8"
          onClick={() => setSidebarOpen(false)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active = view === item.view
          return (
            <button
              key={item.view}
              onClick={() => setView(item.view)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-brand-gold text-brand-brown shadow-sm'
                  : 'text-brand-cream/80 hover:bg-white/5 hover:text-brand-cream'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.labelKey)}</span>
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg bg-white/5 p-3">
          <p className="text-xs text-brand-cream/60">{t('role.adminPanel')}</p>
          <p className="mt-0.5 text-sm font-semibold text-brand-gold">{t('footer.version')}</p>
        </div>
      </div>
    </div>
  )
}
