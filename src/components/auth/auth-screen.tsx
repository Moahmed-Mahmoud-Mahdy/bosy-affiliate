'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { LoginForm } from '@/components/auth/login-form'
import { RegisterForm } from '@/components/auth/register-form'
import { Sparkles, Store, Wallet, TrendingUp, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const { user, refresh } = useAuthStore()

  // If marketer is pending/rejected, show status screen
  if (user && user.role === 'MARKETER' && (user.status === 'PENDING' || user.status === 'REJECTED')) {
    return <PendingApproval status={user.status} onLogout={async () => {
      // Clear local state
      await fetch('/api/auth/logout', { method: 'POST' })
      window.location.reload()
    }} />
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left side - Brand showcase */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between overflow-hidden bg-brand-brown p-12 text-brand-cream">
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: 'radial-gradient(circle at 20% 30%, #b89b5e 0%, transparent 50%), radial-gradient(circle at 80% 70%, #5b0a19 0%, transparent 50%)'
        }} />
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-gold/10 rounded-full blur-3xl -mr-32 -mt-32" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-gold">
              <Sparkles className="h-6 w-6 text-brand-brown" />
            </div>
            <div>
              <p className="text-xl font-bold">Bosy</p>
              <p className="text-xs uppercase tracking-widest text-brand-gold">Affiliate Platform</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md">
          <h1 className="text-4xl font-bold leading-tight">
            Turn your network into <span className="text-brand-gold">earnings</span>.
          </h1>
          <p className="mt-4 text-lg text-brand-cream/80">
            Browse premium products, set your own prices, and earn commissions on every successful delivery.
          </p>

          <div className="mt-8 space-y-4">
            {[
              { icon: Store, title: 'Browse Marketplace', desc: 'Access curated products to market' },
              { icon: TrendingUp, title: 'Set Your Price', desc: 'Choose your selling price above base' },
              { icon: Wallet, title: 'Get Paid', desc: 'Earnings available after delivery' },
              { icon: ShieldCheck, title: 'Secure Platform', desc: 'Protected by role-based access' },
            ].map((item) => {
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
          © 2026 Bosy Affiliate. All rights reserved.
        </div>
      </div>

      {/* Right side - Auth form */}
      <div className="flex flex-1 items-center justify-center p-6 sm:p-12 bg-background">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center justify-center lg:hidden">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gold">
                <Sparkles className="h-5 w-5 text-brand-brown" />
              </div>
              <div>
                <p className="text-lg font-bold">Bosy</p>
                <p className="text-[10px] uppercase tracking-widest text-primary">Affiliate Platform</p>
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
              Sign In
            </button>
            <button
              onClick={() => setMode('register')}
              className={cn(
                'rounded-md py-2 text-sm font-medium transition-all',
                mode === 'register' ? 'bg-card shadow-sm text-foreground' : 'text-muted-foreground'
              )}
            >
              Register
            </button>
          </div>

          {mode === 'login' ? <LoginForm /> : <RegisterForm onSwitchToLogin={() => setMode('login')} />}
        </div>
      </div>
    </div>
  )
}

function PendingApproval({ status, onLogout }: { status: string; onLogout: () => Promise<void> }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="max-w-md w-full text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-gold">
          <Sparkles className="h-8 w-8 text-brand-brown" />
        </div>
        <div className="rounded-2xl border bg-card p-8 shadow-sm">
          {status === 'PENDING' ? (
            <>
              <h1 className="text-2xl font-bold">Account Pending Approval</h1>
              <p className="mt-3 text-muted-foreground">
                Thank you for registering! Your account is currently under review by our admin team.
                You'll be notified once your account is approved.
              </p>
            </>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-destructive">Account Rejected</h1>
              <p className="mt-3 text-muted-foreground">
                Unfortunately, your account registration has been rejected. Please contact support for more information.
              </p>
            </>
          )}
          <button
            onClick={() => onLogout()}
            className="mt-6 w-full rounded-lg bg-brand-brown px-4 py-2.5 text-sm font-medium text-brand-cream transition-colors hover:bg-brand-brown/90"
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>
  )
}
