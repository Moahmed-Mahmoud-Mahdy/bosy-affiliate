'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useT } from '@/hooks/use-t'
import { formatEGP, formatNumber, formatDateTime } from '@/lib/status-config'
import {
  Wallet, DollarSign, Clock, ArrowDownToLine,
  Activity, Filter, ArrowUpCircle, ArrowDownCircle,
  ScrollText, ShoppingCart, Info,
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
  type: string // EARNING | WITHDRAWAL | ADJUSTMENT | REVERSAL
  amount: number
  status: string // PENDING | AVAILABLE | COMPLETED | CANCELLED
  description: string
  orderId: string | null
  createdAt: string
  order?: {
    orderNumber: string
    type: string
  } | null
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

export function MarketerWallet() {
  const { t, locale } = useT()
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [transactions, setTransactions] = useState<WalletTxn[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [typeFilter, setTypeFilter] = useState('all')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/wallet')
      if (!res.ok) {
        const j = await res.json().catch(() => null)
        throw new Error(j?.error || t('wallet.unableToLoad'))
      }
      const json = await res.json()
      setWallet(json.wallet)
      setTransactions(json.wallet?.transactions || [])
    } catch (e: any) {
      setError(e.message || t('wallet.unableToLoad'))
      toast.error(e.message || t('wallet.unableToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  const filteredTxns = useMemo(() => {
    if (typeFilter === 'all') return transactions
    return transactions.filter((t) => t.type === typeFilter)
  }, [transactions, typeFilter])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('wallet.title')} description={t('wallet.subtitle')} icon={Wallet} />
        <Skeleton className="h-[200px] rounded-2xl" />
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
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
        <PageHeader title={t('wallet.title')} description={t('wallet.subtitle')} icon={Wallet} />
        <EmptyState
          icon={Activity}
          title={t('wallet.unableToLoad')}
          description={error || t('common.tryAgainLater')}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('wallet.title')}
        description={t('wallet.subtitle')}
        icon={Wallet}
      />

      {/* Hero wallet card */}
      <div className="relative overflow-hidden rounded-2xl bg-gold-gradient p-6 shadow-lg">
        <div className="absolute end-4 top-4 opacity-20">
          <Wallet className="h-32 w-32 text-brand-brown" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-brand-brown/0 via-brand-brown/0 to-brand-brown/10" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand-brown" />
            <p className="text-sm font-medium text-brand-brown/80">{t('wallet.balance')}</p>
          </div>
          <p className="mt-2 text-4xl font-bold tracking-tight text-brand-brown sm:text-5xl">
            <span dir="ltr">{formatEGP(wallet.availableBalance, locale)}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-medium text-brand-brown/70">{t('wallet.pendingEarnings')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatEGP(wallet.pendingEarnings, locale)}</span>
              </p>
            </div>
            <div className="border-s border-brand-brown/20 ps-6">
              <p className="text-xs font-medium text-brand-brown/70">{t('wallet.totalEarnings')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatEGP(wallet.totalEarnings, locale)}</span>
              </p>
            </div>
            <div className="border-s border-brand-brown/20 ps-6">
              <p className="text-xs font-medium text-brand-brown/70">{t('wallet.withdrawn')}</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                <span dir="ltr">{formatEGP(wallet.withdrawnAmount, locale)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <KpiCard
          title={t('wallet.totalEarnings')}
          value={formatEGP(wallet.totalEarnings, locale)}
          icon={DollarSign}
          variant="default"
          subtitle={t('wallet.allTimeEarnings')}
        />
        <KpiCard
          title={t('wallet.pendingEarnings')}
          value={formatEGP(wallet.pendingEarnings, locale)}
          icon={Clock}
          variant="gold"
          subtitle={t('wallet.awaitingDelivery')}
        />
        <KpiCard
          title={t('wallet.withdrawn')}
          value={formatEGP(wallet.withdrawnAmount, locale)}
          icon={ArrowDownToLine}
          variant="default"
          subtitle={t('wallet.totalWithdrawn')}
        />
      </div>

      {/* Info note about earnings lifecycle */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <Info className="h-5 w-5 shrink-0 text-primary mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">{t('wallet.howEarningsWork')}</p>
          <p className="mt-0.5 text-muted-foreground">
            {t('wallet.howEarningsWorkDesc')}
          </p>
        </div>
      </div>

      {/* Transactions table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-primary" />
                {t('wallet.transactionHistory')}
              </CardTitle>
              <CardDescription>
                {transactions.length > 0
                  ? t('wallet.showingOf', { filtered: formatNumber(filteredTxns.length, locale), total: formatNumber(transactions.length, locale) })
                  : t('wallet.allWalletActivity')}
              </CardDescription>
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="sm:w-[180px]">
                <Filter className="me-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder={t('wallet.filterByType')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('wallet.allTypes')}</SelectItem>
                <SelectItem value="EARNING">{t('wallet.earningsPlural')}</SelectItem>
                <SelectItem value="WITHDRAWAL">{t('wallet.withdrawalsPlural')}</SelectItem>
                <SelectItem value="ADJUSTMENT">{t('wallet.adjustmentsPlural')}</SelectItem>
                <SelectItem value="REVERSAL">{t('wallet.reversalsPlural')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredTxns.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={transactions.length === 0 ? t('wallet.empty') : t('wallet.noMatchingTransactions')}
              description={
                transactions.length === 0
                  ? t('wallet.walletActivityDesc')
                  : t('wallet.tryDifferentFilter')
              }
              className="py-12"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>{t('wallet.col.type')}</TableHead>
                      <TableHead>{t('wallet.col.description')}</TableHead>
                      <TableHead className="text-end">{t('wallet.col.amount')}</TableHead>
                      <TableHead>{t('common.status')}</TableHead>
                      <TableHead className="hidden md:table-cell">{t('orderDetails.relatedOrder')}</TableHead>
                      <TableHead className="text-end">{t('wallet.col.date')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTxns.map((txn) => {
                      const isDebit = txn.type === 'WITHDRAWAL' || txn.type === 'REVERSAL'
                      const TypeIcon = isDebit ? ArrowDownCircle : ArrowUpCircle
                      return (
                        <TableRow key={txn.id} className="hover:bg-muted/40">
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div
                                className={
                                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full ' +
                                  (isDebit ? 'bg-red-100 text-brand-red' : 'bg-emerald-100 text-emerald-700')
                                }
                              >
                                <TypeIcon className="h-4 w-4" />
                              </div>
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${typeBadgeClass(txn.type)}`}>
                                {t('wallet.types.' + txn.type.toLowerCase())}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[260px]">
                            <span className="text-sm text-muted-foreground line-clamp-2">
                              {txn.description || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="text-end">
                            <span
                              className={
                                'text-sm font-bold tabular-nums ' +
                                (isDebit ? 'text-brand-red' : 'text-emerald-600')
                              }
                              dir="ltr"
                            >
                              {isDebit ? '−' : '+'}
                              {formatEGP(txn.amount, locale)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(txn.status)}`}>
                              {t('status.transaction.' + txn.status)}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {txn.order ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs" dir="ltr">{txn.order.orderNumber}</span>
                                {txn.order.type === 'COMMISSION' ? (
                                  <ScrollText className="h-3 w-3 text-primary" />
                                ) : (
                                  <ShoppingCart className="h-3 w-3 text-muted-foreground" />
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-end text-sm text-muted-foreground whitespace-nowrap">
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
