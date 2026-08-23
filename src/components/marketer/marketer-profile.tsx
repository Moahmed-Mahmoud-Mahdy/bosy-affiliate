'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { MarketerStatusBadge } from '@/components/shared/status-badges'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useAuthStore, type AuthUser } from '@/stores/auth-store'
import { GOVERNORATES } from '@/lib/status-config'
import {
  User,
  Mail,
  Phone,
  MapPin,
  Lock,
  Save,
  Loader2,
  ShieldCheck,
  Info,
  Calendar,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

// ===== Helpers =====
function getInitials(name: string): string {
  if (!name) return '?'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

interface ProfileForm {
  name: string
  phone: string
  governorate: string
  city: string
  address: string
}

interface PasswordForm {
  current: string
  next: string
  confirm: string
}

const APPROVAL_FLOW_STEPS = [
  {
    label: 'Submit Application',
    description: 'You complete registration with your contact info and location.',
  },
  {
    label: 'Admin Review',
    description: 'Our team verifies your details and ensures your information is complete.',
  },
  {
    label: 'Approval',
    description: 'Once approved, you can start placing orders and earning commissions.',
  },
]

export function MarketerProfile() {
  const { user, setUser, loading } = useAuthStore()

  // Local form state — initialized lazily from the persisted auth store.
  // The store is hydrated synchronously by zustand's persist middleware,
  // so the initial render already has the persisted user (if any).
  const [form, setForm] = useState<ProfileForm>(() => ({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    governorate: user?.governorate ?? '',
    city: user?.city ?? '',
    address: user?.address ?? '',
  }))
  const [saving, setSaving] = useState(false)

  // Password section
  const [pwd, setPwd] = useState<PasswordForm>({ current: '', next: '', confirm: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNext, setShowNext] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [savingPwd, setSavingPwd] = useState(false)

  // ===== Handlers =====
  const update = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleSaveProfile = () => {
    if (!user) return
    setSaving(true)
    setTimeout(() => {
      // Demo save: persist to auth store only
      const updated: AuthUser = {
        ...user,
        name: form.name.trim() || user.name,
        phone: form.phone.trim(),
        governorate: form.governorate,
        city: form.city.trim(),
        address: form.address.trim(),
      }
      setUser(updated)
      setSaving(false)
      toast.success('Profile updated (demo)', {
        description: 'Saved locally to your session. In production, changes sync to the admin database.',
      })
    }, 500)
  }

  const dirty =
    !!user &&
    (form.name !== (user.name ?? '') ||
      form.phone !== (user.phone ?? '') ||
      form.governorate !== (user.governorate ?? '') ||
      form.city !== (user.city ?? '') ||
      form.address !== (user.address ?? ''))

  // Password validation
  const pwdErrors: { field: keyof PasswordForm; message: string }[] = []
  if (pwd.next && pwd.next.length < 8) {
    pwdErrors.push({ field: 'next', message: 'Password must be at least 8 characters.' })
  }
  if (pwd.next && !/[A-Za-z]/.test(pwd.next)) {
    pwdErrors.push({ field: 'next', message: 'Include at least one letter.' })
  }
  if (pwd.next && !/\d/.test(pwd.next)) {
    pwdErrors.push({ field: 'next', message: 'Include at least one number.' })
  }
  if (pwd.confirm && pwd.next !== pwd.confirm) {
    pwdErrors.push({ field: 'confirm', message: 'Passwords do not match.' })
  }

  const pwdValid =
    pwd.current.length > 0 &&
    pwd.next.length >= 8 &&
    /[A-Za-z]/.test(pwd.next) &&
    /\d/.test(pwd.next) &&
    pwd.next === pwd.confirm

  const handleChangePassword = () => {
    if (!pwdValid) return
    setSavingPwd(true)
    setTimeout(() => {
      setSavingPwd(false)
      setPwd({ current: '', next: '', confirm: '' })
      toast.success('Password updated (demo)', {
        description: 'In production this would call /api/auth/change-password.',
      })
    }, 500)
  }

  // ===== Render =====
  if (loading && !user) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" description="Manage your account details and credentials." icon={User} />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" description="Manage your account details and credentials." icon={User} />
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={AlertCircle}
              title="Unable to load profile"
              description="We couldn't load your account information. Please try logging in again."
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Profile"
        description="Manage your account details and credentials."
        icon={User}
        action={
          <Button
            onClick={handleSaveProfile}
            disabled={!dirty || saving}
            className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" /> Save changes
              </>
            )}
          </Button>
        }
      />

      {/* Profile Card */}
      <Card className="overflow-hidden">
        <CardContent className="p-0">
          <div className="flex flex-col items-start gap-5 p-6 sm:flex-row sm:items-center">
            <Avatar className="h-20 w-20 border-4 border-primary/20 bg-primary/15">
              <AvatarFallback className="bg-primary/15 text-xl font-bold text-primary">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">{user.name}</h2>
                <MarketerStatusBadge status={user.status} />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Mail className="h-3.5 w-3.5" />
                {user.email}
              </p>
              {user.role === 'MARKETER' && (
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Marketer account · Role {user.role}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Personal & Location info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-primary" />
              Personal Information
            </CardTitle>
            <CardDescription>Update your name and contact number.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-name"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className="pl-9"
                  placeholder="Your full name"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-email"
                  value={user.email}
                  readOnly
                  disabled
                  className="cursor-not-allowed bg-muted/50 pl-9 text-muted-foreground"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Email cannot be changed. Contact support if it needs updating.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">Phone Number</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="profile-phone"
                  value={form.phone}
                  onChange={(e) => update('phone', e.target.value)}
                  className="pl-9"
                  placeholder="01xxxxxxxxx"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <MapPin className="h-4 w-4 text-primary" />
              Location
            </CardTitle>
            <CardDescription>Your shipping address details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-governorate">Governorate</Label>
              <Select
                value={form.governorate || 'none'}
                onValueChange={(v) => update('governorate', v === 'none' ? '' : v)}
              >
                <SelectTrigger id="profile-governorate" className="w-full">
                  <SelectValue placeholder="Select governorate" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none" disabled>
                    Select governorate
                  </SelectItem>
                  {GOVERNORATES.map((g) => (
                    <SelectItem key={g} value={g}>
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-city">City</Label>
              <Input
                id="profile-city"
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                placeholder="e.g. Maadi, Nasr City"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-address">Address</Label>
              <Input
                id="profile-address"
                value={form.address}
                onChange={(e) => update('address', e.target.value)}
                placeholder="Street name, building, floor, apartment"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Change password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-primary" />
            Change Password
          </CardTitle>
          <CardDescription>
            Choose a strong password — at least 8 characters with a letter and a number.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pwd-current">Current Password</Label>
              <div className="relative">
                <Input
                  id="pwd-current"
                  type={showCurrent ? 'text' : 'password'}
                  value={pwd.current}
                  onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
                  className="pr-9"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showCurrent ? 'Hide password' : 'Show password'}
                >
                  {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pwd-new">New Password</Label>
              <div className="relative">
                <Input
                  id="pwd-new"
                  type={showNext ? 'text' : 'password'}
                  value={pwd.next}
                  onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
                  className="pr-9"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowNext((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showNext ? 'Hide password' : 'Show password'}
                >
                  {showNext ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pwd-confirm">Confirm New Password</Label>
              <div className="relative">
                <Input
                  id="pwd-confirm"
                  type={showConfirm ? 'text' : 'password'}
                  value={pwd.confirm}
                  onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
                  className="pr-9"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label={showConfirm ? 'Hide password' : 'Show password'}
                >
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          {/* Validation summary */}
          {pwd.next && pwdErrors.length > 0 && (
            <div className="rounded-md border border-amber-300/60 bg-amber-50/50 p-3">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-amber-800">
                <AlertCircle className="h-3.5 w-3.5" /> Password requirements
              </p>
              <ul className="ml-5 list-disc text-xs text-amber-800">
                {pwdErrors.map((err, i) => (
                  <li key={i}>{err.message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              onClick={handleChangePassword}
              disabled={!pwdValid || savingPwd}
              variant="outline"
              className="border-primary/40 text-primary hover:bg-primary/5"
            >
              {savingPwd ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Updating…
                </>
              ) : (
                <>
                  <KeyRound className="mr-2 h-4 w-4" /> Update Password
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Account status / approval flow */}
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Account Status & Approval Flow
          </CardTitle>
          <CardDescription>
            Your account is currently{' '}
            <MarketerStatusBadge status={user.status} />.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Status interpretation */}
          <div className="rounded-lg border bg-card p-3">
            <div className="flex items-start gap-3">
              {user.status === 'ACTIVE' || user.status === 'APPROVED' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              ) : user.status === 'PENDING' ? (
                <Loader2 className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              ) : (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-red" />
              )}
              <div>
                <p className="text-sm font-medium">
                  {user.status === 'ACTIVE' || user.status === 'APPROVED'
                    ? 'You can place orders and earn commissions'
                    : user.status === 'PENDING'
                    ? 'Your application is under review'
                    : user.status === 'INACTIVE'
                    ? 'Account temporarily deactivated'
                    : 'Application was rejected'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {user.status === 'ACTIVE' || user.status === 'APPROVED'
                    ? 'You have full access to the marketer platform — marketplace, orders, wallet and analytics.'
                    : user.status === 'PENDING'
                    ? 'Please allow our team some time to verify your details. You will be notified by email once approved.'
                    : user.status === 'INACTIVE'
                    ? 'Your account is paused. Contact support to reactivate.'
                    : 'Please contact support if you believe this is in error.'}
                </p>
              </div>
            </div>
          </div>

          <Separator />

          {/* Approval flow steps */}
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Info className="h-4 w-4 text-primary" />
              How the approval flow works
            </h4>
            <ol className="space-y-3">
              {APPROVAL_FLOW_STEPS.map((step, i) => {
                const completed =
                  (user.status === 'ACTIVE' || user.status === 'APPROVED') ||
                  (user.status === 'PENDING' && i === 0)
                const current =
                  (user.status === 'PENDING' && i === 1) ||
                  (user.status === 'REJECTED' && i === 1)
                return (
                  <li key={i} className="flex items-start gap-3">
                    <div
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                        completed
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : current
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-muted-foreground/40 text-muted-foreground'
                      }`}
                    >
                      {completed ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{step.label}</p>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>

          <Separator />

          {/* Demo notice */}
          <div className="flex items-start gap-2 rounded-md bg-amber-50/60 p-3 text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-xs">
              Profile updates saved here persist in your browser session only (demo). In production,
              all changes sync to the admin database and require verification for security-sensitive
              fields like email and password.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
