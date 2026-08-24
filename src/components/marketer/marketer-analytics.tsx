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
  PieChart, Pie, Cell,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import { toast } from 'sonner'
import { useT } from '@/hooks/use-t'
import { formatEGP, formatNumber } from '@/lib/status-config'
import {
  BarChart3, TrendingUp, CheckCircle2, XCircle, Percent,
  ShoppingCart, Activity, Trophy, Image as ImageIcon,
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

export function MarketerAnalytics() {
  const { t, locale } = useT()
  const [data, setData] = useState<MarketerAnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/analytics/marketer')
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || t('marketerAnalytics.unableToLoad'))
      }
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e.message || t('marketerAnalytics.unableToLoad'))
      toast.error(e.message || t('marketerAnalytics.unableToLoad'))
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
        <PageHeader title={t('marketerAnalytics.title')} description={t('marketerAnalytics.trackMarketingPerformance')} icon={BarChart3} />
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
        <PageHeader title={t('marketerAnalytics.title')} description={t('marketerAnalytics.trackMarketingPerformance')} icon={BarChart3} />
        <EmptyState
          icon={Activity}
          title={t('marketerAnalytics.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, topProducts, statusDistribution } = data

  const conversionRate = kpis.totalOrders > 0
    ? (kpis.completedOrders / kpis.totalOrders) * 100
    : 0

  const totalEarnings7d = ordersByDay.reduce((s, d) => s + d.earnings, 0)
  const totalOrders7d = ordersByDay.reduce((s, d) => s + d.count, 0)

  // Pie data
  const pieData = statusDistribution.map((s) => ({
    name: t(`status.order.${s.orderStatus}`),
    value: s._count,
    color: STATUS_COLORS[s.orderStatus] || CHART_COLORS.bronze,
  }))
  const totalForDist = pieData.reduce((s, x) => s + x.value, 0) || 1

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('marketerAnalytics.title')}
        description={t('marketerAnalytics.trackMarketingPerformance')}
        icon={BarChart3}
        action={
          <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
            {t('marketerAnalytics.last7Days')}
          </Badge>
        }
      />

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('marketerAnalytics.totalOrders')}
          value={formatNumber(kpis.totalOrders, locale)}
          icon={ShoppingCart}
          variant="default"
          subtitle={t('marketerAnalytics.inLast7d', { count: totalOrders7d })}
        />
        <KpiCard
          title={t('marketerAnalytics.completed')}
          value={formatNumber(kpis.completedOrders, locale)}
          icon={CheckCircle2}
          variant="gold"
          subtitle={t('marketerAnalytics.deliveredOrders')}
        />
        <KpiCard
          title={t('marketerAnalytics.cancelled')}
          value={formatNumber(kpis.cancelledOrders, locale)}
          icon={XCircle}
          variant="red"
          subtitle={t('marketerAnalytics.cancelledRejected')}
        />
        <KpiCard
          title={t('marketerAnalytics.conversionRate')}
          value={`${conversionRate.toFixed(1)}%`}
          icon={Percent}
          variant="default"
          subtitle={t('marketerAnalytics.completedTotal')}
        />
      </div>

      {/* Combined Orders & Earnings chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            {t('marketerAnalytics.ordersAndEarningsOverTime')}
          </CardTitle>
          <CardDescription>
            {t('marketerAnalytics.combinedChartDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ordersByDay.every((d) => d.count === 0 && d.earnings === 0) ? (
            <EmptyState
              icon={Activity}
              title={t('marketerAnalytics.noActivityYet')}
              description={t('marketerAnalytics.noActivityDesc')}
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
                  <linearGradient id="colorEarn" x1="0" y1="0" x2="0" y2="1">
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
                  formatter={(value: number, name: string) => {
                    if (name === t('marketer.dashboard.chartEarningsLabel')) return [formatEGP(value, locale), name]
                    return [formatNumber(value, locale), name]
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  yAxisId="left"
                  type="monotone"
                  dataKey="count"
                  name={t('marketerAnalytics.chartOrdersLabel')}
                  stroke={CHART_COLORS.primary}
                  fill="url(#colorOrders)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="earnings"
                  name={t('marketer.dashboard.chartEarningsLabel')}
                  stroke={CHART_COLORS.secondary}
                  fill="url(#colorEarn)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Status distribution pie */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            {t('marketerAnalytics.statusDistribution')}
          </CardTitle>
          <CardDescription>{t('marketerAnalytics.statusDistDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          {pieData.length === 0 ? (
            <EmptyState
              icon={Activity}
              title={t('marketer.dashboard.noOrdersMini')}
              description={t('marketerAnalytics.noOrdersStatusDesc')}
              className="py-8"
            />
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={50}
                    paddingAngle={2}
                    label={({ name, value }) => `${name}: ${value}`}
                    labelLine={false}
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
              <div className="grid w-full grid-cols-2 gap-2 sm:w-auto sm:grid-cols-1">
                {pieData.map((s) => (
                  <div key={s.name} className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
                      <span className="text-sm text-muted-foreground">{s.name}</span>
                    </div>
                    <div className="text-end">
                      <p className="text-sm font-semibold tabular-nums">{s.value}</p>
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

      {/* Top performing products table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            {t('marketerAnalytics.topProducts')}
          </CardTitle>
          <CardDescription>{t('marketerAnalytics.topProductsDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title={t('marketerAnalytics.noSalesYet')}
              description={t('marketerAnalytics.noSalesDesc')}
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="w-12">{t('marketerAnalytics.col.num')}</TableHead>
                    <TableHead>{t('marketerAnalytics.col.product')}</TableHead>
                    <TableHead className="text-end">{t('marketerAnalytics.col.orders')}</TableHead>
                    <TableHead className="text-end">{t('marketerAnalytics.col.earnings')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((p, idx) => {
                    const imgs = parseImages(p.product?.images)
                    const earnings = p._sum?.marketerProfit || 0
                    return (
                      <TableRow key={p.productId}>
                        <TableCell className="font-bold text-primary">{idx + 1}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                              {imgs[0] ? (
                                <img src={imgs[0]} alt={p.product?.name || ''} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                  <ImageIcon className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                            <span className="truncate text-sm font-medium max-w-[260px]">
                              {p.product?.name || t('marketerAnalytics.unknownProduct')}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-end font-semibold tabular-nums">{p._count}</TableCell>
                        <TableCell className="text-end">
                          <span className="text-sm font-semibold text-emerald-600 tabular-nums" dir="ltr">
                            {formatEGP(earnings, locale)}
                          </span>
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

      {/* Summary card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            {t('marketerAnalytics.performanceSummary')}
          </CardTitle>
          <CardDescription>{t('marketerAnalytics.last7dGlance')}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('marketerAnalytics.orders7d')}</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(totalOrders7d, locale)}</p>
            </div>
            <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('marketerAnalytics.earnings7d')}</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900" dir="ltr">{formatEGP(totalEarnings7d, locale)}</p>
            </div>
            <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('marketer.dashboard.pendingEarnings')}</p>
              <p className="mt-2 text-2xl font-bold text-amber-900" dir="ltr">{formatEGP(kpis.pendingEarnings, locale)}</p>
            </div>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">{t('marketer.dashboard.availableBalance')}</p>
              <p className="mt-2 text-2xl font-bold text-foreground" dir="ltr">{formatEGP(kpis.availableBalance, locale)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
