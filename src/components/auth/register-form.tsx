'use client'

import { useState } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import { useT } from '@/hooks/use-t'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { AlertCircle, Mail, Lock, User, Phone, MapPin } from 'lucide-react'
import { toast } from 'sonner'
import { GOVERNORATES } from '@/lib/status-config'

export function RegisterForm({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const { setUser } = useAuthStore()
  const { t } = useT()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    governorate: '',
    city: '',
    address: '',
    password: '',
    confirmPassword: '',
  })

  function update(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    if (form.password !== form.confirmPassword) {
      setError(t('register.passwordsNoMatch'))
      setLoading(false)
      return
    }

    if (form.password.length < 6) {
      setError(t('register.passwordTooShort'))
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          governorate: form.governorate,
          city: form.city,
          address: form.address,
          password: form.password,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('common.error'))
      setUser(data.user)
      toast.success(t('auth.accountCreated'))
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <h2 className="text-2xl font-bold tracking-tight">{t('auth.register.title')}</h2>
        <p className="text-sm text-muted-foreground">{t('auth.register.subtitle')}</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="name">{t('register.fullName')}</Label>
        <div className="relative">
          <User className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="name" placeholder={t('register.fullNamePlaceholder')} className="ps-9" value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="email">{t('common.email')}</Label>
          <div className="relative">
            <Mail className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="email" type="email" placeholder="you@example.com" className="ps-9" value={form.email} onChange={(e) => update('email', e.target.value)} required dir="ltr" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">{t('common.phone')}</Label>
          <div className="relative">
            <Phone className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="phone" placeholder={t('register.phonePlaceholder')} className="ps-9" value={form.phone} onChange={(e) => update('phone', e.target.value)} required dir="ltr" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="governorate">{t('register.governorate')}</Label>
          <Select value={form.governorate} onValueChange={(v) => update('governorate', v)}>
            <SelectTrigger id="governorate" className="w-full">
              <SelectValue placeholder={t('register.selectGovernorate')} />
            </SelectTrigger>
            <SelectContent>
              {GOVERNORATES.map((g) => (
                <SelectItem key={g} value={g}>{t(`governorate.${g}`)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="city">{t('register.city')}</Label>
          <Input id="city" placeholder={t('register.cityPlaceholder')} value={form.city} onChange={(e) => update('city', e.target.value)} required />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">{t('register.address')}</Label>
        <div className="relative">
          <MapPin className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="address" placeholder={t('register.addressPlaceholder')} className="ps-9" value={form.address} onChange={(e) => update('address', e.target.value)} required />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="password">{t('register.password')}</Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="password" type="password" placeholder="••••••••" className="ps-9" value={form.password} onChange={(e) => update('password', e.target.value)} required dir="ltr" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirmPassword">{t('register.confirmPassword')}</Label>
          <div className="relative">
            <Lock className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="confirmPassword" type="password" placeholder="••••••••" className="ps-9" value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} required dir="ltr" />
          </div>
        </div>
      </div>

      <Button type="submit" className="w-full bg-brand-brown hover:bg-brand-brown/90 text-brand-cream" disabled={loading}>
        {loading ? t('auth.creatingAccount') : t('register.createAccount')}
      </Button>

      <p className="text-center text-xs text-muted-foreground">
        {t('auth.register.haveAccount')}{' '}
        <button type="button" onClick={onSwitchToLogin} className="font-medium text-primary hover:underline">
          {t('common.signIn')}
        </button>
      </p>
    </form>
  )
}
