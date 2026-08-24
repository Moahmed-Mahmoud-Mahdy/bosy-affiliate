'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { OrderStatusBadge } from '@/components/shared/status-badges'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AreaChart, Area,
  PieChart, Pie, Cell,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { toast } from 'sonner'
import { formatEGP, formatNumber, formatDateTime } from '@/lib/status-config'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import {
  Wallet, ShoppingCart, Clock, CheckCircle2, XCircle,
  TrendingUp, Trophy, Store, PlusCircle, ArrowRight,
  Image as ImageIcon, Activity, ArrowUpRight, Sparkles,
} from 'lucide-react'

// ===== Types =====
interface Kpis {
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  cancelledOrders: number
  pendingEarnings: number
  availableBalance: number
  totalEarnings: number
}

interface OrdersByDay {
  date: string
  count: number
  earnings: number
}

interface TopProduct {
  productId: string
  _count: number
  _sum: { marketerProfit: number } | null
  product: { name: string; images: string } | null
}

interface StatusDist {
  orderStatus: string
  _count: number
}

interface MarketerAnalyticsData {
  kpis: Kpis
  ordersByDay: OrdersByDay[]
  topProducts: TopProduct[]
  statusDistribution: StatusDist[]
}

interface Order {
  id: string
  orderNumber: string
  type: string
  orderStatus: string
  paymentStatus: string
  customerName: string
  customerPhone: string
  customerTotal: number
  marketerProfit: number
  actualCost: number | null
  createdAt: string
  product: { name: string; images: string } | null
  requestedProduct: string | null
}

function parseImages(images: string | null | undefined): string[] {
  if (!images) return []
  try {
    const parsed = JSON.parse(images)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

const CHART_COLORS = {
  primary: '#b89b5e',
  secondary: '#5b0a19',
  tertiary: '#2b211d',
  light: '#c4a96a',
  bronze: '#8a6d3b',
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: CHART_COLORS.primary,
  APPROVED: CHART_COLORS.light,
  PREPARING: '#60a5fa',
  SHIPPED: CHART_COLORS.bronze,
  OUT_FOR_DELIVERY: '#a78bfa',
  DELIVERED: '#10b981',
  CANCELLED: '#9ca3af',
  REJECTED: CHART_COLORS.secondary,
  RETURNED: '#f97316',
  FAILED_DELIVERY: '#ef4444',
}

export function MarketerDashboard() {
  const { t, locale } = useT()
  const { user } = useAuthStore()
  const { setView } = useUIStore()
  const [analytics, setAnalytics] = useState<MarketerAnalyticsData | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [aRes, oRes] = await Promise.all([
        fetch('/api/analytics/marketer'),
        fetch('/api/orders?limit=5'),
      ])
      if (!aRes.ok) {
        const j = await aRes.json().catch(() => null)
        throw new Error(j?.error || t('marketer.dashboard.unableToLoad'))
      }
      const aJson = await aRes.json()
      setAnalytics(aJson)
      if (oRes.ok) {
        const oJson = await oRes.json()
        setRecentOrders((oJson.orders || []).slice(0, 5))
      }
    } catch (e: any) {
      setError(e.message || t('marketer.dashboard.unableToLoad'))
      toast.error(e.message || t('marketer.dashboard.unableToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  const firstName = user?.name ? user.name.split(' ')[0] : ''
  const greeting = firstName
    ? t('marketer.dashboard.greeting', { name: firstName })
    : t('common.welcome')

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('common.dashboard')} description={greeting} />
        <Skeleton className="h-[200px] rounded-2xl" />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          <Skeleton className="lg:col-span-2 h-[360px] rounded-xl" />
          <Skeleton className="h-[360px] rounded-xl" />
        </div>
        <Skeleton className="h-[320px] rounded-xl" />
      </div>
    )
  }

  if (error || !analytics) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('common.dashboard')} description={greeting} />
        <EmptyState
          icon={Activity}
          title={t('marketer.dashboard.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, topProducts, statusDistribution } = analytics

  // Status distribution pie data
  const pieData = statusDistribution.map((s) => ({
    name: t(`status.order.${s.orderStatus}`),
    value: s._count,
    color: STATUS_COLORS[s.orderStatus] || CHART_COLORS.bronze,
  }))

  const totalForDist = pieData.reduce((s, x) => s + x.value, 0) || 1

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('common.dashboard')}
        description={greeting}
        icon={Sparkles}
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="border-primary/30 text-primary hover:bg-primary/10"
              onClick={() => setView('marketplace')}
            >
              <Store className="me-2 h-4 w-4" />
              {t('marketer.dashboard.marketplaceBtn')}
            </Button>
            <Button
              className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
              onClick={() => setView('create-commission-order')}
            >
              <PlusCircle className="me-2 h-4 w-4" />
              {t('marketer.dashboard.commissionOrderBtn')}
            </Button>
          </div>
        }
      />

      {/* Wallet hero card */}
      <div className="relative overflow-hidden rounded-2xl bg-gold-gradient p-6 shadow-lg">
        <div className="absolute end-4 top-4 opacity-20">
          <Wallet className="h-32 w-32 text-brand-brown" />
        </div>
        <div className="relative">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand-brown" />
            <p className="text-sm font-medium text-brand-brown/80">{t('marketer.dashboard.availableBalance')}</p>
          </div>
          <p className="mt-2 text-4xl font-bold tracking-tight text-brand-brown sm:text-5xl">
            <span dir="ltr">{formatEGP(kpis.availableBalance, locale)}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-medium text-brand-brown/70">{t('marketer.dashboard.pendingEarnings')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatEGP(kpis.pendingEarnings, locale)}</span>
              </p>
            </div>
            <div className="border-s border-brand-brown/20 ps-6">
              <p className="text-xs font-medium text-brand-brown/70">{t('marketer.dashboard.totalEarnings')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatEGP(kpis.totalEarnings, locale)}</span>
              </p>
            </div>
            <div className="border-s border-brand-brown/20 ps-6">
              <p className="text-xs font-medium text-brand-brown/70">{t('marketer.dashboard.totalOrders')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatNumber(kpis.totalOrders, locale)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('marketer.dashboard.totalOrders')}
          value={formatNumber(kpis.totalOrders, locale)}
          icon={ShoppingCart}
          variant="default"
          subtitle={t('marketer.dashboard.allOrdersSubtitle')}
        />
        <KpiCard
          title={t('marketer.dashboard.pendingKpi')}
          value={formatNumber(kpis.pendingOrders, locale)}
          icon={Clock}
          variant="gold"
          subtitle={t('marketer.dashboard.awaitingReview')}
        />
        <KpiCard
          title={t('marketer.dashboard.completedKpi')}
          value={formatNumber(kpis.completedOrders, locale)}
          icon={CheckCircle2}
          variant="dark"
          subtitle={t('marketer.dashboard.deliveredSubtitle')}
        />
        <KpiCard
          title={t('marketer.dashboard.cancelledKpi')}
          value={formatNumber(kpis.cancelledOrders, locale)}
          icon={XCircle}
          variant="red"
          subtitle={t('marketer.dashboard.cancelledRejectedSubtitle')}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Earnings chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {t('marketer.dashboard.earningsChart')}
            </CardTitle>
            <CardDescription>{t('marketer.dashboard.dailyEarningsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {ordersByDay.every((d) => d.earnings === 0) ? (
              <EmptyState
                icon={TrendingUp}
                title={t('marketer.dashboard.noEarningsYet')}
                description={t('marketer.dashboard.noEarningsDesc')}
                className="py-8"
              />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={ordersByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.8} />
                      <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d4" />
                  <XAxis dataKey="date" stroke="#7a6f60" fontSize={12} />
                  <YAxis stroke="#7a6f60" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #d9d1c0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                    formatter={(v: number) => [formatEGP(v, locale), t('marketer.dashboard.chartEarningsLabel')]}
                  />
                  <Area
                    type="monotone"
                    dataKey="earnings"
                    name={t('marketer.dashboard.chartEarningsLabel')}
                    stroke={CHART_COLORS.primary}
                    fill="url(#colorEarnings)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Order Status distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              {t('marketer.dashboard.orderStatusChart')}
            </CardTitle>
            <CardDescription>{t('marketer.dashboard.orderStatusChartDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {pieData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title={t('marketer.dashboard.noOrdersMini')}
                description={t('marketer.dashboard.orderStatusEmptyDesc')}
                className="py-8"
              />
            ) : (
              <div className="flex flex-col items-center gap-3">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={75}
                      innerRadius={40}
                      paddingAngle={2}
                    >
                      {pieData.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #d9d1c0',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid w-full grid-cols-2 gap-1.5">
                  {pieData.map((s) => (
                    <div key={s.name} className="flex items-center justify-between gap-2 rounded-md border border-border/60 px-2 py-1">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
                        <span className="text-[11px] text-muted-foreground truncate">{s.name}</span>
                      </div>
                      <span className="text-[11px] font-semibold tabular-nums">
                        {((s.value / totalForDist) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top products + Recent orders */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* Top products */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              {t('marketer.dashboard.yourTopProducts')}
            </CardTitle>
            <CardDescription>{t('marketer.dashboard.topProductsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {topProducts.length === 0 ? (
              <EmptyState
                icon={Store}
                title={t('marketer.dashboard.noSalesYet')}
                description={t('marketer.dashboard.noSalesDesc')}
                className="py-8"
                action={
                  <Button
                    variant="outline"
                    className="border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => setView('marketplace')}
                  >
                    <Store className="me-2 h-4 w-4" />
                    {t('marketer.dashboard.browseMarketplace')}
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {topProducts.map((p, idx) => {
                  const imgs = parseImages(p.product?.images)
                  const earnings = p._sum?.marketerProfit || 0
                  return (
                    <div
                      key={p.productId}
                      className="flex items-center gap-3 rounded-lg border border-border/60 p-2.5 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {idx + 1}
                      </div>
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                        {imgs[0] ? (
                          <img src={imgs[0]} alt={p.product?.name || ''} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.product?.name || t('marketerAnalytics.unknownProduct')}</p>
                        <p className="text-xs text-muted-foreground">{t('marketer.dashboard.ordersCount', { count: p._count })}</p>
                      </div>
                      <div className="text-end">
                        <p className="text-sm font-semibold text-emerald-600" dir="ltr">{formatEGP(earnings, locale)}</p>
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('marketer.dashboard.earnedLabel')}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent orders */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4 text-primary" />
                  {t('marketer.dashboard.recentOrders')}
                </CardTitle>
                <CardDescription>{t('marketer.dashboard.recentOrdersDesc')}</CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary hover:bg-primary/10"
                onClick={() => setView('my-orders')}
              >
                {t('common.viewAll')}
                <ArrowRight className="ms-1 h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <EmptyState
                icon={ShoppingCart}
                title={t('marketer.dashboard.noOrdersMini')}
                description={t('myOrders.emptyDesc')}
                className="py-8"
                action={
                  <Button
                    variant="outline"
                    className="border-primary/30 text-primary hover:bg-primary/10"
                    onClick={() => setView('marketplace')}
                  >
                    <Store className="me-2 h-4 w-4" />
                    {t('marketer.dashboard.browseMarketplace')}
                  </Button>
                }
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead>{t('myOrders.col.orderNum')}</TableHead>
                      <TableHead className="hidden sm:table-cell">{t('myOrders.col.customer')}</TableHead>
                      <TableHead className="text-end">{t('myOrders.col.profit')}</TableHead>
                      <TableHead>{t('myOrders.col.status')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((o) => (
                      <TableRow
                        key={o.id}
                        className="cursor-pointer hover:bg-muted/40"
                        onClick={() => setView('order-details', { orderId: o.id })}
                      >
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-mono text-xs font-medium" dir="ltr">{o.orderNumber}</span>
                            {o.type === 'COMMISSION' && (
                              <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 mt-0.5 w-fit text-[10px]">
                                {t('orderType.COMMISSION.short')}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <span className="text-sm">{o.customerName}</span>
                        </TableCell>
                        <TableCell className="text-end">
                          {o.marketerProfit > 0 ? (
                            <span className="text-sm font-semibold text-emerald-600 tabular-nums" dir="ltr">
                              {formatEGP(o.marketerProfit, locale)}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={o.orderStatus} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            {t('marketer.dashboard.quickActions')}
          </CardTitle>
          <CardDescription>{t('marketer.dashboard.quickActionsDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <QuickAction
              icon={Store}
              title={t('marketer.dashboard.browseMarketplace')}
              description={t('marketer.dashboard.browseMarketplaceDesc')}
              onClick={() => setView('marketplace')}
            />
            <QuickAction
              icon={PlusCircle}
              title={t('marketer.dashboard.createCommissionOrder')}
              description={t('marketer.dashboard.createCommissionOrderDesc')}
              onClick={() => setView('create-commission-order')}
              primary
            />
            <QuickAction
              icon={Wallet}
              title={t('marketer.dashboard.myWallet')}
              description={t('marketer.dashboard.myWalletDesc')}
              onClick={() => setView('wallet')}
            />
            <QuickAction
              icon={TrendingUp}
              title={t('marketer.dashboard.analytics')}
              description={t('marketer.dashboard.analyticsDesc')}
              onClick={() => setView('analytics')}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function QuickAction({
  icon: Icon,
  title,
  description,
  onClick,
  primary,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  onClick: () => void
  primary?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'group flex items-start gap-3 rounded-xl border p-4 text-start transition-all hover:shadow-md ' +
        (primary
          ? 'border-primary/30 bg-primary/5 hover:bg-primary/10'
          : 'border-border bg-card hover:bg-muted/40')
      }
    >
      <div
        className={
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ' +
          (primary ? 'bg-brand-gold text-brand-brown' : 'bg-primary/10 text-primary')
        }
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p className="text-sm font-semibold">{title}</p>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
      </div>
    </button>
  )
}
