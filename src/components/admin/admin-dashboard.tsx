'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { MarketerStatusBadge } from '@/components/shared/status-badges'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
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
import { useAuthStore } from '@/stores/auth-store'
import { useT } from '@/hooks/use-t'
import {
  AreaChart, Area,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { toast } from 'sonner'
import { formatEGP, formatNumber, formatDate } from '@/lib/status-config'
import {
  DollarSign, ShoppingCart, Clock, Users, UserPlus, Package,
  TrendingUp, Eye, Trophy, Activity, Image as ImageIcon,
} from 'lucide-react'

// ===== Types =====
interface Kpis {
  totalProducts: number
  activeProducts: number
  totalMarketers: number
  activeMarketers: number
  pendingMarketers: number
  totalOrders: number
  pendingOrders: number
  completedOrders: number
  cancelledOrders: number
  totalSales: number
  totalMarketerEarnings: number
  pendingMarketerEarnings: number
}

interface OrdersByDay {
  date: string
  count: number
  revenue: number
}

interface BestSeller {
  productId: string
  _count: number
  product: { name: string; images: string } | null
}

interface MostViewed {
  id: string
  name: string
  images: string
  views: number
  salesCount: number
  conversionRate: number
}

interface RecentMarketer {
  id: string
  name: string
  email: string
  status: string
  createdAt: string
}

interface AdminAnalyticsData {
  kpis: Kpis
  ordersByDay: OrdersByDay[]
  bestSellingProducts: BestSeller[]
  mostViewedProducts: MostViewed[]
  recentMarketers: RecentMarketer[]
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

const CHART_PRIMARY = '#b89b5e'
const CHART_SECONDARY = '#5b0a19'

export function AdminDashboard() {
  const { user } = useAuthStore()
  const { t, locale } = useT()
  const [data, setData] = useState<AdminAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/analytics/admin')
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || t('admin.dashboard.unableToLoad'))
      }
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e.message || t('admin.dashboard.unableToLoad'))
      toast.error(e.message || t('admin.dashboard.unableToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  const firstName = user?.name?.split(' ')[0] || ''
  const greeting = firstName
    ? t('admin.dashboard.greeting', { name: firstName })
    : t('common.welcome')

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('nav.dashboard')} description={greeting} />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
          <Skeleton className="lg:col-span-2 h-[360px] rounded-xl" />
          <Skeleton className="h-[360px] rounded-xl" />
        </div>
        <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
          <Skeleton className="h-[320px] rounded-xl" />
          <Skeleton className="h-[320px] rounded-xl" />
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('nav.dashboard')} description={greeting} />
        <EmptyState
          icon={Activity}
          title={t('admin.dashboard.unableToLoad')}
          description={error || t('admin.dashboard.tryAgainLater')}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, bestSellingProducts, mostViewedProducts, recentMarketers } = data

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('nav.dashboard')}
        description={greeting}
        icon={Activity}
      />

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title={t('admin.kpi.totalSales')}
          value={formatEGP(kpis.totalSales, locale)}
          icon={DollarSign}
          variant="gold"
          subtitle={t('admin.dashboard.allTimeRevenue')}
        />
        <KpiCard
          title={t('admin.kpi.totalOrders')}
          value={formatNumber(kpis.totalOrders, locale)}
          icon={ShoppingCart}
          variant="default"
          subtitle={t('admin.dashboard.allOrdersSub')}
        />
        <KpiCard
          title={t('admin.kpi.pendingOrders')}
          value={formatNumber(kpis.pendingOrders, locale)}
          icon={Clock}
          variant="gold"
          subtitle={t('admin.kpi.pendingOrdersSub')}
        />
        <KpiCard
          title={t('admin.kpi.totalMarketers')}
          value={formatNumber(kpis.totalMarketers, locale)}
          icon={Users}
          variant="default"
          subtitle={t('admin.dashboard.activeCount', { count: kpis.activeMarketers })}
        />
        <KpiCard
          title={t('admin.kpi.pendingMarketers')}
          value={formatNumber(kpis.pendingMarketers, locale)}
          icon={UserPlus}
          variant="gold"
          subtitle={t('admin.kpi.pendingMarketersSub')}
        />
        <KpiCard
          title={t('admin.kpi.totalProducts')}
          value={formatNumber(kpis.totalProducts, locale)}
          icon={Package}
          variant="default"
          subtitle={t('admin.dashboard.activeCount', { count: kpis.activeProducts })}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Left (2/3) - Orders & Revenue chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {t('admin.charts.ordersRevenue')}
            </CardTitle>
            <CardDescription>{t('admin.dashboard.dailyTrend')}</CardDescription>
          </CardHeader>
          <CardContent>
            {ordersByDay.length === 0 ? (
              <EmptyState
                icon={Activity}
                title={t('admin.dashboard.noData')}
                description={t('admin.dashboard.noDataDesc')}
                className="py-8"
              />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={ordersByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_PRIMARY} stopOpacity={0.8} />
                      <stop offset="95%" stopColor={CHART_PRIMARY} stopOpacity={0.1} />
                    </linearGradient>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CHART_SECONDARY} stopOpacity={0.8} />
                      <stop offset="95%" stopColor={CHART_SECONDARY} stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d4" />
                  <XAxis dataKey="date" stroke="#7a6f60" fontSize={12} />
                  <YAxis yAxisId="left" stroke="#7a6f60" fontSize={12} />
                  <YAxis yAxisId="right" orientation="right" stroke="#7a6f60" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #d9d1c0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="count"
                    name={t('admin.dashboard.orders')}
                    stroke={CHART_PRIMARY}
                    fill="url(#colorOrders)"
                    strokeWidth={2}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="revenue"
                    name={t('admin.dashboard.revenue')}
                    stroke={CHART_SECONDARY}
                    fill="url(#colorRevenue)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
            <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_PRIMARY }} />
                {t('admin.dashboard.orders')}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_SECONDARY }} />
                {t('admin.dashboard.revenue')}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right (1/3) - Quick stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('admin.quickStats')}</CardTitle>
            <CardDescription>{t('admin.dashboard.snapshot')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <QuickStatRow label={t('admin.kpi.activeProducts')} value={formatNumber(kpis.activeProducts, locale)} icon={Package} />
            <QuickStatRow label={t('admin.kpi.completedOrders')} value={formatNumber(kpis.completedOrders, locale)} icon={TrendingUp} positive />
            <QuickStatRow label={t('admin.kpi.cancelledOrders')} value={formatNumber(kpis.cancelledOrders, locale)} icon={Activity} negative />
            <QuickStatRow label={t('admin.kpi.totalMarketerEarnings')} value={formatEGP(kpis.totalMarketerEarnings, locale)} icon={DollarSign} />
            <QuickStatRow label={t('admin.kpi.pendingEarnings')} value={formatEGP(kpis.pendingMarketerEarnings, locale)} icon={Clock} />
          </CardContent>
        </Card>
      </div>

      {/* Two-column lower section: Best Selling + Most Viewed */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* Best Selling */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              {t('admin.charts.bestSelling')}
            </CardTitle>
            <CardDescription>{t('admin.dashboard.top5Delivered')}</CardDescription>
          </CardHeader>
          <CardContent>
            {bestSellingProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title={t('admin.dashboard.noSalesYet')}
                description={t('admin.dashboard.noSalesDesc')}
                className="py-8"
              />
            ) : (
              <div className="space-y-2">
                {bestSellingProducts.map((item, idx) => {
                  const imgs = parseImages(item.product?.images)
                  return (
                    <div
                      key={item.productId}
                      className="flex items-center gap-3 rounded-lg border border-border/60 p-2.5 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {idx + 1}
                      </div>
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                        {imgs[0] ? (
                          <img src={imgs[0]} alt={item.product?.name || t('common.product')} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.product?.name || t('admin.dashboard.unknownProduct')}</p>
                        <p className="text-xs text-muted-foreground">{formatNumber(item._count, locale)} {t('common.orders')}</p>
                      </div>
                      <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
                        #{idx + 1}
                      </Badge>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Most Viewed */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              {t('admin.charts.mostViewed')}
            </CardTitle>
            <CardDescription>{t('admin.dashboard.top5Views')}</CardDescription>
          </CardHeader>
          <CardContent>
            {mostViewedProducts.length === 0 ? (
              <EmptyState
                icon={Eye}
                title={t('admin.dashboard.noViewsYet')}
                description={t('admin.dashboard.noViewsDesc')}
                className="py-8"
              />
            ) : (
              <div className="space-y-2">
                {mostViewedProducts.map((p, idx) => {
                  const imgs = parseImages(p.images)
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 rounded-lg border border-border/60 p-2.5 hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                        {idx + 1}
                      </div>
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                        {imgs[0] ? (
                          <img src={imgs[0]} alt={p.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatNumber(p.views, locale)} {t('admin.analytics.col.views')} · {formatNumber(p.salesCount, locale)} {t('admin.analytics.col.sales')}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="text-sm font-semibold text-primary">
                          {p.conversionRate.toFixed(1)}%
                        </p>
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{t('admin.dashboard.convRate')}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Marketers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            {t('admin.charts.recentMarketers')}
          </CardTitle>
          <CardDescription>{t('admin.dashboard.recent5Marketers')}</CardDescription>
        </CardHeader>
        <CardContent>
          {recentMarketers.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t('admin.dashboard.noMarketersYet')}
              description={t('admin.dashboard.noMarketersDesc')}
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>{t('common.name')}</TableHead>
                    <TableHead className="hidden sm:table-cell">{t('common.email')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-end">{t('admin.marketers.col.joined')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentMarketers.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground" dir="ltr">{m.email}</TableCell>
                      <TableCell>
                        <MarketerStatusBadge status={m.status} />
                      </TableCell>
                      <TableCell className="text-end text-sm text-muted-foreground">
                        {formatDate(m.createdAt, locale)}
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
  )
}

function QuickStatRow({
  label,
  value,
  icon: Icon,
  positive,
  negative,
}: {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  positive?: boolean
  negative?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </div>
        <span className="text-sm text-muted-foreground truncate">{label}</span>
      </div>
      <span
        className={
          'text-sm font-semibold tabular-nums ' +
          (positive ? 'text-emerald-600' : negative ? 'text-brand-red' : 'text-foreground')
        }
      >
        {value}
      </span>
    </div>
  )
}
