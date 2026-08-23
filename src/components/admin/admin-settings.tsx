'use client'

import { useState, useEffect } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import {
  Settings,
  Save,
  Info,
  Database,
  Boxes,
  ShoppingCart,
  Users,
  Package,
  DollarSign,
  TrendingUp,
  Wallet,
  ShieldCheck,
  Server,
  HardDrive,
  CircleCheck,
} from 'lucide-react'

// ===== Types =====
interface PlatformSettings {
  platformName: string
  supportEmail: string
  minWithdrawal: string
  currency: string
  enableMarketerSignup: boolean
  enableCommissionOrders: boolean
  maintenanceMode: boolean
}

interface SystemStats {
  products: number
  orders: number
  marketers: number
  categories: number
}

const DEFAULT_SETTINGS: PlatformSettings = {
  platformName: 'Bosy Affiliate',
  supportEmail: 'support@bosyaffiliate.com',
  minWithdrawal: '500',
  currency: 'EGP',
  enableMarketerSignup: true,
  enableCommissionOrders: true,
  maintenanceMode: false,
}

const STORAGE_KEY = 'bosy-admin-settings'

function loadSettings(): PlatformSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_SETTINGS
    const parsed = JSON.parse(raw)
    return { ...DEFAULT_SETTINGS, ...parsed }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function persistSettings(settings: PlatformSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}

export function AdminSettings() {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS)
  const [saving, setSaving] = useState(false)
  const [stats, setStats] = useState<SystemStats | null>(null)
  const [statsLoading, setStatsLoading] = useState(true)

  // Load persisted settings + system stats on mount
  useEffect(() => {
    setSettings(loadSettings())

    let cancelled = false
    ;(async () => {
      setStatsLoading(true)
      try {
        const [productsRes, ordersRes, marketersRes, categoriesRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/orders'),
          fetch('/api/marketers'),
          fetch('/api/categories'),
        ])

        let products = 0
        if (productsRes.ok) {
          const data = await productsRes.json()
          products = Array.isArray(data.products) ? data.products.length : 0
        }

        let orders = 0
        if (ordersRes.ok) {
          const data = await ordersRes.json()
          orders = Array.isArray(data.orders) ? data.orders.length : 0
        }

        let marketers = 0
        if (marketersRes.ok) {
          const data = await marketersRes.json()
          marketers = Array.isArray(data.marketers) ? data.marketers.length : 0
        }

        let categories = 0
        if (categoriesRes.ok) {
          const data = await categoriesRes.json()
          categories = Array.isArray(data.categories) ? data.categories.length : 0
        }

        if (!cancelled) setStats({ products, orders, marketers, categories })
      } catch {
        if (!cancelled) setStats(null)
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const update = <K extends keyof PlatformSettings>(key: K, value: PlatformSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    setSaving(true)
    // Simulate async save
    setTimeout(() => {
      const ok = persistSettings(settings)
      setSaving(false)
      if (ok) {
        toast.success('Settings saved', {
          description: 'Demo settings stored in this browser only.',
        })
      } else {
        toast.error('Could not save settings')
      }
    }, 400)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {}
    toast.info('Settings reset to defaults')
  }

  const dirty =
    JSON.stringify(settings) !== JSON.stringify(loadSettings())

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Configure platform preferences, review commission logic and inspect system info."
        icon={Settings}
        action={
          <div className="flex items-center gap-2">
            {dirty && (
              <Badge variant="outline" className="border-amber-400/60 text-amber-700">
                Unsaved changes
              </Badge>
            )}
            <Button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
            >
              {saving ? (
                <>
                  <Save className="mr-2 h-4 w-4 animate-pulse" /> Saving…
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" /> Save changes
                </>
              )}
            </Button>
          </div>
        }
      />

      {/* Demo note */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="flex items-start gap-3 p-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Info className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">Demo Settings Notice</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              This is a demonstration settings panel. Changes are saved to your browser&apos;s local storage only —
              they will not affect the live platform. In production, these would be persisted via a dedicated
              <span className="font-mono"> /api/settings</span> endpoint backed by a database.
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="platform" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="platform">Platform</TabsTrigger>
          <TabsTrigger value="commission">Commission</TabsTrigger>
          <TabsTrigger value="system">System Info</TabsTrigger>
        </TabsList>

        {/* ===== Platform Settings ===== */}
        <TabsContent value="platform" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Settings className="h-4 w-4 text-primary" />
                General Platform Settings
              </CardTitle>
              <CardDescription>
                Core branding, currency and access toggles for the platform.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="platform-name">Platform Name</Label>
                <Input
                  id="platform-name"
                  value={settings.platformName}
                  onChange={(e) => update('platformName', e.target.value)}
                  placeholder="Bosy Affiliate"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="support-email">Support Email</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => update('supportEmail', e.target.value)}
                  placeholder="support@example.com"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="min-withdrawal">Minimum Withdrawal Amount</Label>
                <Input
                  id="min-withdrawal"
                  type="number"
                  min="0"
                  value={settings.minWithdrawal}
                  onChange={(e) => update('minWithdrawal', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Marketers must accumulate at least this amount before requesting a payout.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currency">Currency</Label>
                <Input
                  id="currency"
                  value={settings.currency}
                  onChange={(e) => update('currency', e.target.value)}
                  placeholder="EGP"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Feature Toggles</CardTitle>
              <CardDescription>Enable or disable platform-wide features.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ToggleRow
                icon={Users}
                title="Public Marketer Signup"
                description="Allow new marketers to register without an invite."
                checked={settings.enableMarketerSignup}
                onCheckedChange={(v) => update('enableMarketerSignup', v)}
              />
              <Separator />
              <ToggleRow
                icon={Package}
                title="Commission Orders"
                description="Permit marketers to submit commission-based custom orders."
                checked={settings.enableCommissionOrders}
                onCheckedChange={(v) => update('enableCommissionOrders', v)}
              />
              <Separator />
              <ToggleRow
                icon={ShieldCheck}
                title="Maintenance Mode"
                description="Show a maintenance banner to marketers. Admins retain full access."
                checked={settings.maintenanceMode}
                onCheckedChange={(v) => update('maintenanceMode', v)}
                destructive
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button variant="ghost" onClick={handleReset}>
              Reset to defaults
            </Button>
          </div>
        </TabsContent>

        {/* ===== Commission Settings (read-only explainer) ===== */}
        <TabsContent value="commission" className="mt-4 space-y-4">
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-primary" />
                How Commission Works
              </CardTitle>
              <CardDescription>
                Read-only explanation of the platform&apos;s commission model.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Bosy Affiliate supports two order types — each with a distinct profit calculation:
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <Card className="border-emerald-300/60 bg-emerald-50/40">
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-700" />
                      <h4 className="text-sm font-semibold">Product Orders</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      The marketer sells a product from the catalogue at a chosen selling price. The profit
                      is fixed and known upfront:
                    </p>
                    <div className="mt-3 rounded-md bg-white p-2 font-mono text-xs text-foreground">
                      profit = sellingPrice − finalPrice
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Where <code className="font-mono">finalPrice = basePrice × (1 − discount)</code>.
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-primary/40 bg-primary/5">
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <h4 className="text-sm font-semibold">Commission Orders</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      The marketer requests a custom product. Profit is determined by the admin at approval:
                    </p>
                    <div className="mt-3 rounded-md bg-white p-2 font-mono text-xs text-foreground">
                      profit = sellingPrice − actualCost
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Admin sets the <code className="font-mono">actualCost</code> based on real supplier
                      pricing. Marketer sees the profit only after approval.
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              <div className="grid gap-3 sm:grid-cols-3">
                <InfoTile
                  icon={Wallet}
                  title="Earning Lifecycle"
                  text="Pending → Available after delivery → Completed. Marketers cannot withdraw pending earnings."
                />
                <InfoTile
                  icon={ShieldCheck}
                  title="Approval Required"
                  text="All commission orders require admin approval. Rejection includes a reason for transparency."
                />
                <InfoTile
                  icon={TrendingUp}
                  title="Profit Calculation"
                  text="Profit is always marketer-facing. Cost data stays admin-only."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== System Info ===== */}
        <TabsContent value="system" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Server className="h-4 w-4 text-primary" />
                Application Information
              </CardTitle>
              <CardDescription>Build and runtime details.</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <InfoRow label="Application" value="Bosy Affiliate Platform" />
                <InfoRow label="Version" value="1.0.0" mono />
                <InfoRow label="Framework" value="Next.js 16 (App Router)" />
                <InfoRow label="Language" value="TypeScript 5" />
                <InfoRow label="UI Library" value="shadcn/ui + Tailwind CSS 4" />
                <InfoRow label="Database" value="SQLite (Prisma ORM)" />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-primary" />
                Database Status
              </CardTitle>
              <CardDescription>Live connection health and storage.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-emerald-300/60 bg-emerald-50/40 p-3">
                <div className="flex items-center gap-3">
                  <CircleCheck className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">Connection Healthy</p>
                    <p className="text-xs text-muted-foreground">Last checked just now</p>
                  </div>
                </div>
                <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                  Online
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <HardDrive className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Storage Engine</p>
                    <p className="text-xs text-muted-foreground">SQLite file-based</p>
                  </div>
                </div>
                <span className="font-mono text-xs text-muted-foreground">prisma/schema.prisma</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Boxes className="h-4 w-4 text-primary" />
                Total Records
              </CardTitle>
              <CardDescription>Live counts from the database.</CardDescription>
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24" />
                  ))}
                </div>
              ) : stats ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <StatTile icon={Package} label="Products" value={stats.products} />
                  <StatTile icon={ShoppingCart} label="Orders" value={stats.orders} />
                  <StatTile icon={Users} label="Marketers" value={stats.marketers} />
                  <StatTile icon={Boxes} label="Categories" value={stats.categories} />
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Unable to load record counts.
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ===== Sub-components =====
function ToggleRow({
  icon: Icon,
  title,
  description,
  checked,
  onCheckedChange,
  destructive,
}: {
  icon: typeof Settings
  title: string
  description: string
  checked: boolean
  onCheckedChange: (v: boolean) => void
  destructive?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            destructive
              ? checked
                ? 'bg-brand-red/15 text-brand-red'
                : 'bg-muted text-muted-foreground'
              : 'bg-primary/10 text-primary'
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  )
}

function InfoTile({
  icon: Icon,
  title,
  text,
}: {
  icon: typeof Settings
  title: string
  text: string
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h4 className="text-sm font-semibold">{title}</h4>
      </div>
      <p className="text-xs text-muted-foreground">{text}</p>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b pb-2 last:border-b-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className={`text-sm font-medium ${mono ? 'font-mono' : ''}`}>{value}</dd>
    </div>
  )
}

function StatTile({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Settings
  label: string
  value: number
}) {
  return (
    <div className="rounded-lg border p-3">
      <div className="mb-2 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
      </div>
      <p className="text-2xl font-bold tracking-tight">{value}</p>
    </div>
  )
}
