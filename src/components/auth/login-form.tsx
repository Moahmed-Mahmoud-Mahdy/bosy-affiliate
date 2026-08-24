'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { useT } from '@/hooks/use-t'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Mail, Lock, AlertCircle, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

export function LoginForm() {
  const { setUser } = useAuthStore()
  const { t } = useT()
  const [loading, setLoading] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('auth.loginFailed'))
      setUser(data.user)
      toast.success(t('auth.welcomeBackName', { name: data.user.name }))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (type: 'admin' | 'marketer') => {
    setEmail(type === 'admin' ? 'admin@bosy.com' : 'ahmed@marketer.com')
    setPassword(type === 'admin' ? 'admin123' : 'marketer123')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight">{t('auth.login.welcomeBack')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.login.subtitle')}</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">{t('common.email')}</Label>
        <div className="relative">
          <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            className="ps-9"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            dir="ltr"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">{t('register.password')}</Label>
        <div className="relative">
          <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            className="ps-9"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            dir="ltr"
          />
        </div>
      </div>

      <Button type="submit" className="w-full bg-brand-brown hover:bg-brand-brown/90 text-brand-cream" disabled={loading}>
        {loading ? t('auth.signingIn') : t('common.signIn')}
      </Button>

      {/* Demo credentials */}
      <Card className="border-primary/20 bg-primary/5 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          {t('auth.demoLogin')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillDemo('admin')}
            className="rounded-md border bg-card px-3 py-1.5 text-start text-xs transition-colors hover:border-primary"
          >
            <p className="font-medium">{t('role.admin')}</p>
            <p className="text-muted-foreground keep-ltr">admin@bosy.com</p>
          </button>
          <button
            type="button"
            onClick={() => fillDemo('marketer')}
            className="rounded-md border bg-card px-3 py-1.5 text-start text-xs transition-colors hover:border-primary"
          >
            <p className="font-medium">{t('role.marketer')}</p>
            <p className="text-muted-foreground keep-ltr">ahmed@marketer.com</p>
          </button>
        </div>
      </Card>
    </form>
  )
}
