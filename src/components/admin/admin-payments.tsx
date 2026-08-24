'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { PaymentStatusBadge, OrderStatusBadge } from '@/components/shared/status-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
import { formatEGP, formatNumber, formatDate } from '@/lib/status-config'
import {
  Wallet,
  Banknote,
  Clock,
  CheckCircle2,
  RotateCcw,
  Search,
  Loader2,
  TrendingUp,
  Receipt,
} from 'lucide-react'

// ===== Types =====
interface Order {
  id: string
  orderNumber: string
  type: string
  customerName: string
  customerPhone: string
  sellingPrice: number
  customerTotal: number
  depositAmount: number
  remainingAmount: number
  paymentMethod: string
  paymentStatus: string
  orderStatus: string
  createdAt: string
}

const PAYMENT_VALUES = [
  'UNPAID',
  'DEPOSIT_PENDING',
  'DEPOSIT_PAID',
  'PARTIALLY_PAID',
  'PAID',
  'REFUNDED',
]

export function AdminPayments() {
  const { t, locale } = useT()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/orders?${params.toString()}`)
      if (!res.ok) throw new Error(t('admin.payments.loadFailed'))
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (e: any) {
      toast.error(e.message || t('admin.payments.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [search, t])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  // KPIs
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.orderStatus === 'DELIVERED')
        .reduce((sum, o) => sum + (o.customerTotal || 0), 0),
    [orders]
  )
  const pendingDeposits = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'DEPOSIT_PENDING').length,
    [orders]
  )
  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'PAID').length,
    [orders]
  )
  const refundedOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'REFUNDED').length,
    [orders]
  )

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filter !== 'all' && o.paymentStatus !== filter) return false
      return true
    })
  }, [orders, filter])

  const handlePaymentUpdate = async (orderId: string, newStatus: string) => {
    setUpdatingId(orderId)
    try {
      const res = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: newStatus }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.payments.updateFailed'))
      toast.success(t('admin.payments.paymentUpdatedTo', { status: t('status.payment.' + newStatus) }))
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: newStatus } : o))
      )
    } catch (e: any) {
      toast.error(e.message || t('admin.payments.updateFailed'))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.payments.title')}
        description={t('admin.payments.subtitle')}
        icon={Wallet}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title={t('admin.kpi.totalRevenue')}
          value={formatEGP(totalRevenue, locale)}
          subtitle={t('admin.payments.fromDelivered')}
          icon={TrendingUp}
          variant="gold"
        />
        <KpiCard
          title={t('admin.kpi.pendingDeposits')}
          value={formatNumber(pendingDeposits, locale)}
          icon={Clock}
          variant="dark"
        />
        <KpiCard
          title={t('admin.kpi.paidOrders')}
          value={formatNumber(paidOrders, locale)}
          icon={CheckCircle2}
        />
        <KpiCard
          title={t('admin.kpi.refunded')}
          value={formatNumber(refundedOrders, locale)}
          icon={RotateCcw}
          variant="red"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.orders.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t('admin.payments.filter.allStatuses')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.payments.filter.allStatuses')}</SelectItem>
                {PAYMENT_VALUES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t('status.payment.' + p)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={t('admin.payments.noPayments')}
              description={t('admin.payments.noPaymentsDesc')}
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[140px]">{t('admin.payments.col.orderNumber')}</TableHead>
                    <TableHead className="min-w-[180px]">{t('admin.payments.col.customer')}</TableHead>
                    <TableHead>{t('admin.payments.col.method')}</TableHead>
                    <TableHead className="text-end">{t('admin.payments.col.total')}</TableHead>
                    <TableHead className="text-end">{t('admin.payments.col.deposit')}</TableHead>
                    <TableHead className="text-end">{t('admin.payments.col.remaining')}</TableHead>
                    <TableHead>{t('admin.payments.col.orderStatus')}</TableHead>
                    <TableHead className="min-w-[180px]">{t('admin.payments.col.paymentStatus')}</TableHead>
                    <TableHead>{t('admin.payments.col.date')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id} className="hover:bg-muted/40">
                      <TableCell>
                        <span className="font-semibold text-sm" dir="ltr">{o.orderNumber}</span>
                        {o.type === 'COMMISSION' && (
                          <Badge variant="outline" className="ms-1 text-[10px] border-primary/40 text-primary bg-primary/10">COMM</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium truncate max-w-[160px]">{o.customerName}</span>
                          <span className="text-xs text-muted-foreground" dir="ltr">{o.customerPhone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {o.paymentMethod === 'DEPOSIT' ? (
                            <>
                              <Banknote className="h-3 w-3 me-0.5" /> {t('paymentMethod.DEPOSIT.short')}
                            </>
                          ) : (
                            <>
                              <Receipt className="h-3 w-3 me-0.5" /> {t('paymentMethod.COD.short')}
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end font-medium" dir="ltr">
                        {formatEGP(o.customerTotal, locale)}
                      </TableCell>
                      <TableCell className="text-end" dir="ltr">
                        {o.depositAmount > 0 ? (
                          formatEGP(o.depositAmount, locale)
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-end" dir="ltr">
                        {o.remainingAmount > 0 ? (
                          <span className="text-amber-700 font-medium">{formatEGP(o.remainingAmount, locale)}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={o.orderStatus} />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <PaymentStatusBadge status={o.paymentStatus} />
                          <Select
                            value={o.paymentStatus}
                            onValueChange={(v) => handlePaymentUpdate(o.id, v)}
                            disabled={updatingId === o.id}
                          >
                            <SelectTrigger className="h-7 w-[28px] px-0 justify-center border-0 bg-transparent hover:bg-muted focus:bg-muted">
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
                                  <path d="m6 9 6 6 6-6" />
                                </svg>
                              )}
                            </SelectTrigger>
                            <SelectContent>
                              {PAYMENT_VALUES.map((p) => (
                                <SelectItem key={p} value={p}>
                                  {t('status.payment.' + p)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(o.createdAt, locale)}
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
