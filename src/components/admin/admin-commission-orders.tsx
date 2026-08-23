'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shared/status-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { formatEGP, formatNumber, formatDate, formatDateTime } from '@/lib/status-config'
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  User,
  Phone,
  MapPin,
  AlertCircle,
  Loader2,
  Check,
  X,
  TrendingUp,
  Wallet,
  StickyNote,
} from 'lucide-react'

// ===== Types =====
interface MarketerRef {
  id: string
  name: string
  email: string
  phone: string | null
}

interface Order {
  id: string
  orderNumber: string
  type: string
  customerName: string
  customerPhone: string
  customerGovernorate: string
  customerCity: string
  customerAddress: string
  customerNotes: string | null
  customerReference: string | null
  sellingPrice: number
  marketerProfit: number
  requestedProduct: string | null
  description: string | null
  attachments: string | null
  actualCost: number | null
  shippingFee: number
  customerTotal: number
  depositAmount: number
  remainingAmount: number
  orderStatus: string
  paymentMethod: string
  paymentStatus: string
  rejectionReason: string | null
  approvedAt: string | null
  marketerId: string
  createdAt: string
  marketer: MarketerRef | null
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'PREPARING', label: 'Preparing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

export function AdminCommissionOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [detailsOrder, setDetailsOrder] = useState<Order | null>(null)
  const [updating, setUpdating] = useState(false)

  // Approve flow state
  const [actualCost, setActualCost] = useState('')
  const [sellingPriceOverride, setSellingPriceOverride] = useState('')
  const [rejectionReason, setRejectionReason] = useState('')
  const [approveMode, setApproveMode] = useState<'approve' | 'reject' | null>(null)

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('type', 'COMMISSION')
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/orders?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load orders')
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (e: any) {
      toast.error(e.message || 'Failed to load commission orders')
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const pendingCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'PENDING').length,
    [orders]
  )
  const approvedCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'APPROVED').length,
    [orders]
  )
  const rejectedCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'REJECTED').length,
    [orders]
  )

  const openDetails = async (order: Order) => {
    setDetailsId(order.id)
    setDetailsOrder(order)
    setActualCost(order.actualCost != null ? String(order.actualCost) : '')
    setSellingPriceOverride(String(order.sellingPrice))
    setRejectionReason('')
    setApproveMode(null)
    // Fetch fresh
    try {
      const res = await fetch(`/api/orders/${order.id}`)
      if (res.ok) {
        const data = await res.json()
        if (data.order) {
          setDetailsOrder(data.order)
          setActualCost(data.order.actualCost != null ? String(data.order.actualCost) : '')
          setSellingPriceOverride(String(data.order.sellingPrice))
        }
      }
    } catch {
      // ignore
    }
  }

  const closeDetails = () => {
    setDetailsId(null)
    setDetailsOrder(null)
    setApproveMode(null)
    setActualCost('')
    setSellingPriceOverride('')
    setRejectionReason('')
  }

  const costNum = Number(actualCost || 0)
  const spNum = Number(sellingPriceOverride || 0)
  const calculatedProfit = spNum - costNum
  const canApprove = costNum > 0 && spNum > 0 && calculatedProfit >= 0

  const handleApprove = async () => {
    if (!detailsOrder) return
    if (costNum <= 0) {
      toast.error('Please enter an actual cost greater than zero')
      return
    }
    if (spNum <= 0) {
      toast.error('Selling price must be greater than zero')
      return
    }
    setUpdating(true)
    try {
      const body: any = { action: 'approve', actualCost: costNum }
      // Only send sellingPrice if it changed
      if (spNum !== detailsOrder.sellingPrice) {
        body.sellingPrice = spNum
      }
      const res = await fetch(`/api/orders/${detailsOrder.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to approve order')
      toast.success(`Commission order approved. Marketer profit: ${formatEGP(data.order.marketerProfit)}`)
      setDetailsOrder(data.order)
      setApproveMode(null)
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to approve order')
    } finally {
      setUpdating(false)
    }
  }

  const handleReject = async () => {
    if (!detailsOrder) return
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }
    setUpdating(true)
    try {
      const res = await fetch(`/api/orders/${detailsOrder.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', rejectionReason: rejectionReason.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to reject order')
      toast.success('Commission order rejected')
      setDetailsOrder(data.order)
      setApproveMode(null)
      setRejectionReason('')
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to reject order')
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commission Orders"
        description="Review custom order requests, set actual costs and approve marketer earnings"
        icon={FileText}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Total Commission" value={formatNumber(orders.length)} icon={FileText} />
        <KpiCard
          title="Pending Review"
          value={formatNumber(pendingCount)}
          subtitle="Awaiting actual cost"
          icon={Clock}
          variant="gold"
        />
        <KpiCard
          title="Approved"
          value={formatNumber(approvedCount)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title="Rejected"
          value={formatNumber(rejectedCount)}
          icon={XCircle}
          variant="red"
        />
      </div>

      {/* Info banner */}
      <div className="rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold">
            <Wallet className="h-4 w-4" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-brand-brown">How commission orders work</p>
            <p className="text-sm text-muted-foreground">
              Marketers submit custom requests without an upfront cost. To approve, you must set the{' '}
              <span className="font-medium text-brand-brown">actual cost</span>. The marketer&apos;s
              profit will be calculated as <span className="font-medium text-brand-brown">Selling Price − Actual Cost</span>{' '}
              and added to their wallet as a pending earning.
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Input
                placeholder="Search by order #, customer name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
            >
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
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
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No commission orders"
              description="No commission order requests match your filters."
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[140px]">Order #</TableHead>
                    <TableHead className="min-w-[160px]">Customer</TableHead>
                    <TableHead className="min-w-[200px]">Requested</TableHead>
                    <TableHead className="min-w-[220px]">Description</TableHead>
                    <TableHead className="text-right">Selling</TableHead>
                    <TableHead className="text-right">Actual Cost</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => {
                    const isPending = o.orderStatus === 'PENDING'
                    return (
                      <TableRow
                        key={o.id}
                        className={`cursor-pointer transition-colors ${
                          isPending ? 'bg-amber-50/60 hover:bg-amber-100/60' : 'hover:bg-muted/40'
                        }`}
                        onClick={() => openDetails(o)}
                      >
                        <TableCell>
                          <span className="font-semibold text-sm">{o.orderNumber}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium truncate max-w-[160px]">{o.customerName}</span>
                            <span className="text-xs text-muted-foreground">{o.customerPhone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm truncate block max-w-[200px]">{o.requestedProduct || '—'}</span>
                        </TableCell>
                        <TableCell>
                          <span className="text-xs text-muted-foreground line-clamp-2 max-w-[220px] block">
                            {o.description || '—'}
                          </span>
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatEGP(o.sellingPrice)}</TableCell>
                        <TableCell className="text-right">
                          {o.actualCost != null ? (
                            <span className="font-medium">{formatEGP(o.actualCost)}</span>
                          ) : (
                            <Badge variant="outline" className="text-xs border-primary/40 text-primary bg-primary/10">
                              <Clock className="h-3 w-3 mr-0.5" /> Pending
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {o.actualCost != null ? (
                            <span className="font-semibold text-emerald-700">{formatEGP(o.marketerProfit)}</span>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={o.orderStatus} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(o.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              openDetails(o)
                            }}
                          >
                            <Eye className="h-4 w-4" /> View
                          </Button>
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

      {/* Details Dialog */}
      <Dialog open={!!detailsId} onOpenChange={(open) => !open && closeDetails()}>
        <DialogContent className="sm:max-w-[720px] max-h-[92vh] overflow-y-auto">
          {detailsOrder ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  <span>{detailsOrder.orderNumber}</span>
                  <Badge variant="outline" className="border-primary/40 text-primary bg-primary/10">
                    <FileText className="h-3 w-3 mr-0.5" /> Commission
                  </Badge>
                  <OrderStatusBadge status={detailsOrder.orderStatus} />
                </DialogTitle>
                <DialogDescription>
                  Placed {formatDateTime(detailsOrder.createdAt)}
                  {detailsOrder.approvedAt && ` · Approved ${formatDate(detailsOrder.approvedAt)}`}
                </DialogDescription>
              </DialogHeader>

              {detailsOrder.orderStatus === 'REJECTED' && detailsOrder.rejectionReason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Order Rejected</p>
                    <p className="text-sm text-red-700">{detailsOrder.rejectionReason}</p>
                  </div>
                </div>
              )}

              {detailsOrder.orderStatus === 'PENDING' && (
                <div className="rounded-lg border border-brand-gold/40 bg-brand-gold/10 p-3 flex items-start gap-2">
                  <Clock className="h-4 w-4 text-brand-gold mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-brand-brown">Pending approval</p>
                    <p className="text-sm text-brand-brown/80">
                      Set the actual cost to approve this commission order and calculate the marketer&apos;s profit.
                    </p>
                  </div>
                </div>
              )}

              {/* Marketer */}
              {detailsOrder.marketer && (
                <div className="rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Marketer</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span className="font-medium">{detailsOrder.marketer.name}</span>
                    <span className="text-muted-foreground">{detailsOrder.marketer.email}</span>
                    {detailsOrder.marketer.phone && (
                      <span className="text-muted-foreground">{detailsOrder.marketer.phone}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Customer Info */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4 text-brand-gold" /> Customer
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm pt-0">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Name</span>
                      <span className="font-medium text-right">{detailsOrder.customerName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" /> Phone
                      </span>
                      <span className="font-medium">{detailsOrder.customerPhone}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> Location
                      </span>
                      <span className="font-medium text-right">
                        {detailsOrder.customerCity}, {detailsOrder.customerGovernorate}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Address</span>
                      <p className="mt-0.5">{detailsOrder.customerAddress}</p>
                    </div>
                    {detailsOrder.customerNotes && (
                      <div>
                        <span className="text-muted-foreground">Notes</span>
                        <p className="mt-0.5">{detailsOrder.customerNotes}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Request Info */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <StickyNote className="h-4 w-4 text-brand-gold" /> Request
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm pt-0">
                    <div>
                      <span className="text-muted-foreground">Requested product/service</span>
                      <p className="mt-0.5 font-medium">{detailsOrder.requestedProduct || '—'}</p>
                    </div>
                    {detailsOrder.description && (
                      <div>
                        <span className="text-muted-foreground">Description</span>
                        <p className="mt-0.5 text-sm whitespace-pre-wrap">{detailsOrder.description}</p>
                      </div>
                    )}
                    {detailsOrder.customerReference && (
                      <div>
                        <span className="text-muted-foreground">Customer reference</span>
                        <p className="mt-0.5 font-mono text-xs">{detailsOrder.customerReference}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Financial */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-brand-gold" /> Financial Snapshot
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Selling price</span>
                      <span className="font-medium">{formatEGP(detailsOrder.sellingPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Actual cost</span>
                      <span className="font-medium">
                        {detailsOrder.actualCost != null ? formatEGP(detailsOrder.actualCost) : 'Not set'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping fee</span>
                      <span className="font-medium">{formatEGP(detailsOrder.shippingFee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Customer total</span>
                      <span className="font-medium">{formatEGP(detailsOrder.customerTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Deposit</span>
                      <span className="font-medium">{formatEGP(detailsOrder.depositAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">{formatEGP(detailsOrder.remainingAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 mt-1 col-span-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Marketer profit
                      </span>
                      <span className="font-bold text-emerald-700">
                        {detailsOrder.actualCost != null
                          ? formatEGP(detailsOrder.marketerProfit)
                          : 'Pending approval'}
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground flex items-center gap-1">
                    Payment method:
                    <Badge variant="outline">{detailsOrder.paymentMethod}</Badge>
                    <span className="mx-1">·</span>
                    Status:
                    <PaymentStatusBadge status={detailsOrder.paymentStatus} />
                  </div>
                </CardContent>
              </Card>

              {/* Admin actions - approve flow */}
              {detailsOrder.orderStatus === 'PENDING' && (
                <>
                  <Separator />
                  <div className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => setApproveMode(approveMode === 'approve' ? null : 'approve')}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <Check className="h-4 w-4" /> Approve (Set Cost)
                      </Button>
                      <Button
                        onClick={() => setApproveMode(approveMode === 'reject' ? null : 'reject')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <X className="h-4 w-4" /> Reject
                      </Button>
                    </div>

                    {approveMode === 'approve' && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div className="space-y-1.5">
                            <Label htmlFor="cost">Actual cost (EGP) *</Label>
                            <Input
                              id="cost"
                              type="number"
                              min="0"
                              step="0.01"
                              value={actualCost}
                              onChange={(e) => setActualCost(e.target.value)}
                              placeholder="0.00"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label htmlFor="sp">Selling price (EGP)</Label>
                            <Input
                              id="sp"
                              type="number"
                              min="0"
                              step="0.01"
                              value={sellingPriceOverride}
                              onChange={(e) => setSellingPriceOverride(e.target.value)}
                            />
                          </div>
                        </div>
                        <div className="rounded-md border border-emerald-300 bg-white p-3 flex items-center justify-between">
                          <div>
                            <p className="text-xs text-muted-foreground">Calculated marketer profit</p>
                            <p className="text-xs text-muted-foreground">
                              Selling − Actual Cost
                            </p>
                          </div>
                          <p className={`text-lg font-bold ${calculatedProfit >= 0 ? 'text-emerald-700' : 'text-brand-red'}`}>
                            {formatEGP(calculatedProfit)}
                          </p>
                        </div>
                        {calculatedProfit < 0 && costNum > 0 && (
                          <p className="text-xs text-brand-red flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Actual cost exceeds selling price — marketer profit will be negative.
                          </p>
                        )}
                        <div className="flex gap-2">
                          <Button
                            onClick={handleApprove}
                            disabled={updating || !canApprove}
                            className="bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                            Confirm Approval
                          </Button>
                          <Button variant="outline" onClick={() => setApproveMode(null)} disabled={updating}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}

                    {approveMode === 'reject' && (
                      <div className="rounded-lg border border-red-200 bg-red-50/50 p-4 space-y-2">
                        <Label htmlFor="reject" className="text-red-900">Rejection reason *</Label>
                        <Textarea
                          id="reject"
                          rows={3}
                          value={rejectionReason}
                          onChange={(e) => setRejectionReason(e.target.value)}
                          placeholder="Explain why this commission request is being rejected..."
                        />
                        <div className="flex gap-2">
                          <Button
                            onClick={handleReject}
                            disabled={updating}
                            className="bg-brand-red text-white hover:bg-brand-red/90"
                          >
                            {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                            Confirm Rejection
                          </Button>
                          <Button variant="outline" onClick={() => setApproveMode(null)} disabled={updating}>
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {detailsOrder.orderStatus !== 'PENDING' && (
                <div className="text-xs text-muted-foreground rounded-md bg-muted/40 p-3">
                  This commission order has been{' '}
                  <span className="font-medium">{detailsOrder.orderStatus}</span>. Use the main Orders
                  screen to manage fulfilment.
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3 p-6">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
