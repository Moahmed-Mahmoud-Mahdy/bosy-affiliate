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

const STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  PREPARING: 'Preparing',
  SHIPPED: 'Shipped',
  OUT_FOR_DELIVERY: 'Out for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REJECTED: 'Rejected',
  RETURNED: 'Returned',
  FAILED_DELIVERY: 'Failed',
}

export function MarketerAnalytics() {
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
        <PageHeader title="Analytics" description="Track your marketing performance" icon={BarChart3} />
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
        <PageHeader title="Analytics" description="Track your marketing performance" icon={BarChart3} />
        <EmptyState
          icon={Activity}
          title="Unable to load analytics"
          description={error || 'Please try again later.'}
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
    name: STATUS_LABEL[s.orderStatus] || s.orderStatus,
    value: s._count,
    color: STATUS_COLORS[s.orderStatus] || CHART_COLORS.bronze,
  }))
  const totalForDist = pieData.reduce((s, x) => s + x.value, 0) || 1

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        description="Track your marketing performance"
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
          title="Total Orders"
          value={formatNumber(kpis.totalOrders)}
          icon={ShoppingCart}
          variant="default"
          subtitle={`${totalOrders7d} in last 7d`}
        />
        <KpiCard
          title="Completed"
          value={formatNumber(kpis.completedOrders)}
          icon={CheckCircle2}
          variant="gold"
          subtitle="Delivered orders"
        />
        <KpiCard
          title="Cancelled"
          value={formatNumber(kpis.cancelledOrders)}
          icon={XCircle}
          variant="red"
          subtitle="Cancelled / rejected"
        />
        <KpiCard
          title="Conversion Rate"
          value={`${conversionRate.toFixed(1)}%`}
          icon={Percent}
          variant="default"
          subtitle="Completed / total"
        />
      </div>

      {/* Combined Orders & Earnings chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Orders & Earnings Over Time
          </CardTitle>
          <CardDescription>
            Daily orders (left axis) and earnings in EGP (right axis) — last 7 days
          </CardDescription>
        </CardHeader>
        <CardContent>
          {ordersByDay.every((d) => d.count === 0 && d.earnings === 0) ? (
            <EmptyState
              icon={Activity}
              title="No activity yet"
              description="Your order and earnings trend will appear here."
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
                    if (name === 'Earnings') return [formatEGP(value), name]
                    return [formatNumber(value), name]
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
                  dataKey="earnings"
                  name="Earnings"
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
            Order Status Distribution
          </CardTitle>
          <CardDescription>Breakdown of all your orders by status</CardDescription>
        </CardHeader>
        <CardContent>
          {pieData.length === 0 ? (
            <EmptyState
              icon={Activity}
              title="No orders yet"
              description="Your status distribution will appear here."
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

      {/* Top performing products table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-primary" />
            Top Performing Products
          </CardTitle>
          <CardDescription>Your best sellers by delivered order count</CardDescription>
        </CardHeader>
        <CardContent>
          {topProducts.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No sales yet"
              description="Your top performing products will appear here once orders are delivered."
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
                    <TableHead className="text-right">Total Earnings</TableHead>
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
                                 
                                <img src={imgs[0]} alt={p.product?.name || 'Product'} className="h-full w-full object-cover" />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                                  <ImageIcon className="h-4 w-4" />
                                </div>
                              )}
                            </div>
                            <span className="truncate text-sm font-medium max-w-[260px]">
                              {p.product?.name || 'Unknown product'}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">{p._count}</TableCell>
                        <TableCell className="text-right">
                          <span className="text-sm font-semibold text-emerald-600 tabular-nums">
                            {formatEGP(earnings)}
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
            Performance Summary
          </CardTitle>
          <CardDescription>Your last 7 days at a glance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">Orders (7d)</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{formatNumber(totalOrders7d)}</p>
            </div>
            <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">Earnings (7d)</p>
              <p className="mt-2 text-2xl font-bold text-emerald-900">{formatEGP(totalEarnings7d)}</p>
            </div>
            <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
              <p className="text-xs font-medium text-muted-foreground">Pending Earnings</p>
              <p className="mt-2 text-2xl font-bold text-amber-900">{formatEGP(kpis.pendingEarnings)}</p>
            </div>
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
              <p className="text-xs font-medium text-muted-foreground">Available Balance</p>
              <p className="mt-2 text-2xl font-bold text-foreground">{formatEGP(kpis.availableBalance)}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
