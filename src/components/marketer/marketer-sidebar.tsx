'use client'

import { useUIStore, MarketerView } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { cn } from '@/lib/utils'
import { Sparkles, X } from 'lucide-react'
import {
  LayoutDashboard,
  Store,
  ShoppingCart,
  PlusCircle,
  Wallet,
  BarChart3,
  Bell,
  User,
} from 'lucide-react'
import { Button } from '@/components/ui/button'

const navItems: { view: MarketerView; labelKey: string; icon: any }[] = [
  { view: 'dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { view: 'marketplace', labelKey: 'nav.marketplace', icon: Store },
  { view: 'my-orders', labelKey: 'nav.myOrders', icon: ShoppingCart },
  { view: 'create-commission-order', labelKey: 'nav.commissionOrder', icon: PlusCircle },
  { view: 'wallet', labelKey: 'nav.wallet', icon: Wallet },
  { view: 'analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { view: 'notifications', labelKey: 'common.notifications', icon: Bell },
  { view: 'profile', labelKey: 'common.profile', icon: User },
]

export function MarketerSidebar() {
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
          <p className="text-xs text-brand-cream/60">{t('role.marketerPortal')}</p>
          <p className="mt-0.5 text-sm font-semibold text-brand-gold">{t('footer.version')}</p>
        </div>
      </div>
    </div>
  )
}
