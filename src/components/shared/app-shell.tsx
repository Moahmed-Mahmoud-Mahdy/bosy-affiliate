'use client'

import { useEffect } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { MarketerSidebar } from '@/components/marketer/marketer-sidebar'
import { AppHeader } from '@/components/shared/app-header'
import { AuthScreen } from '@/components/auth/auth-screen'
import { cn } from '@/lib/utils'
import { Sparkles } from 'lucide-react'

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, loading, refresh } = useAuthStore()
  const { sidebarOpen, toggleSidebar } = useUIStore()
  const { t, isRTL } = useT()

  useEffect(() => {
    refresh()
  }, [refresh])

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-6">
        <div className="relative">
          <div className="absolute inset-0 animate-pulse bg-gold-gradient rounded-full blur-xl opacity-60" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gold">
            <Sparkles className="h-8 w-8 text-brand-brown" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground">Bosy Affiliate</p>
          <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AuthScreen />
  }

  const isAdmin = user.role === 'ADMIN'

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      <div className="flex min-h-screen">
        {/* Sidebar - uses logical positioning (start = left in LTR, right in RTL) */}
        <aside
          className={cn(
            'fixed inset-y-0 start-0 z-50 w-64 transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0',
            sidebarOpen
              ? 'translate-x-0'
              : isRTL
                ? 'translate-x-full lg:translate-x-0'
                : '-translate-x-full lg:translate-x-0'
          )}
        >
          {isAdmin ? <AdminSidebar /> : <MarketerSidebar />}
        </aside>

        {/* Main content */}
        <div className="flex flex-1 flex-col min-w-0">
          <AppHeader />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}
