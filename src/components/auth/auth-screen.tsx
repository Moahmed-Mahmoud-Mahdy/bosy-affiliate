'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { useT } from '@/hooks/use-t'
import { LoginForm } from '@/components/auth/login-form'
import { RegisterForm } from '@/components/auth/register-form'
import { LanguageSwitcher } from '@/components/shared/language-switcher'
import { Sparkles, Store, Wallet, TrendingUp, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const { user } = useAuthStore()
  const { t } = useT()

  // If marketer is pending/rejected, show status screen
  if (user && user.role === 'MARKETER' && (user.status === 'PENDING' || user.status === 'REJECTED')) {
    return <PendingApproval status={user.status} onLogout={async () => {
      await fetch('/api/auth/logout', { method: 'POST' })
      window.location.reload()
    }} />
  }

  const features = [
    { icon: Store, title: t('auth.feature.marketplace'), desc: t('auth.feature.marketplaceDesc') },
    { icon: TrendingUp, title: t('auth.feature.price'), desc: t('auth.feature.priceDesc') },
    { icon: Wallet, title: t('auth.feature.paid'), desc: t('auth.feature.paidDesc') },
    { icon: ShieldCheck, title: t('auth.feature.secure'), desc: t('auth.feature.secureDesc') },
  ]

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Brand showcase */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between overflow-hidden bg-brand-brown p-12 text-brand-cream">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, #b89b5e 0%, transparent 50%), radial-gradient(circle at 80% 70%, #5b0a19 0%, transparent 50%)'
        }} />
        <div className="absolute top-0 end-0 w-96 h-96 bg-brand-gold/10 rounded-full blur-3xl -mr-32 -mt-32" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold">
              <Sparkles className="h-6 w-6 text-brand-brown" />
            </div>
            <div>
              <p className="text-xl font-bold">Bosy</p>
              <p className="text-xs uppercase tracking-widest text-brand-gold">{t('auth.brandTagline')}</p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold leading-tight">
            {t('auth.heroTitle', { highlight: t('auth.heroHighlight') })}
          </h1>
          <p className="mt-4 text-lg text-brand-cream/80">
            {t('auth.heroSubtitle')}
          </p>

          <div className="mt-8 space-y-4">
            {features.map((item) => {
              const Icon = item.icon
              return (
                <div key={item.title} className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10">
                    <Icon className="h-5 w-5 text-brand-gold" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{item.title}</p>
                    <p className="text-xs text-brand-cream/60">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="relative z-10 text-xs text-brand-cream/40">
          {t('auth.copyright')}
        </div>
      </div>

      {/* Right side - Auth form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-12 bg-background relative">
        {/* Language switcher (mobile) */}
        <div className="absolute top-4 end-4 lg:hidden">
          <LanguageSwitcher compact />
        </div>

        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gold">
                <Sparkles className="h-5 w-5 text-brand-brown" />
              </div>
              <div>
                <p className="text-lg font-bold">Bosy</p>
                <p className="text-[10px] uppercase tracking-widest text-primary">{t('auth.brandTagline')}</p>
              </div>
            </div>
          </div>

          {/* Toggle */}
          <div className="mb-6 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            <button
              onClick={() => setMode('login')}
              className={cn(
                'rounded-md py-2 text-sm font-medium transition-all',
                mode === 'login' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
              )}
            >
              {t('common.signIn')}
            </button>
            <button
              onClick={() => setMode('register')}
              className={cn(
                'rounded-md py-2 text-sm font-medium transition-all',
                mode === 'register' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
              )}
            >
              {t('common.register')}
            </button>
          </div>

          {mode === 'login' ? <LoginForm /> : <RegisterForm onSwitchToLogin={() => setMode('login')} />}
        </div>
      </div>
    </div>
  )
}

function PendingApproval({ status, onLogout }: { status: string; onLogout: () => Promise<void> }) {
  const { t } = useT()
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 relative">
      <div className="absolute top-4 end-4">
        <LanguageSwitcher compact />
      </div>
      <div className="max-w-md w-full text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gold">
          <Sparkles className="h-8 w-8 text-brand-brown" />
        </div>
        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          {status === 'PENDING' ? (
            <>
              <h1 className="text-2xl font-bold">{t('auth.pending.title')}</h1>
              <p className="mt-3 text-muted-foreground">
                {t('auth.pending.message')}
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-destructive">{t('auth.rejected.title')}</h1>
              <p className="mt-3 text-muted-foreground">
                {t('auth.rejected.message')}
              </p>
            </>
          )}
          <button
            onClick={() => onLogout()}
            className="mt-6 w-full rounded-lg bg-brand-brown px-4 py-2.5 text-sm font-medium text-brand-cream transition-colors hover:bg-brand-brown/90"
          >
            {t('common.signOut')}
          </button>
        </div>
      </div>
    </div>
  )
}
