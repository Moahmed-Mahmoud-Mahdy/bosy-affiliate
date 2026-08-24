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
import { useT } from '@/hooks/use-t'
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
  const { t } = useT()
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
        toast.success(t('admin.settings.saved'), {
          description: t('admin.settings.demoSavedDesc'),
        })
      } else {
        toast.error(t('admin.settings.couldNotSave'))
      }
    }, 400)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {}
    toast.info(t('admin.settings.settingsReset'))
  }

  const dirty =
    JSON.stringify(settings) !== JSON.stringify(loadSettings())

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.settings.title')}
        description={t('admin.settings.subtitle')}
        icon={Settings}
        action={
          <div className="flex items-center gap-2">
            {dirty && (
              <Badge variant="outline" className="border-amber-400/60 text-amber-700">
                {t('admin.settings.unsavedChanges')}
              </Badge>
            )}
            <Button
              onClick={handleSave}
              disabled={saving || !dirty}
              className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
            >
              {saving ? (
                <>
                  <Save className="me-2 h-4 w-4 animate-pulse" /> {t('admin.settings.saving')}
                </>
              ) : (
                <>
                  <Save className="me-2 h-4 w-4" /> {t('admin.settings.saveChanges')}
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
            <h3 className="text-sm font-semibold">{t('admin.settings.demoNoticeTitle')}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {t('admin.settings.demoNoticeDesc')}
            </p>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="platform" className="w-full">
        <TabsList className="grid w-full grid-cols-3 max-w-md">
          <TabsTrigger value="platform">{t('admin.settings.tab.platform')}</TabsTrigger>
          <TabsTrigger value="commission">{t('admin.settings.tab.commission')}</TabsTrigger>
          <TabsTrigger value="system">{t('admin.settings.tab.systemInfo')}</TabsTrigger>
        </TabsList>

        {/* ===== Platform Settings ===== */}
        <TabsContent value="platform" className="mt-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Settings className="h-4 w-4 text-primary" />
                {t('admin.settings.generalPlatformTitle')}
              </CardTitle>
              <CardDescription>
                {t('admin.settings.generalPlatformDesc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="platform-name">{t('admin.settings.platform.name')}</Label>
                <Input
                  id="platform-name"
                  value={settings.platformName}
                  onChange={(e) => update('platformName', e.target.value)}
                  placeholder={t('admin.settings.placeholderPlatformName')}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="support-email">{t('admin.settings.platform.supportEmail')}</Label>
                <Input
                  id="support-email"
                  type="email"
                  value={settings.supportEmail}
                  onChange={(e) => update('supportEmail', e.target.value)}
                  placeholder={t('admin.settings.placeholderEmail')}
                  dir="ltr"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="min-withdrawal">{t('admin.settings.platform.minWithdrawal')}</Label>
                <Input
                  id="min-withdrawal"
                  type="number"
                  min="0"
                  value={settings.minWithdrawal}
                  onChange={(e) => update('minWithdrawal', e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {t('admin.settings.minWithdrawalHint')}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="currency">{t('admin.settings.platform.currency')}</Label>
                <Input
                  id="currency"
                  value={settings.currency}
                  onChange={(e) => update('currency', e.target.value)}
                  placeholder={t('admin.settings.placeholderCurrency')}
                  dir="ltr"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t('admin.settings.featureTogglesTitle')}</CardTitle>
              <CardDescription>{t('admin.settings.featureTogglesDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ToggleRow
                icon={Users}
                title={t('admin.settings.publicSignupTitle')}
                description={t('admin.settings.publicSignupDesc')}
                checked={settings.enableMarketerSignup}
                onCheckedChange={(v) => update('enableMarketerSignup', v)}
              />
              <Separator />
              <ToggleRow
                icon={Package}
                title={t('admin.settings.commissionOrdersTitle')}
                description={t('admin.settings.commissionOrdersDesc')}
                checked={settings.enableCommissionOrders}
                onCheckedChange={(v) => update('enableCommissionOrders', v)}
              />
              <Separator />
              <ToggleRow
                icon={ShieldCheck}
                title={t('admin.settings.maintenanceTitle')}
                description={t('admin.settings.maintenanceDesc')}
                checked={settings.maintenanceMode}
                onCheckedChange={(v) => update('maintenanceMode', v)}
                destructive
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button variant="ghost" onClick={handleReset}>
              {t('admin.settings.resetToDefaults')}
            </Button>
          </div>
        </TabsContent>

        {/* ===== Commission Settings (read-only explainer) ===== */}
        <TabsContent value="commission" className="mt-4 space-y-4">
          <Card className="border-primary/30 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <TrendingUp className="h-4 w-4 text-primary" />
                {t('admin.settings.commission.title')}
              </CardTitle>
              <CardDescription>
                {t('admin.settings.commission.desc')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                {t('admin.settings.commission.intro')}
              </p>

              <div className="grid gap-3 sm:grid-cols-2">
                <Card className="border-emerald-300/60 bg-emerald-50/40">
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <Package className="h-4 w-4 text-emerald-700" />
                      <h4 className="text-sm font-semibold">{t('admin.settings.commission.productTitle')}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('admin.settings.commission.productDesc')}
                    </p>
                    <div dir="ltr" className="mt-3 rounded-md bg-white p-2 font-mono text-xs text-foreground text-start">
                      {t('admin.settings.commission.productFormula')}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t('admin.settings.commission.productFinalPriceNote')}
                    </p>
                  </CardContent>
                </Card>

                <Card className="border-primary/40 bg-primary/5">
                  <CardContent className="p-4">
                    <div className="mb-2 flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-primary" />
                      <h4 className="text-sm font-semibold">{t('admin.settings.commission.commissionTitle')}</h4>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {t('admin.settings.commission.commissionDesc')}
                    </p>
                    <div dir="ltr" className="mt-3 rounded-md bg-white p-2 font-mono text-xs text-foreground text-start">
                      {t('admin.settings.commission.commissionFormula')}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      {t('admin.settings.commission.commissionAdminNote')}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              <div className="grid gap-3 sm:grid-cols-3">
                <InfoTile
                  icon={Wallet}
                  title={t('admin.settings.commission.earningLifecycleTitle')}
                  text={t('admin.settings.commission.earningLifecycleText')}
                />
                <InfoTile
                  icon={ShieldCheck}
                  title={t('admin.settings.commission.approvalRequiredTitle')}
                  text={t('admin.settings.commission.approvalRequiredText')}
                />
                <InfoTile
                  icon={TrendingUp}
                  title={t('admin.settings.commission.profitCalcTitle')}
                  text={t('admin.settings.commission.profitCalcText')}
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
                {t('admin.settings.system.appInfoTitle')}
              </CardTitle>
              <CardDescription>{t('admin.settings.system.appInfoDesc')}</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                <InfoRow label={t('admin.settings.system.applicationLabel')} value={t('admin.settings.system.applicationValue')} />
                <InfoRow label={t('admin.settings.system.version')} value={t('admin.settings.system.versionValue')} mono />
                <InfoRow label={t('admin.settings.system.frameworkLabel')} value={t('admin.settings.system.frameworkValue')} />
                <InfoRow label={t('admin.settings.system.languageLabel')} value={t('admin.settings.system.languageValue')} />
                <InfoRow label={t('admin.settings.system.uiLibraryLabel')} value={t('admin.settings.system.uiLibraryValue')} />
                <InfoRow label={t('admin.settings.system.databaseLabel')} value={t('admin.settings.system.databaseValue')} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Database className="h-4 w-4 text-primary" />
                {t('admin.settings.system.dbStatusTitle')}
              </CardTitle>
              <CardDescription>{t('admin.settings.system.dbStatusDesc')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between rounded-lg border border-emerald-300/60 bg-emerald-50/40 p-3">
                <div className="flex items-center gap-3">
                  <CircleCheck className="h-5 w-5 text-emerald-600" />
                  <div>
                    <p className="text-sm font-medium">{t('admin.settings.system.connectionHealthy')}</p>
                    <p className="text-xs text-muted-foreground">{t('admin.settings.system.lastCheckedJustNow')}</p>
                  </div>
                </div>
                <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                  {t('admin.settings.system.online')}
                </Badge>
              </div>
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-3">
                  <HardDrive className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{t('admin.settings.system.storageEngine')}</p>
                    <p className="text-xs text-muted-foreground">{t('admin.settings.system.sqliteFile')}</p>
                  </div>
                </div>
                <span dir="ltr" className="font-mono text-xs text-muted-foreground">prisma/schema.prisma</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Boxes className="h-4 w-4 text-primary" />
                {t('admin.settings.system.totalRecordsTitle')}
              </CardTitle>
              <CardDescription>{t('admin.settings.system.totalRecordsDesc')}</CardDescription>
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
                  <StatTile icon={Package} label={t('admin.settings.system.statProducts')} value={stats.products} />
                  <StatTile icon={ShoppingCart} label={t('admin.settings.system.statOrders')} value={stats.orders} />
                  <StatTile icon={Users} label={t('admin.settings.system.statMarketers')} value={stats.marketers} />
                  <StatTile icon={Boxes} label={t('admin.settings.system.statCategories')} value={stats.categories} />
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {t('admin.settings.system.unableToLoadCounts')}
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
      <dd className={`text-sm font-medium ${mono ? 'font-mono' : ''}`} dir={mono ? 'ltr' : undefined}>{value}</dd>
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
