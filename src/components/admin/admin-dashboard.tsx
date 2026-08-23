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
        throw new Error(j?.error || 'Failed to load dashboard data')
      }
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e.message || 'Failed to load dashboard data')
      toast.error(e.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const greeting = user?.name ? `Welcome back, ${user.name.split(' ')[0]}!` : 'Welcome back!'

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Dashboard" description={greeting} />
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
        <PageHeader title="Dashboard" description={greeting} />
        <EmptyState
          icon={Activity}
          title="Unable to load dashboard"
          description={error || 'Please try again later.'}
        />
      </div>
    )
  }

  const { kpis, ordersByDay, bestSellingProducts, mostViewedProducts, recentMarketers } = data
  const totalQuickStat = kpis.activeProducts + kpis.completedOrders + kpis.cancelledOrders

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={greeting}
        icon={Activity}
      />

      {/* KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          title="Total Sales"
          value={formatEGP(kpis.totalSales)}
          icon={DollarSign}
          variant="gold"
          subtitle="All-time revenue"
        />
        <KpiCard
          title="Total Orders"
          value={formatNumber(kpis.totalOrders)}
          icon={ShoppingCart}
          variant="default"
          subtitle="All orders"
        />
        <KpiCard
          title="Pending Orders"
          value={formatNumber(kpis.pendingOrders)}
          icon={Clock}
          variant="gold"
          subtitle="Needs review"
        />
        <KpiCard
          title="Total Marketers"
          value={formatNumber(kpis.totalMarketers)}
          icon={Users}
          variant="default"
          subtitle={`${kpis.activeMarketers} active`}
        />
        <KpiCard
          title="Pending Marketers"
          value={formatNumber(kpis.pendingMarketers)}
          icon={UserPlus}
          variant="gold"
          subtitle="Awaiting approval"
        />
        <KpiCard
          title="Total Products"
          value={formatNumber(kpis.totalProducts)}
          icon={Package}
          variant="default"
          subtitle={`${kpis.activeProducts} active`}
        />
      </div>

      {/* Charts row */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        {/* Left (2/3) - Orders & Revenue chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Orders & Revenue (Last 7 Days)
            </CardTitle>
            <CardDescription>Daily order count and revenue trend</CardDescription>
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
                    name="Orders"
                    stroke={CHART_PRIMARY}
                    fill="url(#colorOrders)"
                    strokeWidth={2}
                  />
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="revenue"
                    name="Revenue"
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
                Orders
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_SECONDARY }} />
                Revenue (EGP)
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right (1/3) - Quick stats */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Quick Stats</CardTitle>
            <CardDescription>Snapshot of platform activity</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <QuickStatRow label="Active Products" value={formatNumber(kpis.activeProducts)} icon={Package} />
            <QuickStatRow label="Completed Orders" value={formatNumber(kpis.completedOrders)} icon={TrendingUp} positive />
            <QuickStatRow label="Cancelled Orders" value={formatNumber(kpis.cancelledOrders)} icon={Activity} negative />
            <QuickStatRow label="Marketer Earnings" value={formatEGP(kpis.totalMarketerEarnings)} icon={DollarSign} />
            <QuickStatRow label="Pending Earnings" value={formatEGP(kpis.pendingMarketerEarnings)} icon={Clock} />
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
                           
                          <img src={imgs[0]} alt={item.product?.name || 'Product'} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ImageIcon className="h-4 w-4" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.product?.name || 'Unknown product'}</p>
                        <p className="text-xs text-muted-foreground">{formatNumber(item._count)} orders</p>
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
                          {formatNumber(p.views)} views · {formatNumber(p.salesCount)} sales
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-primary">
                          {p.conversionRate.toFixed(1)}%
                        </p>
                        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">conv. rate</p>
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
            Recent Marketer Registrations
          </CardTitle>
          <CardDescription>5 most recent marketers</CardDescription>
        </CardHeader>
        <CardContent>
          {recentMarketers.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No marketers yet"
              description="New marketer registrations will appear here."
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentMarketers.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{m.email}</TableCell>
                      <TableCell>
                        <MarketerStatusBadge status={m.status} />
                      </TableCell>
                      <TableCell className="text-right text-sm text-muted-foreground">
                        {formatDate(m.createdAt)}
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
