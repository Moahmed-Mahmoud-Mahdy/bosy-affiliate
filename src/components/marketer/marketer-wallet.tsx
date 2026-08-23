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

const TXN_TYPE_LABEL: Record<string, string> = {
  EARNING: 'Earning',
  WITHDRAWAL: 'Withdrawal',
  ADJUSTMENT: 'Adjustment',
  REVERSAL: 'Reversal',
}

const TXN_STATUS_LABEL: Record<string, string> = {
  PENDING: 'Pending',
  AVAILABLE: 'Available',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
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
        throw new Error(j?.error || 'Failed to load wallet')
      }
      const json = await res.json()
      setWallet(json.wallet)
      setTransactions(json.wallet?.transactions || [])
    } catch (e: any) {
      setError(e.message || 'Failed to load wallet')
      toast.error(e.message || 'Failed to load wallet')
    } finally {
      setLoading(false)
    }
  }, [])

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
        <PageHeader title="My Wallet" description="Your balance and transactions" icon={Wallet} />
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
        <PageHeader title="My Wallet" description="Your balance and transactions" icon={Wallet} />
        <EmptyState
          icon={Activity}
          title="Unable to load wallet"
          description={error || 'Please try again later.'}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Wallet"
        description="Your balance and transactions"
        icon={Wallet}
      />

      {/* Hero wallet card */}
      <div className="relative overflow-hidden rounded-2xl bg-gold-gradient p-6 shadow-lg">
        <div className="absolute right-4 top-4 opacity-20">
          <Wallet className="h-32 w-32 text-brand-brown" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-brand-brown/0 via-brand-brown/0 to-brand-brown/10" />
        <div className="relative">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-brand-brown" />
            <p className="text-sm font-medium text-brand-brown/80">Available Balance</p>
          </div>
          <p className="mt-2 text-4xl font-bold tracking-tight text-brand-brown sm:text-5xl">
            {formatEGP(wallet.availableBalance)}
          </p>
          <div className="mt-6 flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-medium text-brand-brown/70">Pending Earnings</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                {formatEGP(wallet.pendingEarnings)}
              </p>
            </div>
            <div className="border-l border-brand-brown/20 pl-6">
              <p className="text-xs font-medium text-brand-brown/70">Total Earnings</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                {formatEGP(wallet.totalEarnings)}
              </p>
            </div>
            <div className="border-l border-brand-brown/20 pl-6">
              <p className="text-xs font-medium text-brand-brown/70">Withdrawn</p>
              <p className="mt-0.5 text-lg font-bold text-brand-brown">
                {formatEGP(wallet.withdrawnAmount)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <KpiCard
          title="Total Earnings"
          value={formatEGP(wallet.totalEarnings)}
          icon={DollarSign}
          variant="default"
          subtitle="All-time earnings"
        />
        <KpiCard
          title="Pending Earnings"
          value={formatEGP(wallet.pendingEarnings)}
          icon={Clock}
          variant="gold"
          subtitle="Awaiting delivery"
        />
        <KpiCard
          title="Withdrawn"
          value={formatEGP(wallet.withdrawnAmount)}
          icon={ArrowDownToLine}
          variant="default"
          subtitle="Total withdrawn"
        />
      </div>

      {/* Info note about earnings lifecycle */}
      <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <Info className="h-5 w-5 shrink-0 text-primary mt-0.5" />
        <div className="text-sm">
          <p className="font-medium text-foreground">How earnings work</p>
          <p className="mt-0.5 text-muted-foreground">
            Earnings are recorded as <span className="font-medium text-amber-700">Pending</span> when
            an order is approved. They become <span className="font-medium text-emerald-700">Available</span> after
            the order is delivered, and then <span className="font-medium text-emerald-700">Completed</span> once
            you withdraw them.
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
                Transaction History
              </CardTitle>
              <CardDescription>
                {transactions.length > 0
                  ? `Showing ${formatNumber(filteredTxns.length)} of ${formatNumber(transactions.length)} transactions`
                  : 'All your wallet activity'}
              </CardDescription>
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="sm:w-[180px]">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="EARNING">Earnings</SelectItem>
                <SelectItem value="WITHDRAWAL">Withdrawals</SelectItem>
                <SelectItem value="ADJUSTMENT">Adjustments</SelectItem>
                <SelectItem value="REVERSAL">Reversals</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {filteredTxns.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={transactions.length === 0 ? 'No transactions yet' : 'No matching transactions'}
              description={
                transactions.length === 0
                  ? 'Your wallet activity will appear here once you earn or withdraw funds.'
                  : 'Try a different filter.'
              }
              className="py-12"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Related Order</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTxns.map((t) => {
                      const isDebit = t.type === 'WITHDRAWAL' || t.type === 'REVERSAL'
                      const TypeIcon = isDebit ? ArrowDownCircle : ArrowUpCircle
                      return (
                        <TableRow key={t.id} className="hover:bg-muted/40">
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
                              <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${typeBadgeClass(t.type)}`}>
                                {TXN_TYPE_LABEL[t.type] || t.type}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[260px]">
                            <span className="text-sm text-muted-foreground line-clamp-2">
                              {t.description || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <span
                              className={
                                'text-sm font-bold tabular-nums ' +
                                (isDebit ? 'text-brand-red' : 'text-emerald-600')
                              }
                            >
                              {isDebit ? '−' : '+'}
                              {formatEGP(t.amount)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(t.status)}`}>
                              {TXN_STATUS_LABEL[t.status] || t.status}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            {t.order ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs">{t.order.orderNumber}</span>
                                {t.order.type === 'COMMISSION' ? (
                                  <ScrollText className="h-3 w-3 text-primary" />
                                ) : (
                                  <ShoppingCart className="h-3 w-3 text-muted-foreground" />
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                            {formatDateTime(t.createdAt)}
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
