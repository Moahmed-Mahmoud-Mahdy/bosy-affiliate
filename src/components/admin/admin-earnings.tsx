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
      if (!wRes.ok) throw new Error('Failed to load wallet summary')
      if (!tRes.ok) throw new Error('Failed to load transactions')
      const wJson = await wRes.json()
      const tJson = await tRes.json()
      setWallet(wJson.wallet)
      setTransactions(tJson.transactions || [])
    } catch (e: any) {
      setError(e.message || 'Failed to load earnings data')
      toast.error(e.message || 'Failed to load earnings data')
    } finally {
      setLoading(false)
    }
  }, [])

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
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      const dayStr = d.toISOString().split('T')[0]
      const label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      const earnings = transactions
        .filter((t) => {
          const tDay = new Date(t.createdAt).toISOString().split('T')[0]
          return tDay === dayStr && t.type === 'EARNING'
        })
        .reduce((s, t) => s + t.amount, 0)
      days.push({ date: label, earnings })
    }
    return days
  }, [transactions])

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader title="Earnings & Payouts" description="Aggregate marketer earnings and wallet activity" icon={Wallet} />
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
        <PageHeader title="Earnings & Payouts" description="Aggregate marketer earnings and wallet activity" icon={Wallet} />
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
        title="Earnings & Payouts"
        description="Aggregate marketer earnings and wallet activity"
        icon={Wallet}
      />

      {/* Aggregate wallet KPI cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Earnings"
          value={formatEGP(wallet.totalEarnings)}
          icon={DollarSign}
          variant="gold"
          subtitle="All marketers"
        />
        <KpiCard
          title="Pending Earnings"
          value={formatEGP(wallet.pendingEarnings)}
          icon={Clock}
          variant="default"
          subtitle="Awaiting delivery"
        />
        <KpiCard
          title="Available Balance"
          value={formatEGP(wallet.availableBalance)}
          icon={CheckCircle2}
          variant="default"
          subtitle="Withdrawable"
        />
        <KpiCard
          title="Withdrawn Amount"
          value={formatEGP(wallet.withdrawnAmount)}
          icon={ArrowDownToLine}
          variant="default"
          subtitle="Total withdrawn"
        />
      </div>

      {/* Earnings chart + Top earners */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Earnings (Last 7 Days)
            </CardTitle>
            <CardDescription>Daily earning transactions across all marketers</CardDescription>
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
                  formatter={(v: number) => [formatEGP(v), 'Earnings']}
                />
                <Bar dataKey="earnings" name="Earnings" fill={CHART_PRIMARY} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-primary" />
              Top Earners
            </CardTitle>
            <CardDescription>By total earnings</CardDescription>
          </CardHeader>
          <CardContent>
            {topEarners.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No earnings yet"
                description="Top earning marketers will appear here."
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
                      <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-primary">{formatEGP(m.totalEarnings)}</p>
                      <p className="text-[10px] text-muted-foreground">{formatEGP(m.available)} avail.</p>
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
            All Wallet Transactions
          </CardTitle>
          <CardDescription>
            Showing {formatNumber(filteredTxns.length)} of {formatNumber(transactions.length)} transactions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by marketer, order # or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="sm:w-[160px]">
                <Filter className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="EARNING">Earning</SelectItem>
                <SelectItem value="WITHDRAWAL">Withdrawal</SelectItem>
                <SelectItem value="ADJUSTMENT">Adjustment</SelectItem>
                <SelectItem value="REVERSAL">Reversal</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="sm:w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="AVAILABLE">Available</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          {filteredTxns.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={transactions.length === 0 ? 'No transactions yet' : 'No matching transactions'}
              description={
                transactions.length === 0
                  ? 'Wallet transactions will appear here once marketers earn or withdraw.'
                  : 'Try adjusting your filters.'
              }
              className="py-8"
            />
          ) : (
            <div className="overflow-hidden rounded-lg border border-border/60">
              <div className="max-h-[600px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 z-10 bg-card">
                    <TableRow className="bg-muted/40">
                      <TableHead>Marketer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Description</TableHead>
                      <TableHead className="hidden lg:table-cell">Related Order</TableHead>
                      <TableHead className="text-right">Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTxns.map((t) => {
                      const isDebit = t.type === 'WITHDRAWAL' || t.type === 'REVERSAL'
                      return (
                        <TableRow key={t.id} className="hover:bg-muted/40">
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">
                                {t.wallet?.marketer?.name || 'Unknown'}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {t.wallet?.marketer?.email || ''}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${typeBadgeClass(t.type)}`}>
                              {TXN_TYPE_LABEL[t.type] || t.type}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={`text-sm font-semibold tabular-nums ${isDebit ? 'text-brand-red' : 'text-emerald-600'}`}>
                              {isDebit ? '−' : '+'}
                              {formatEGP(t.amount)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(t.status)}`}>
                              {TXN_STATUS_LABEL[t.status] || t.status}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell max-w-[260px]">
                            <span className="text-sm text-muted-foreground line-clamp-1">
                              {t.description || '—'}
                            </span>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            {t.order ? (
                              <div className="flex items-center gap-1.5">
                                <Badge variant="outline" className="font-mono text-xs">
                                  {t.order.orderNumber}
                                </Badge>
                                {t.order.type === 'COMMISSION' && (
                                  <Badge variant="outline" className="border-primary/30 text-primary bg-primary/10 text-[10px]">
                                    COMM
                                  </Badge>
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
