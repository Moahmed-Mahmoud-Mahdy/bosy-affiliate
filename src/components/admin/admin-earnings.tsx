'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  BarChart, Bar,
  XAxis, YAxis,
  CartesianGrid, Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { toast } from 'sonner'
import { formatEGP, formatNumber, formatDateTime } from '@/lib/status-config'
import { useT } from '@/hooks/use-t'
import {
  Wallet, DollarSign, Clock, CheckCircle2, ArrowDownToLine,
  TrendingUp, Users, Activity, Search, Filter, Trophy,
} from 'lucide-react'

// ===== Types =====
interface WalletSummary {
  totalEarnings: number
  pendingEarnings: number
  availableBalance: number
  withdrawnAmount: number
}

interface WalletTxn {
  id: string
  type: string // EARNING | WITHDRAWAL | ADJUSTMENT | REVERSAL
  amount: number
  status: string // PENDING | AVAILABLE | COMPLETED | CANCELLED
  description: string
  orderId: string | null
  createdAt: string
  wallet?: {
    marketer?: {
      name: string
      email: string
    }
  }
  order?: {
    orderNumber: string
    type: string
  } | null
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

function typeBadgeClass(type: string): string {
  switch (type) {
    case 'EARNING':
      return 'bg-emerald-100 text-emerald-900 border-emerald-300'
    case 'WITHDRAWAL':
      return 'bg-blue-100 text-blue-900 border-blue-300'
    case 'ADJUSTMENT':
      return 'bg-amber-100 text-amber-900 border-amber-300'
    case 'REVERSAL':
      return 'bg-red-100 text-red-900 border-red-300'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-300'
  }
}

const CHART_PRIMARY = '#b89b5e'

export function AdminEarnings() {
  const { t, locale } = useT()
  const [wallet, setWallet] = useState<WalletSummary | null>(null)
  const [transactions, setTransactions] = useState<WalletTxn[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [wRes, tRes] = await Promise.all([
        fetch('/api/wallet'),
        fetch('/api/wallet/transactions'),
      ])
      if (!wRes.ok) throw new Error(t('admin.earnings.loadFailed'))
      if (!tRes.ok) throw new Error(t('admin.earnings.loadFailed'))
      const wJson = await wRes.json()
      const tJson = await tRes.json()
      setWallet(wJson.wallet)
      setTransactions(tJson.transactions || [])
    } catch (e: any) {
      setError(e.message || t('admin.earnings.loadFailed'))
      toast.error(e.message || t('admin.earnings.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  // Filter transactions
  const filteredTxns = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const marketerName = t.wallet?.marketer?.name?.toLowerCase() || ''
        const marketerEmail = t.wallet?.marketer?.email?.toLowerCase() || ''
        const orderNumber = t.order?.orderNumber?.toLowerCase() || ''
        const desc = t.description?.toLowerCase() || ''
        if (!marketerName.includes(q) && !marketerEmail.includes(q) && !orderNumber.includes(q) && !desc.includes(q)) {
          return false
        }
      }
      return true
    })
  }, [transactions, typeFilter, statusFilter, search])

  // Top earners by sum of earnings per marketer
  const topEarners = useMemo(() => {
    const map = new Map<string, { name: string; email: string; totalEarnings: number; available: number }>()
    for (const t of transactions) {
      if (t.type === 'EARNING') {
        const key = t.wallet?.marketer?.email || 'unknown'
        const name = t.wallet?.marketer?.name || 'Unknown'
        const email = t.wallet?.marketer?.email || ''
        const existing = map.get(key) || { name, email, totalEarnings: 0, available: 0 }
        existing.totalEarnings += t.amount
        if (t.status === 'AVAILABLE' || t.status === 'COMPLETED') {
          existing.available += t.amount
        }
        map.set(key, existing)
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.totalEarnings - a.totalEarnings)
      .slice(0, 5)
  }, [transactions])

  // Earnings over time (group by date - last 7 days)
  const earningsByDay = useMemo(() => {
    const days: { date: string; earnings: number }[] = []
    const localeCode = locale === 'ar' ? 'ar-EG' : 'en-GB'
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      const dayStr = d.toISOString().split('T')[0]
      const label = d.toLocaleDateString(localeCode, { day: '2-digit', month: 'short' })
      const earnings = transactions
        .filter((t) => {
          const tDay = new Date(t.createdAt).toISOString().split('T')[0]
          return tDay === dayStr && t.type === 'EARNING'
        })
        .reduce((s, t) => s + t.amount, 0)
      days.push({ date: label, earnings })
    }
    return days
  }, [transactions, locale])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('admin.earnings.title')} description={t('admin.earnings.subtitle')} icon={Wallet} />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-[80px] rounded-xl" />
        <Skeleton className="h-[480px] rounded-xl" />
      </div>
    )
  }

  if (error || !wallet) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('admin.earnings.title')} description={t('admin.earnings.subtitle')} icon={Wallet} />
        <EmptyState
          icon={Activity}
          title={t('admin.earnings.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.earnings.title')}
        description={t('admin.earnings.subtitle')}
        icon={Wallet}
      />

      {/* Aggregate wallet KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('admin.kpi.totalEarnings')}
          value={formatEGP(wallet.totalEarnings, locale)}
          icon={DollarSign}
          variant="gold"
          subtitle={t('admin.earnings.allMarketers')}
        />
        <KpiCard
          title={t('admin.kpi.pendingEarnings')}
          value={formatEGP(wallet.pendingEarnings, locale)}
          icon={Clock}
          variant="default"
          subtitle={t('admin.earnings.awaitingDelivery')}
        />
        <KpiCard
          title={t('admin.kpi.availableBalance')}
          value={formatEGP(wallet.availableBalance, locale)}
          icon={CheckCircle2}
          variant="default"
          subtitle={t('admin.earnings.withdrawable')}
        />
        <KpiCard
          title={t('admin.kpi.withdrawnAmount')}
          value={formatEGP(wallet.withdrawnAmount, locale)}
          icon={ArrowDownToLine}
          variant="default"
          subtitle={t('admin.earnings.totalWithdrawn')}
        />
      </div>

      {/* Earnings chart + Top earners */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {t('admin.earnings.chartEarnings7d')}
            </CardTitle>
            <CardDescription>{t('admin.earnings.chartEarningsDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={earningsByDay} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e2d4" />
                <XAxis dataKey="date" stroke="#7a6f60" fontSize={12} />
                <YAxis stroke="#7a6f60" fontSize={12} />
                <Tooltip
                  cursor={{ fill: 'rgba(184, 155, 94, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #d9d1c0',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(v: number) => [formatEGP(v, locale), t('admin.earnings.chartEarnings7d')]}
                />
                <Bar dataKey="earnings" name={t('admin.earnings.chartEarnings7d')} fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              {t('admin.charts.topEarners')}
            </CardTitle>
            <CardDescription>{t('admin.earnings.topEarnersDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {topEarners.length === 0 ? (
              <EmptyState
                icon={Users}
                title={t('admin.earnings.noEarningsYet')}
                description={t('admin.earnings.noEarningsDesc')}
                className="py-6"
              />
            ) : (
              <div className="space-y-2">
                {topEarners.map((m, idx) => (
                  <div
                    key={m.email}
                    className="flex items-center gap-3 rounded-lg border border-border/60 p-2.5"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                      {idx + 1}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p dir="ltr" className="truncate text-xs text-muted-foreground">{m.email}</p>
                    </div>
                    <div className="text-end">
                      <p dir="ltr" className="text-sm font-semibold text-primary">{formatEGP(m.totalEarnings, locale)}</p>
                      <p dir="ltr" className="text-[10px] text-muted-foreground">{formatEGP(m.available, locale)} {t('admin.earnings.availableShort')}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filters + Transactions table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-primary" />
            {t('admin.earnings.allTransactions')}
          </CardTitle>
          <CardDescription>
            {t('admin.earnings.showing', { count: formatNumber(filteredTxns.length, locale), total: formatNumber(transactions.length, locale) })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder={t('admin.earnings.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="sm:w-[160px]">
                <Filter className="me-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder={t('common.type')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.earnings.filter.allTypes')}</SelectItem>
                <SelectItem value="EARNING">{t('wallet.types.earning')}</SelectItem>
                <SelectItem value="WITHDRAWAL">{t('wallet.types.withdrawal')}</SelectItem>
                <SelectItem value="ADJUSTMENT">{t('wallet.types.adjustment')}</SelectItem>
                <SelectItem value="REVERSAL">{t('wallet.types.reversal')}</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-[160px]">
                <SelectValue placeholder={t('common.status')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.earnings.filter.allStatuses')}</SelectItem>
                <SelectItem value="PENDING">{t('status.transaction.PENDING')}</SelectItem>
                <SelectItem value="AVAILABLE">{t('status.transaction.AVAILABLE')}</SelectItem>
                <SelectItem value="COMPLETED">{t('status.transaction.COMPLETED')}</SelectItem>
                <SelectItem value="CANCELLED">{t('status.transaction.CANCELLED')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {filteredTxns.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={transactions.length === 0 ? t('admin.earnings.empty') : t('admin.earnings.emptyMatch')}
              description={
                transactions.length === 0
                  ? t('admin.earnings.emptyDesc')
                  : t('admin.earnings.emptyMatchDesc')
              }
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>{t('admin.earnings.col.marketer')}</TableHead>
                      <TableHead>{t('admin.earnings.col.transactionType')}</TableHead>
                      <TableHead className="text-end">{t('admin.earnings.col.amount')}</TableHead>
                      <TableHead>{t('admin.earnings.col.status')}</TableHead>
                      <TableHead className="hidden md:table-cell">{t('admin.earnings.col.description')}</TableHead>
                      <TableHead className="hidden lg:table-cell">{t('admin.earnings.col.relatedOrder')}</TableHead>
                      <TableHead className="text-end">{t('admin.earnings.col.date')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTxns.map((txn) => {
                      const isDebit = txn.type === 'WITHDRAWAL' || txn.type === 'REVERSAL'
                      return (
                        <TableRow key={txn.id} className="hover:bg-muted/40">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">
                                {txn.wallet?.marketer?.name || t('admin.earnings.unknownMarketer')}
                              </span>
                              <span dir="ltr" className="text-xs text-muted-foreground">
                                {txn.wallet?.marketer?.email || ''}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${typeBadgeClass(txn.type)}`}>
                              {t(`wallet.types.${(txn.type || '').toLowerCase()}`) || txn.type}
                            </span>
                          </TableCell>
                          <TableCell className="text-end">
                            <span dir="ltr" className={`text-sm font-semibold tabular-nums ${isDebit ? 'text-brand-red' : 'text-emerald-600'}`}>
                              {isDebit ? '−' : '+'}
                              {formatEGP(txn.amount, locale)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(txn.status)}`}>
                              {t(`status.transaction.${txn.status}`) || txn.status}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell max-w-[260px]">
                            <span className="text-sm text-muted-foreground line-clamp-1">
                              {txn.description || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {txn.order ? (
                              <div className="flex items-center gap-1.5">
                                <Badge variant="outline" className="font-mono text-xs" dir="ltr">
                                  {txn.order.orderNumber}
                                </Badge>
                                {txn.order.type === 'COMMISSION' && (
                                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-[10px]">
                                    {t('orderType.COMMISSION.short')}
                                  </Badge>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-end text-sm text-muted-foreground whitespace-nowrap" dir="ltr">
                            {formatDateTime(txn.createdAt, locale)}
                          </TableCell>
                        </TableRow>
                      )
                    })}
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
