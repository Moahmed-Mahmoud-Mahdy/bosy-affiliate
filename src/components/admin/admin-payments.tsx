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

const PAYMENT_OPTIONS = [
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'DEPOSIT_PENDING', label: 'Deposit Pending' },
  { value: 'DEPOSIT_PAID', label: 'Deposit Paid' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REFUNDED', label: 'Refunded' },
]

const FILTER_OPTIONS = [
  { value: 'all', label: 'All payment statuses' },
  ...PAYMENT_OPTIONS,
]

export function AdminPayments() {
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
      if (!res.ok) throw new Error('Failed to load orders')
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (e: any) {
      toast.error(e.message || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [search])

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
      if (!res.ok) throw new Error(data.error || 'Failed to update payment status')
      toast.success(`Payment status updated to ${newStatus}`)
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: newStatus } : o))
      )
    } catch (e: any) {
      toast.error(e.message || 'Failed to update payment status')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Track payments, deposits, and refunds across all orders"
        icon={Wallet}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard
          title="Total Revenue"
          value={formatEGP(totalRevenue)}
          subtitle="From delivered orders"
          icon={TrendingUp}
          variant="gold"
        />
        <KpiCard
          title="Pending Deposits"
          value={formatNumber(pendingDeposits)}
          icon={Clock}
          variant="dark"
        />
        <KpiCard
          title="Paid Orders"
          value={formatNumber(paidOrders)}
          icon={CheckCircle2}
        />
        <KpiCard
          title="Refunded"
          value={formatNumber(refundedOrders)}
          icon={RotateCcw}
          variant="red"
        />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by order #, customer name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="All payment statuses" />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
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
              title="No payments found"
              description="No orders match your filters. Try adjusting the search or status filter."
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[140px]">Order #</TableHead>
                    <TableHead className="min-w-[180px]">Customer</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Deposit</TableHead>
                    <TableHead className="text-right">Remaining</TableHead>
                    <TableHead>Order Status</TableHead>
                    <TableHead className="min-w-[180px]">Payment Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id} className="hover:bg-muted/40">
                      <TableCell>
                        <span className="font-semibold text-sm">{o.orderNumber}</span>
                        {o.type === 'COMMISSION' && (
                          <Badge variant="outline" className="ml-1 text-[10px] border-primary/40 text-primary bg-primary/10">COMM</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium truncate max-w-[160px]">{o.customerName}</span>
                          <span className="text-xs text-muted-foreground">{o.customerPhone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {o.paymentMethod === 'DEPOSIT' ? (
                            <>
                              <Banknote className="h-3 w-3 mr-0.5" /> Deposit
                            </>
                          ) : (
                            <>
                              <Receipt className="h-3 w-3 mr-0.5" /> COD
                            </>
                          )}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatEGP(o.customerTotal)}
                      </TableCell>
                      <TableCell className="text-right">
                        {o.depositAmount > 0 ? (
                          formatEGP(o.depositAmount)
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {o.remainingAmount > 0 ? (
                          <span className="text-amber-700 font-medium">{formatEGP(o.remainingAmount)}</span>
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
                              {PAYMENT_OPTIONS.map((p) => (
                                <SelectItem key={p.value} value={p.value}>
                                  {p.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(o.createdAt)}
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
