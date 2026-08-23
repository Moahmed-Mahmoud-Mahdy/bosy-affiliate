'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Mail, Lock, AlertCircle, Sparkles } from 'lucide-react'
import { toast } from 'sonner'

export function LoginForm() {
  const { setUser } = useAuthStore()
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
      if (!res.ok) throw new Error(data.error || 'Login failed')
      setUser(data.user)
      toast.success(`Welcome back, ${data.user.name}!`)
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
        <h2 className="text-2xl font-bold tracking-tight">Welcome back</h2>
        <p className="text-sm text-muted-foreground">Sign in to your Bosy Affiliate account</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <div className="relative">
          <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            className="pl-9"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            className="pl-9"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </div>
      </div>

      <Button type="submit" className="w-full bg-brand-brown hover:bg-brand-brown/90 text-brand-cream" disabled={loading}>
        {loading ? 'Signing in...' : 'Sign In'}
      </Button>

      {/* Demo credentials */}
      <Card className="border-primary/20 bg-primary/5 p-3">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          Quick Demo Login
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillDemo('admin')}
            className="rounded-md border bg-card px-3 py-1.5 text-left text-xs transition-colors hover:border-primary"
          >
            <p className="font-medium">Admin</p>
            <p className="text-muted-foreground">admin@bosy.com</p>
          </button>
          <button
            type="button"
            onClick={() => fillDemo('marketer')}
            className="rounded-md border bg-card px-3 py-1.5 text-left text-xs transition-colors hover:border-primary"
          >
            <p className="font-medium">Marketer</p>
            <p className="text-muted-foreground">ahmed@marketer.com</p>
          </button>
        </div>
      </Card>
    </form>
  )
}
