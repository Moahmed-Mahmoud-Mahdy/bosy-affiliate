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
import { useT } from '@/hooks/use-t'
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
  const { t, locale } = useT()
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
        throw new Error(j?.error || t('earnings.unableToLoad'))
      }
      const json = await res.json()
      setWallet(json.wallet)
      setTransactions(json.wallet?.transactions || [])
    } catch (e: any) {
      setError(e.message || t('earnings.unableToLoad'))
      toast.error(e.message || t('earnings.unableToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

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
    { name: t('earnings.byProductOrders'), value: breakdown.PRODUCT, color: CHART_COLORS.primary },
    { name: t('earnings.byCommissionOrders'), value: breakdown.COMMISSION, color: CHART_COLORS.secondary },
  ].filter((d) => d.value > 0)
  const breakdownTotal = totalEarningsSum || 1

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('earnings.title')} description={t('earnings.subtitle')} icon={Wallet} />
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
        <PageHeader title={t('earnings.title')} description={t('earnings.subtitle')} icon={Wallet} />
        <EmptyState
          icon={Activity}
          title={t('earnings.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('earnings.title')}
        description={t('earnings.subtitle')}
        icon={Wallet}
      />

      {/* Wallet balance cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('wallet.balance')}
          value={formatEGP(wallet.availableBalance, locale)}
          icon={CheckCircle2}
          variant="gold"
          subtitle={t('earnings.readyToWithdraw')}
          className="sm:col-span-2 lg:col-span-2"
        />
        <KpiCard
          title={t('wallet.pendingEarnings')}
          value={formatEGP(wallet.pendingEarnings, locale)}
          icon={Clock}
          variant="default"
          subtitle={t('wallet.awaitingDelivery')}
        />
        <KpiCard
          title={t('wallet.totalEarnings')}
          value={formatEGP(wallet.totalEarnings, locale)}
          icon={DollarSign}
          variant="default"
          subtitle={t('earnings.allTime')}
        />
      </div>

      {/* Info note */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <Info className="h-5 w-5 shrink-0 text-primary mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">{t('earnings.availableAfterDelivery')}</p>
          <p className="mt-0.5 text-muted-foreground">
            {t('earnings.availableAfterDeliveryDesc')}
          </p>
        </div>
      </div>

      {/* Earnings breakdown */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {t('earnings.breakdown')}
            </CardTitle>
            <CardDescription>{t('earnings.byOrderType')}</CardDescription>
          </CardHeader>
          <CardContent>
            {breakdownData.length === 0 ? (
              <EmptyState
                icon={Activity}
                title={t('marketer.dashboard.noEarningsYet')}
                description={t('earnings.noEarningsBreakdownDesc')}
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
                      formatter={(v: number) => formatEGP(v, locale)}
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
                      <div className="text-end">
                        <p className="text-sm font-semibold tabular-nums" dir="ltr">{formatEGP(d.value, locale)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {((d.value / breakdownTotal) * 100).toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between gap-3 rounded-md border border-primary/20 bg-primary/5 px-3 py-2">
                    <span className="text-sm font-medium">{t('earnings.total')}</span>
                    <p className="text-sm font-bold text-primary tabular-nums" dir="ltr">{formatEGP(totalEarningsSum, locale)}</p>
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
                  {t('earnings.withdrawnAndPending')}
                </CardTitle>
                <CardDescription>{t('earnings.withdrawalHistorySummary')}</CardDescription>
              </div>
              <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10">
                {t('earnings.withdrawnAmount', { amount: formatEGP(wallet.withdrawnAmount, locale) })}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
              <div className="rounded-xl border border-emerald-300/40 bg-emerald-50 p-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <p className="text-xs font-medium text-muted-foreground">{t('earnings.available')}</p>
                </div>
                <p className="mt-2 text-xl font-bold text-emerald-900" dir="ltr">{formatEGP(wallet.availableBalance, locale)}</p>
              </div>
              <div className="rounded-xl border border-amber-300/40 bg-amber-50 p-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-700" />
                  <p className="text-xs font-medium text-muted-foreground">{t('earnings.pending')}</p>
                </div>
                <p className="mt-2 text-xl font-bold text-amber-900" dir="ltr">{formatEGP(wallet.pendingEarnings, locale)}</p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2">
                  <ArrowDownToLine className="h-4 w-4 text-primary" />
                  <p className="text-xs font-medium text-muted-foreground">{t('earnings.withdrawn')}</p>
                </div>
                <p className="mt-2 text-xl font-bold text-foreground" dir="ltr">{formatEGP(wallet.withdrawnAmount, locale)}</p>
              </div>
            </div>
            <Button
              variant="outline"
              className="mt-4 w-full border-primary/30 text-primary hover:bg-primary/10"
              onClick={() => setView('wallet')}
            >
              <Wallet className="me-2 h-4 w-4" />
              {t('orderDetails.goToWallet')}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent earnings transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-4 w-4 text-primary" />
            {t('earnings.recentTransactions')}
          </CardTitle>
          <CardDescription>
            {earningsTxns.length > 0
              ? t('earnings.earningTransactionsCount', { count: formatNumber(earningsTxns.length, locale) })
              : t('earnings.earningTransactionsDesc')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {earningsTxns.length === 0 ? (
            <EmptyState
              icon={DollarSign}
              title={t('marketer.dashboard.noEarningsYet')}
              description={t('earnings.noEarningsDesc')}
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>{t('earnings.col.order')}</TableHead>
                      <TableHead>{t('earnings.col.type')}</TableHead>
                      <TableHead className="text-end">{t('earnings.col.amount')}</TableHead>
                      <TableHead>{t('earnings.col.status')}</TableHead>
                      <TableHead className="text-end">{t('earnings.col.date')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {earningsTxns.map((txn) => (
                      <TableRow key={txn.id} className="hover:bg-muted/40">
                        <TableCell>
                          {txn.order ? (
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                                {txn.order.orderNumber}
                              </Badge>
                              {txn.order.type === 'COMMISSION' && (
                                <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-[10px]">
                                  <ScrollText className="me-1 h-3 w-3" />
                                  {t('orderType.COMMISSION.short')}
                                </Badge>
                              )}
                              {txn.order.type === 'PRODUCT' && (
                                <Badge variant="outline" className="text-[10px]">
                                  <ShoppingCart className="me-1 h-3 w-3" />
                                  {t('orderType.PRODUCT.short')}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {txn.order?.type === 'COMMISSION' ? (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <ScrollText className="h-3 w-3 text-primary" />
                              {t('orderType.COMMISSION')}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <ShoppingCart className="h-3 w-3 text-primary" />
                              {t('orderType.PRODUCT')}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <span className="text-sm font-semibold text-emerald-600 tabular-nums" dir="ltr">
                            +{formatEGP(txn.amount, locale)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(txn.status)}`}>
                            {t('status.transaction.' + txn.status)}
                          </span>
                        </TableCell>
                        <TableCell className="text-end text-sm text-muted-foreground whitespace-nowrap">
                          {formatDateTime(txn.createdAt, locale)}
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
