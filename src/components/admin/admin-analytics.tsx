'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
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
import {
  AreaChart, Area,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { toast } from 'sonner'
import { formatEGP, formatNumber } from '@/lib/status-config'
import { useT } from '@/hooks/use-t'
import {
  BarChart3, TrendingUp, Eye, Trophy, Package, DollarSign,
  ShoppingCart, Users, Image as ImageIcon, Activity, Percent,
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

interface AdminAnalyticsData {
  kpis: Kpis
  ordersByDay: OrdersByDay[]
  bestSellingProducts: BestSeller[]
  mostViewedProducts: MostViewed[]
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

const PIE_COLORS = [
  CHART_COLORS.primary,
  CHART_COLORS.secondary,
  CHART_COLORS.tertiary,
  CHART_COLORS.light,
  CHART_COLORS.bronze,
]

export function AdminAnalytics() {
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
        throw new Error(j?.error || t('admin.analytics.unableToLoad'))
      }
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e.message || t('admin.analytics.unableToLoad'))
      toast.error(e.message || t('admin.analytics.unableToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('admin.analytics.title')} description={t('admin.analytics.subtitle')} icon={BarChart3} />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="h-4 w-4 animate-pulse text-primary" />
          {t('admin.analytics.loading')}
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[360px] rounded-xl" />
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
        <PageHeader title={t('admin.analytics.title')} description={t('admin.analytics.subtitle')} icon={BarChart3} />
        <EmptyState
          icon={Activity}
          title={t('admin.analytics.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, bestSellingProducts, mostViewedProducts } = data

  // Order status distribution from KPIs
  const statusDistribution = [
    { name: t('status.order.PENDING'), value: kpis.pendingOrders, color: PIE_COLORS[0] },
    { name: t('status.order.DELIVERED'), value: kpis.completedOrders, color: PIE_COLORS[1] },
    {
      name: t('admin.analytics.inProgress'),
      value: Math.max(0, kpis.totalOrders - kpis.pendingOrders - kpis.completedOrders - kpis.cancelledOrders),
      color: PIE_COLORS[2],
    },
    { name: t('status.order.CANCELLED'), value: kpis.cancelledOrders, color: PIE_COLORS[3] },
  ].filter((s) => s.value > 0)

  const totalForDist = statusDistribution.reduce((s, x) => s + x.value, 0) || 1

  const totalRevenue = ordersByDay.reduce((s, d) => s + d.revenue, 0)
  const totalOrders = ordersByDay.reduce((s, d) => s + d.count, 0)
  const avgConversion = mostViewedProducts.length > 0
    ? mostViewedProducts.reduce((s, p) => s + p.conversionRate, 0) / mostViewedProducts.length
    : 0

  // Top products bar chart data (using best sellers)
  const topProductsChartData = bestSellingProducts.map((b) => {
    const name = b.product?.name || t('admin.analytics.unknownProduct')
    return {
      name: name.length > 14 ? name.slice(0, 12) + '…' : name,
      orders: b._count,
    }
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.analytics.title')}
        description={t('admin.analytics.subtitle')}
        icon={BarChart3}
        action={
          <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
            {t('admin.analytics.last7daysBadge')}
          </Badge>
        }
      />

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('admin.analytics.totalSales7d')}
          value={formatEGP(totalRevenue, locale)}
          icon={DollarSign}
          variant="gold"
          subtitle={t('admin.analytics.totalSalesSub')}
        />
        <KpiCard
          title={t('admin.analytics.orders7d')}
          value={formatNumber(totalOrders, locale)}
          icon={ShoppingCart}
          variant="default"
          subtitle={t('admin.analytics.orders7dSub')}
        />
        <KpiCard
          title={t('admin.kpi.activeMarketers')}
          value={formatNumber(kpis.activeMarketers, locale)}
          icon={Users}
          variant="default"
          subtitle={t('admin.analytics.totalShort', { count: formatNumber(kpis.totalMarketers, locale) })}
        />
        <KpiCard
          title={t('admin.analytics.avgConversion')}
          value={`${avgConversion.toFixed(1)}%`}
          icon={Percent}
          variant="gold"
          subtitle={t('admin.analytics.avgConversionSub')}
        />
      </div>

      {/* Revenue & Orders over time */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            {t('admin.charts.revenueOrders')}
          </CardTitle>
          <CardDescription>{t('admin.analytics.revenueOrdersDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          {ordersByDay.length === 0 ? (
            <EmptyState
              icon={Activity}
              title={t('admin.analytics.noDataYet')}
              description={t('admin.analytics.noDataDesc')}
              className="py-8"
            />
          ) : (
            <ResponsiveContainer width="100%" height={320}>
              <AreaChart data={ordersByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.primary} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={CHART_COLORS.primary} stopOpacity={0.1} />
                  </linearGradient>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.secondary} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={CHART_COLORS.secondary} stopOpacity={0.1} />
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
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="count"
                  name={t('common.orders')}
                  stroke={CHART_COLORS.primary}
                  fill="url(#colorOrders)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="revenue"
                  name={t('admin.analytics.col.revenue')}
                  stroke={CHART_COLORS.secondary}
                  fill="url(#colorRevenue)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Pie chart + bar chart row */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* Order status distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              {t('admin.charts.orderStatus')}
            </CardTitle>
            <CardDescription>{t('admin.analytics.noOrdersDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {statusDistribution.length === 0 ? (
              <EmptyState
                icon={Activity}
                title={t('admin.analytics.noOrdersYet')}
                description={t('admin.analytics.noOrdersDesc')}
                className="py-8"
              />
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      innerRadius={45}
                      paddingAngle={2}
                      label={({ name, value }) => `${name}: ${value}`}
                      labelLine={false}
                    >
                      {statusDistribution.map((entry, idx) => (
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
                <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-1">
                  {statusDistribution.map((s) => (
                    <div key={s.name} className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-1.5">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                        <span className="text-sm text-muted-foreground">{s.name}</span>
                      </div>
                      <div className="text-end">
                        <p className="text-sm font-semibold tabular-nums">{formatNumber(s.value, locale)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {((s.value / totalForDist) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top products bar chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              {t('admin.analytics.topProductsTitle')}
            </CardTitle>
            <CardDescription>{t('admin.analytics.topProductsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {topProductsChartData.length === 0 ? (
              <EmptyState
                icon={Package}
                title={t('admin.analytics.noSalesYet')}
                description={t('admin.analytics.noSalesDesc')}
                className="py-8"
              />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={topProductsChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d4" />
                  <XAxis dataKey="name" stroke="#7a6f60" fontSize={11} />
                  <YAxis stroke="#7a6f60" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: 'rgba(184, 155, 94, 0.08)' }}
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #d9d1c0',
                      borderRadius: 8,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="orders" name={t('common.orders')} fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tables */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {/* Best Selling Products table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              {t('admin.charts.bestSelling')}
            </CardTitle>
            <CardDescription>{t('admin.analytics.bestSellingDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {bestSellingProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title={t('admin.analytics.noSalesYet')}
                description={t('admin.analytics.noSalesDesc')}
                className="py-8"
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>{t('admin.analytics.col.product')}</TableHead>
                      <TableHead className="text-end">{t('admin.analytics.col.ordersCount')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bestSellingProducts.map((b, idx) => {
                      const imgs = parseImages(b.product?.images)
                      return (
                        <TableRow key={b.productId}>
                          <TableCell className="font-bold text-primary">{idx + 1}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
                                {imgs[0] ? (
                                  <img src={imgs[0]} alt={b.product?.name || t('common.product')} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                    <ImageIcon className="h-4 w-4" />
                                  </div>
                                )}
                              </div>
                              <span className="truncate text-sm font-medium">{b.product?.name || t('admin.analytics.unknownProduct')}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-end font-semibold tabular-nums">{formatNumber(b._count, locale)}</TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Most Viewed Products table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" />
              {t('admin.charts.mostViewed')}
            </CardTitle>
            <CardDescription>{t('admin.analytics.mostViewedDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {mostViewedProducts.length === 0 ? (
              <EmptyState
                icon={Eye}
                title={t('admin.analytics.noViewsYet')}
                description={t('admin.analytics.noViewsDesc')}
                className="py-8"
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>{t('admin.analytics.col.product')}</TableHead>
                      <TableHead className="text-end">{t('admin.analytics.col.views')}</TableHead>
                      <TableHead className="text-end">{t('admin.analytics.col.sales')}</TableHead>
                      <TableHead className="text-end">{t('admin.analytics.col.conversion')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mostViewedProducts.map((p, idx) => {
                      const imgs = parseImages(p.images)
                      return (
                        <TableRow key={p.id}>
                          <TableCell className="font-bold text-primary">{idx + 1}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
                                {imgs[0] ? (
                                  <img src={imgs[0]} alt={p.name} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                    <ImageIcon className="h-4 w-4" />
                                  </div>
                                )}
                              </div>
                              <span className="truncate text-sm font-medium max-w-[140px]">{p.name}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-end tabular-nums">{formatNumber(p.views, locale)}</TableCell>
                          <TableCell className="text-end tabular-nums">{formatNumber(p.salesCount, locale)}</TableCell>
                          <TableCell className="text-end">
                            <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
                              {p.conversionRate.toFixed(1)}%
                            </Badge>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Marketer performance summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            {t('admin.analytics.marketerPerformanceTitle')}
          </CardTitle>
          <CardDescription>{t('admin.analytics.marketerPerformanceDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('admin.kpi.totalMarketerEarnings')}</p>
              <p dir="ltr" className="mt-2 text-2xl font-bold text-foreground text-start">{formatEGP(kpis.totalMarketerEarnings, locale)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t('admin.analytics.totalMarketerEarningsAllTime')}</p>
            </div>
            <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('admin.kpi.pendingEarnings')}</p>
              <p dir="ltr" className="mt-2 text-2xl font-bold text-amber-900 text-start">{formatEGP(kpis.pendingMarketerEarnings, locale)}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t('admin.analytics.pendingEarningsSub')}</p>
            </div>
            <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('admin.kpi.activeMarketers')}</p>
              <p dir="ltr" className="mt-2 text-2xl font-bold text-emerald-900 text-start">
                {formatNumber(kpis.activeMarketers, locale)}
                <span className="ms-1 text-sm font-medium text-muted-foreground">/ {formatNumber(kpis.totalMarketers, locale)}</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {kpis.pendingMarketers > 0
                  ? t('admin.analytics.pendingApprovalCount', { count: formatNumber(kpis.pendingMarketers, locale) })
                  : t('admin.analytics.allApproved')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
