'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  PieChart, Pie, Cell,
  ResponsiveContainer, Tooltip,
} from 'recharts'
import { toast } from 'sonner'
import { formatEGP, formatNumber, formatDateTime } from '@/lib/status-config'
import { useUIStore } from '@/stores/ui-store'
import {
  Wallet, DollarSign, Clock, CheckCircle2, ArrowDownToLine,
  TrendingUp, Info, Activity, ShoppingCart, ScrollText,
} from 'lucide-react'

// ===== Types =====
interface WalletData {
  id?: string
  totalEarnings: number
  pendingEarnings: number
  availableBalance: number
  withdrawnAmount: number
  transactions?: WalletTxn[]
}

interface WalletTxn {
  id: string
  type: string
  amount: number
  status: string
  description: string
  orderId: string | null
  createdAt: string
  order?: {
    orderNumber: string
    type: string
  } | null
}

const TXN_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  AVAILABLE: 'Available',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

const CHART_COLORS = {
  primary: '#b89b5e',
  secondary: '#5b0a19',
  tertiary: '#2b211d',
  light: '#c4a96a',
  bronze: '#8a6d3b',
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'PENDING':
      return 'bg-amber-100 text-amber-900 border-amber-300'
    case 'AVAILABLE':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300'
    case 'COMPLETED':
      return 'bg-emerald-600 text-white border-emerald-700'
    case 'CANCELLED':
      return 'bg-gray-200 text-gray-800 border-gray-400'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300'
  }
}

export function MarketerEarnings() {
  const { setView } = useUIStore()
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [transactions, setTransactions] = useState<WalletTxn[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wallet')
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || 'Failed to load earnings')
      }
      const json = await res.json()
      setWallet(json.wallet)
      setTransactions(json.wallet?.transactions || [])
    } catch (e: any) {
      setError(e.message || 'Failed to load earnings')
      toast.error(e.message || 'Failed to load earnings')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // Only show earnings (not withdrawals) in recent earnings table
  const earningsTxns = useMemo(() => {
    return transactions.filter((t) => t.type === 'EARNING')
  }, [transactions])

  // Breakdown by order type
  const breakdown = useMemo(() => {
    const map = { PRODUCT: 0, COMMISSION: 0 }
    for (const t of transactions) {
      if (t.type !== 'EARNING') continue
      const orderType = t.order?.type
      if (orderType === 'COMMISSION') {
        map.COMMISSION += t.amount
      } else {
        map.PRODUCT += t.amount
      }
    }
    return map
  }, [transactions])

  const totalEarningsSum = breakdown.PRODUCT + breakdown.COMMISSION
  const breakdownData = [
    { name: 'Product Orders', value: breakdown.PRODUCT, color: CHART_COLORS.primary },
    { name: 'Commission Orders', value: breakdown.COMMISSION, color: CHART_COLORS.secondary },
  ].filter((d) => d.value > 0)
  const breakdownTotal = totalEarningsSum || 1

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Earnings" description="Track your earnings and payouts" icon={Wallet} />
        <Skeleton className="h-[180px] rounded-2xl" />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[480px] rounded-xl" />
      </div>
    )
  }

  if (error || !wallet) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Earnings" description="Track your earnings and payouts" icon={Wallet} />
        <EmptyState
          icon={Activity}
          title="Unable to load earnings"
          description={error || 'Please try again later.'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Earnings"
        description="Track your earnings and payouts"
        icon={Wallet}
      />

      {/* Wallet balance cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Available Balance"
          value={formatEGP(wallet.availableBalance)}
          icon={CheckCircle2}
          variant="gold"
          subtitle="Ready to withdraw"
          className="sm:col-span-2 lg:col-span-2"
        />
        <KpiCard
          title="Pending Earnings"
          value={formatEGP(wallet.pendingEarnings)}
          icon={Clock}
          variant="default"
          subtitle="Awaiting delivery"
        />
        <KpiCard
          title="Total Earnings"
          value={formatEGP(wallet.totalEarnings)}
          icon={DollarSign}
          variant="default"
          subtitle="All-time"
        />
      </div>

      {/* Info note */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <Info className="h-5 w-5 shrink-0 text-primary mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">Earnings become available after successful delivery</p>
          <p className="mt-0.5 text-muted-foreground">
            Your earnings stay pending until the related order is marked as delivered. After delivery,
            they will move to your available balance and can be withdrawn.
          </p>
        </div>
      </div>

      {/* Earnings breakdown */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Earnings Breakdown
            </CardTitle>
            <CardDescription>By order type</CardDescription>
          </CardHeader>
          <CardContent>
            {breakdownData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="No earnings yet"
                description="Your breakdown will appear here once orders are delivered."
                className="py-6"
              />
            ) : (
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={breakdownData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={70}
                      innerRadius={35}
                      paddingAngle={2}
                    >
                      {breakdownData.map((entry, idx) => (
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
                      formatter={(v: number) => formatEGP(v)}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full space-y-2 sm:w-auto">
                  {breakdownData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between gap-3 rounded-md border border-border/60 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                        <span className="text-sm text-muted-foreground">{d.name}</span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold tabular-nums">{formatEGP(d.value)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {((d.value / breakdownTotal) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 rounded-md border border-primary/20 bg-primary/5 px-3 py-2">
                    <span className="text-sm font-medium">Total</span>
                    <p className="text-sm font-bold text-primary tabular-nums">{formatEGP(totalEarningsSum)}</p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <DollarSign className="h-4 w-4 text-primary" />
                  Withdrawn & Pending
                </CardTitle>
                <CardDescription>Withdrawal history summary</CardDescription>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
                {formatEGP(wallet.withdrawnAmount)} withdrawn
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <p className="text-xs font-medium text-muted-foreground">Available</p>
                </div>
                <p className="mt-2 text-xl font-bold text-emerald-900">{formatEGP(wallet.availableBalance)}</p>
              </div>
              <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-700" />
                  <p className="text-xs font-medium text-muted-foreground">Pending</p>
                </div>
                <p className="mt-2 text-xl font-bold text-amber-900">{formatEGP(wallet.pendingEarnings)}</p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2">
                  <ArrowDownToLine className="h-4 w-4 text-primary" />
                  <p className="text-xs font-medium text-muted-foreground">Withdrawn</p>
                </div>
                <p className="mt-2 text-xl font-bold text-foreground">{formatEGP(wallet.withdrawnAmount)}</p>
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-4 w-full border-primary/30 text-primary hover:bg-primary/10"
              onClick={() => setView('wallet')}
            >
              <Wallet className="mr-2 h-4 w-4" />
              Go to Wallet
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent earnings transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" />
            Recent Earnings
          </CardTitle>
          <CardDescription>
            {earningsTxns.length > 0
              ? `${formatNumber(earningsTxns.length)} earning transactions`
              : 'Earning transactions from delivered orders'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {earningsTxns.length === 0 ? (
            <EmptyState
              icon={DollarSign}
              title="No earnings yet"
              description="Your earnings will appear here once your orders are delivered."
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>Order</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {earningsTxns.map((t) => (
                      <TableRow key={t.id} className="hover:bg-muted/40">
                        <TableCell>
                          {t.order ? (
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-mono text-xs">
                                {t.order.orderNumber}
                              </Badge>
                              {t.order.type === 'COMMISSION' && (
                                <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-[10px]">
                                  <ScrollText className="mr-1 h-3 w-3" />
                                  COMM
                                </Badge>
                              )}
                              {t.order.type === 'PRODUCT' && (
                                <Badge variant="outline" className="text-[10px]">
                                  <ShoppingCart className="mr-1 h-3 w-3" />
                                  PROD
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {t.order?.type === 'COMMISSION' ? (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <ScrollText className="h-3 w-3 text-primary" />
                              Commission
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <ShoppingCart className="h-3 w-3 text-primary" />
                              Product
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="text-sm font-semibold text-emerald-600 tabular-nums">
                            +{formatEGP(t.amount)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(t.status)}`}>
                            {TXN_STATUS_LABEL[t.status] || t.status}
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                          {formatDateTime(t.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
