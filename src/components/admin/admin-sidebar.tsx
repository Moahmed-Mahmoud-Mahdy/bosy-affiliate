'use client'

import { useUIStore, AdminView } from '@/stores/ui-store'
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

const navItems: { view: AdminView; label: string; icon: any }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { view: 'products', label: 'Products', icon: Package },
  { view: 'categories', label: 'Categories', icon: Tags },
  { view: 'offers', label: 'Offers', icon: Percent },
  { view: 'marketers', label: 'Marketers', icon: Users },
  { view: 'orders', label: 'All Orders', icon: ShoppingCart },
  { view: 'commission-orders', label: 'Commission Orders', icon: ScrollText },
  { view: 'payments', label: 'Payments', icon: Receipt },
  { view: 'shipping', label: 'Shipping', icon: Truck },
  { view: 'earnings', label: 'Earnings', icon: Wallet },
  { view: 'analytics', label: 'Analytics', icon: BarChart3 },
  { view: 'notifications', label: 'Notifications', icon: Bell },
  { view: 'audit-logs', label: 'Audit Logs', icon: ScrollText },
  { view: 'settings', label: 'Settings', icon: Settings },
]

export function AdminSidebar() {
  const { view, setView, setSidebarOpen } = useUIStore()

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
            <p className="text-[10px] uppercase tracking-wider text-brand-gold">Affiliate</p>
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
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-lg bg-white/5 p-3">
          <p className="text-xs text-brand-cream/60">Administrator Panel</p>
          <p className="mt-0.5 text-sm font-semibold text-brand-gold">Bosy Affiliate v1.0</p>
        </div>
      </div>
    </div>
  )
}
