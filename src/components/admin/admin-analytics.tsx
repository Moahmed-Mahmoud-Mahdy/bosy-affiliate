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
        throw new Error(j?.error || 'Failed to load analytics')
      }
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e.message || 'Failed to load analytics')
      toast.error(e.message || 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Analytics" description="Performance insights for the last 7 days" icon={BarChart3} />
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity className="h-4 w-4 animate-pulse text-primary" />
          Loading analytics...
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
        <PageHeader title="Analytics" description="Performance insights for the last 7 days" icon={BarChart3} />
        <EmptyState
          icon={Activity}
          title="Unable to load analytics"
          description={error || 'Please try again later.'}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, bestSellingProducts, mostViewedProducts } = data

  // Order status distribution from KPIs
  const statusDistribution = [
    { name: 'Pending', value: kpis.pendingOrders, color: PIE_COLORS[0] },
    { name: 'Completed', value: kpis.completedOrders, color: PIE_COLORS[1] },
    {
      name: 'In Progress',
      value: Math.max(0, kpis.totalOrders - kpis.pendingOrders - kpis.completedOrders - kpis.cancelledOrders),
      color: PIE_COLORS[2],
    },
    { name: 'Cancelled', value: kpis.cancelledOrders, color: PIE_COLORS[3] },
  ].filter((s) => s.value > 0)

  const totalForDist = statusDistribution.reduce((s, x) => s + x.value, 0) || 1

  const totalRevenue = ordersByDay.reduce((s, d) => s + d.revenue, 0)
  const totalOrders = ordersByDay.reduce((s, d) => s + d.count, 0)
  const avgConversion = mostViewedProducts.length > 0
    ? mostViewedProducts.reduce((s, p) => s + p.conversionRate, 0) / mostViewedProducts.length
    : 0

  // Top products bar chart data (using best sellers)
  const topProductsChartData = bestSellingProducts.map((b) => {
    const name = b.product?.name || 'Unknown'
    return {
      name: name.length > 14 ? name.slice(0, 12) + '…' : name,
      orders: b._count,
    }
  })

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Performance insights for the last 7 days"
        icon={BarChart3}
        action={
          <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
            Last 7 days
          </Badge>
        }
      />

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Sales (7d)"
          value={formatEGP(totalRevenue)}
          icon={DollarSign}
          variant="gold"
          subtitle="From recent orders"
        />
        <KpiCard
          title="Orders (7d)"
          value={formatNumber(totalOrders)}
          icon={ShoppingCart}
          variant="default"
          subtitle="Placed recently"
        />
        <KpiCard
          title="Active Marketers"
          value={formatNumber(kpis.activeMarketers)}
          icon={Users}
          variant="default"
          subtitle={`${kpis.totalMarketers} total`}
        />
        <KpiCard
          title="Avg Conversion"
          value={`${avgConversion.toFixed(1)}%`}
          icon={Percent}
          variant="gold"
          subtitle="Top 5 viewed"
        />
      </div>

      {/* Revenue & Orders over time */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Revenue & Orders Over Time
          </CardTitle>
          <CardDescription>Daily order count and revenue trend (last 7 days)</CardDescription>
        </CardHeader>
        <CardContent>
          {ordersByDay.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No data yet"
              description="Order activity will appear here once orders are placed."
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
                  name="Orders"
                  stroke={CHART_COLORS.primary}
                  fill="url(#colorOrders)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="right"
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (EGP)"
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
              Order Status Distribution
            </CardTitle>
            <CardDescription>All-time breakdown by status</CardDescription>
          </CardHeader>
          <CardContent>
            {statusDistribution.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No orders yet"
                description="Status distribution will appear here."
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
                      <div className="text-right">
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

        {/* Top products bar chart */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              Top Products by Orders
            </CardTitle>
            <CardDescription>Best selling products by delivered order count</CardDescription>
          </CardHeader>
          <CardContent>
            {topProductsChartData.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No sales yet"
                description="Top products will appear here once orders are delivered."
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
                  <Bar dataKey="orders" name="Orders" fill={CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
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
              Best Selling Products
            </CardTitle>
            <CardDescription>Top 5 by delivered order count</CardDescription>
          </CardHeader>
          <CardContent>
            {bestSellingProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No sales yet"
                description="Best sellers will appear here once orders are delivered."
                className="py-8"
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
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
                                   
                                  <img src={imgs[0]} alt={b.product?.name || 'Product'} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                    <ImageIcon className="h-4 w-4" />
                                  </div>
                                )}
                              </div>
                              <span className="truncate text-sm font-medium">{b.product?.name || 'Unknown product'}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-semibold tabular-nums">{b._count}</TableCell>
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
              Most Viewed Products
            </CardTitle>
            <CardDescription>Top 5 by views with conversion stats</CardDescription>
          </CardHeader>
          <CardContent>
            {mostViewedProducts.length === 0 ? (
              <EmptyState
                icon={Eye}
                title="No views yet"
                description="Products with the most views will appear here."
                className="py-8"
              />
            ) : (
              <div className="overflow-hidden rounded-lg border border-border/60">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40">
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead className="text-right">Views</TableHead>
                      <TableHead className="text-right">Sales</TableHead>
                      <TableHead className="text-right">Conv.</TableHead>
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
                          <TableCell className="text-right tabular-nums">{formatNumber(p.views)}</TableCell>
                          <TableCell className="text-right tabular-nums">{formatNumber(p.salesCount)}</TableCell>
                          <TableCell className="text-right">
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
            Marketer Performance Summary
          </CardTitle>
          <CardDescription>Aggregate earnings across all marketers</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">Total Marketer Earnings</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{formatEGP(kpis.totalMarketerEarnings)}</p>
              <p className="mt-1 text-xs text-muted-foreground">All-time across all marketers</p>
            </div>
            <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">Pending Earnings</p>
              <p className="mt-2 text-2xl font-bold text-amber-900">{formatEGP(kpis.pendingMarketerEarnings)}</p>
              <p className="mt-1 text-xs text-muted-foreground">Awaiting order delivery</p>
            </div>
            <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">Active Marketers</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900">
                {formatNumber(kpis.activeMarketers)}
                <span className="ml-1 text-sm font-medium text-muted-foreground">/ {formatNumber(kpis.totalMarketers)}</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {kpis.pendingMarketers > 0 ? `${kpis.pendingMarketers} pending approval` : 'All approved'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
