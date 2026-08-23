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
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Package,
  FileText,
  User,
  Phone,
  MapPin,
  Truck,
  Wallet,
  Check,
  X,
  Loader2,
  AlertCircle,
  TrendingUp,
} from 'lucide-react'

// ===== Types =====
interface ProductRef {
  id: string
  name: string
  images: string
  basePrice: number
  discount: number
  finalPrice: number
}

interface MarketerRef {
  id: string
  name: string
  email: string
  phone: string | null
}

interface ShippingRef {
  id?: string
  shippingCompany: string | null
  trackingNumber: string | null
  shippingStatus: string
  shippedAt: string | null
  deliveredAt: string | null
  notes: string | null
}

interface Order {
  id: string
  orderNumber: string
  type: string
  customerName: string
  customerPhone: string
  customerSecondaryPhone: string | null
  customerGovernorate: string
  customerCity: string
  customerAddress: string
  customerNotes: string | null
  customerReference: string | null
  productId: string | null
  basePrice: number | null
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
  cancellationReason: string | null
  approvedAt: string | null
  marketerId: string
  createdAt: string
  product: ProductRef | null
  marketer: MarketerRef | null
  shipping: ShippingRef | null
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

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PREPARING', label: 'Preparing' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'FAILED_DELIVERY', label: 'Failed Delivery' },
  { value: 'RETURNED', label: 'Returned' },
]

const PAYMENT_OPTIONS = [
  { value: 'UNPAID', label: 'Unpaid' },
  { value: 'DEPOSIT_PENDING', label: 'Deposit Pending' },
  { value: 'DEPOSIT_PAID', label: 'Deposit Paid' },
  { value: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { value: 'PAID', label: 'Paid' },
  { value: 'REFUNDED', label: 'Refunded' },
]

const isTerminal = (s: string) =>
  ['DELIVERED', 'CANCELLED', 'REJECTED', 'RETURNED', 'FAILED_DELIVERY'].includes(s)

export function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [typeFilter, setTypeFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [detailsId, setDetailsId] = useState<string | null>(null)
  const [detailsOrder, setDetailsOrder] = useState<Order | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [updating, setUpdating] = useState(false)

  // Dialog action state
  const [actionMode, setActionMode] = useState<
    | null
    | 'reject'
    | 'cancel'
    | 'ship'
    | 'fail'
    | 'return'
  >(null)
  const [shippingCompany, setShippingCompany] = useState('')
  const [trackingNumber, setTrackingNumber] = useState('')
  const [reason, setReason] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<string>('')

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter !== 'all') params.set('status', statusFilter)
      if (typeFilter !== 'all') params.set('type', typeFilter)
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
  }, [statusFilter, typeFilter, search])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  // KPIs
  const pendingCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'PENDING').length,
    [orders]
  )
  const completedCount = useMemo(
    () => orders.filter((o) => o.orderStatus === 'DELIVERED').length,
    [orders]
  )
  const cancelledCount = useMemo(
    () =>
      orders.filter((o) =>
        ['CANCELLED', 'REJECTED', 'RETURNED', 'FAILED_DELIVERY'].includes(o.orderStatus)
      ).length,
    [orders]
  )

  const openDetails = async (order: Order) => {
    setDetailsId(order.id)
    setDetailsOrder(order)
    setPaymentStatus(order.paymentStatus)
    setActionMode(null)
    setShippingCompany(order.shipping?.shippingCompany || '')
    setTrackingNumber(order.shipping?.trackingNumber || '')
    setReason('')
    // Refetch to ensure fresh data + relations
    setDetailsLoading(true)
    try {
      const res = await fetch(`/api/orders/${order.id}`)
      if (res.ok) {
        const data = await res.json()
        if (data.order) {
          setDetailsOrder(data.order)
          setPaymentStatus(data.order.paymentStatus)
          setShippingCompany(data.order.shipping?.shippingCompany || '')
          setTrackingNumber(data.order.shipping?.trackingNumber || '')
        }
      }
    } catch {
      // keep existing
    } finally {
      setDetailsLoading(false)
    }
  }

  const closeDetails = () => {
    setDetailsId(null)
    setDetailsOrder(null)
    setActionMode(null)
    setReason('')
    setShippingCompany('')
    setTrackingNumber('')
  }

  const patchStatus = async (id: string, body: any) => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update order')
      toast.success('Order updated')
      // Refresh details + list
      setDetailsOrder(data.order)
      setPaymentStatus(data.order.paymentStatus || paymentStatus)
      setActionMode(null)
      setReason('')
      setShippingCompany(data.order.shipping?.shippingCompany || '')
      setTrackingNumber(data.order.shipping?.trackingNumber || '')
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to update order')
    } finally {
      setUpdating(false)
    }
  }

  const approveOrder = async (id: string) => {
    setUpdating(true)
    try {
      const res = await fetch(`/api/orders/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to approve order')
      toast.success('Order approved')
      setDetailsOrder(data.order)
      setActionMode(null)
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to approve order')
    } finally {
      setUpdating(false)
    }
  }

  const rejectOrder = async (id: string) => {
    if (!reason.trim()) {
      toast.error('Please provide a rejection reason')
      return
    }
    setUpdating(true)
    try {
      const res = await fetch(`/api/orders/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', rejectionReason: reason.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to reject order')
      toast.success('Order rejected')
      setDetailsOrder(data.order)
      setActionMode(null)
      setReason('')
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to reject order')
    } finally {
      setUpdating(false)
    }
  }

  const handleUpdatePayment = async (id: string) => {
    if (!detailsOrder) return
    if (paymentStatus === detailsOrder.paymentStatus) return
    setUpdating(true)
    try {
      const res = await fetch(`/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update payment status')
      toast.success('Payment status updated')
      setDetailsOrder(data.order)
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || 'Failed to update payment status')
      setPaymentStatus(detailsOrder.paymentStatus)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Orders"
        description="Manage product and commission orders, approve requests, and track fulfilment"
        icon={ClipboardList}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Total Orders" value={formatNumber(orders.length)} icon={ClipboardList} />
        <KpiCard
          title="Pending Review"
          value={formatNumber(pendingCount)}
          subtitle="Needs attention"
          icon={Clock}
          variant="gold"
        />
        <KpiCard
          title="Completed"
          value={formatNumber(completedCount)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title="Cancelled / Failed"
          value={formatNumber(cancelledCount)}
          icon={XCircle}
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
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
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="PRODUCT">Product</SelectItem>
                <SelectItem value="COMMISSION">Commission</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No orders found"
              description="No orders match your filters. Try adjusting the search or status filters."
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[160px]">Order #</TableHead>
                    <TableHead className="min-w-[180px]">Customer</TableHead>
                    <TableHead className="min-w-[200px]">Product / Request</TableHead>
                    <TableHead className="text-right">Selling</TableHead>
                    <TableHead className="text-right">Profit</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((o) => {
                    const images = parseImages(o.product?.images)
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
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">{o.orderNumber}</span>
                            <Badge
                              variant="outline"
                              className={
                                o.type === 'COMMISSION'
                                  ? 'border-primary/40 text-primary bg-primary/10'
                                  : 'border-brand-brown/30 text-brand-brown'
                              }
                            >
                              {o.type === 'COMMISSION' ? (
                                <>
                                  <FileText className="h-3 w-3 mr-0.5" /> Commission
                                </>
                              ) : (
                                <>
                                  <Package className="h-3 w-3 mr-0.5" /> Product
                                </>
                              )}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium truncate max-w-[180px]">{o.customerName}</span>
                            <span className="text-xs text-muted-foreground">{o.customerPhone}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {o.type === 'COMMISSION' ? (
                            <span className="text-sm truncate block max-w-[220px]">
                              {o.requestedProduct || '—'}
                            </span>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="h-8 w-8 shrink-0 rounded-md overflow-hidden bg-muted border border-border flex items-center justify-center">
                                {images[0] ? (
                                  <img src={images[0]} alt={o.product?.name || ''} className="h-full w-full object-cover" />
                                ) : (
                                  <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                )}
                              </div>
                              <span className="text-sm truncate max-w-[180px]">
                                {o.product?.name || '—'}
                              </span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">{formatEGP(o.sellingPrice)}</TableCell>
                        <TableCell className="text-right">
                          {o.type === 'COMMISSION' && o.actualCost == null ? (
                            <span className="text-xs text-muted-foreground">Pending cost</span>
                          ) : (
                            <span className="font-semibold text-emerald-700">{formatEGP(o.marketerProfit)}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={o.orderStatus} />
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={o.paymentStatus} />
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
          {detailsLoading && !detailsOrder ? (
            <div className="space-y-3 p-6">
              <Skeleton className="h-8 w-1/2" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </div>
          ) : detailsOrder ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 flex-wrap">
                  <span>{detailsOrder.orderNumber}</span>
                  <Badge
                    variant="outline"
                    className={
                      detailsOrder.type === 'COMMISSION'
                        ? 'border-primary/40 text-primary bg-primary/10'
                        : 'border-brand-brown/30 text-brand-brown'
                    }
                  >
                    {detailsOrder.type === 'COMMISSION' ? 'Commission' : 'Product'}
                  </Badge>
                  <OrderStatusBadge status={detailsOrder.orderStatus} />
                </DialogTitle>
                <DialogDescription>
                  Placed {formatDateTime(detailsOrder.createdAt)}
                  {detailsOrder.approvedAt && ` · Approved ${formatDate(detailsOrder.approvedAt)}`}
                </DialogDescription>
              </DialogHeader>

              {/* Rejection / Cancellation Banner */}
              {detailsOrder.orderStatus === 'REJECTED' && detailsOrder.rejectionReason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-900">Order Rejected</p>
                    <p className="text-sm text-red-700">{detailsOrder.rejectionReason}</p>
                  </div>
                </div>
              )}
              {detailsOrder.orderStatus === 'CANCELLED' && detailsOrder.cancellationReason && (
                <div className="rounded-lg border border-gray-300 bg-gray-50 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">Order Cancelled</p>
                    <p className="text-sm text-gray-700">{detailsOrder.cancellationReason}</p>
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
                    {detailsOrder.customerSecondaryPhone && (
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">Secondary</span>
                        <span className="font-medium">{detailsOrder.customerSecondaryPhone}</span>
                      </div>
                    )}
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
                    {detailsOrder.customerReference && (
                      <div>
                        <span className="text-muted-foreground">Reference</span>
                        <p className="mt-0.5 font-mono text-xs">{detailsOrder.customerReference}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Product / Request */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      {detailsOrder.type === 'COMMISSION' ? (
                        <><FileText className="h-4 w-4 text-brand-gold" /> Request</>
                      ) : (
                        <><Package className="h-4 w-4 text-brand-gold" /> Product</>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm pt-0">
                    {detailsOrder.type === 'PRODUCT' && detailsOrder.product ? (
                      <>
                        <div className="flex items-center gap-3">
                          {(() => {
                            const imgs = parseImages(detailsOrder.product.images)
                            return (
                              <div className="h-14 w-14 shrink-0 rounded-md overflow-hidden bg-muted border border-border flex items-center justify-center">
                                {imgs[0] ? (
                                  <img src={imgs[0]} alt={detailsOrder.product!.name} className="h-full w-full object-cover" />
                                ) : (
                                  <Package className="h-5 w-5 text-muted-foreground" />
                                )}
                              </div>
                            )
                          })()}
                          <div>
                            <p className="font-medium">{detailsOrder.product.name}</p>
                            <p className="text-xs text-muted-foreground">Base: {formatEGP(detailsOrder.product.finalPrice)}</p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-muted-foreground">Requested</span>
                          <p className="mt-0.5 font-medium">{detailsOrder.requestedProduct || '—'}</p>
                        </div>
                        {detailsOrder.description && (
                          <div>
                            <span className="text-muted-foreground">Description</span>
                            <p className="mt-0.5 text-sm">{detailsOrder.description}</p>
                          </div>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Financial Breakdown */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-brand-gold" /> Financial Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Base price</span>
                      <span className="font-medium">
                        {detailsOrder.basePrice != null ? formatEGP(detailsOrder.basePrice) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Selling price</span>
                      <span className="font-medium">{formatEGP(detailsOrder.sellingPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Actual cost</span>
                      <span className="font-medium">
                        {detailsOrder.actualCost != null ? formatEGP(detailsOrder.actualCost) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping fee</span>
                      <span className="font-medium">{formatEGP(detailsOrder.shippingFee)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Customer total</span>
                      <span className="font-semibold">{formatEGP(detailsOrder.customerTotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Deposit</span>
                      <span className="font-medium">{formatEGP(detailsOrder.depositAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Remaining</span>
                      <span className="font-medium">{formatEGP(detailsOrder.remainingAmount)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 mt-1">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Marketer profit
                      </span>
                      <span className="font-bold text-emerald-700">{formatEGP(detailsOrder.marketerProfit)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Shipping info */}
              {detailsOrder.shipping && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Truck className="h-4 w-4 text-brand-gold" /> Shipping
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Company</span>
                      <span className="font-medium">{detailsOrder.shipping.shippingCompany || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tracking #</span>
                      <span className="font-mono text-xs">{detailsOrder.shipping.trackingNumber || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Shipping status</span>
                      <Badge variant="outline">{detailsOrder.shipping.shippingStatus}</Badge>
                    </div>
                    {detailsOrder.shipping.shippedAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Shipped</span>
                        <span>{formatDate(detailsOrder.shipping.shippedAt)}</span>
                      </div>
                    )}
                    {detailsOrder.shipping.deliveredAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Delivered</span>
                        <span>{formatDate(detailsOrder.shipping.deliveredAt)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Separator />

              {/* Admin Actions */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold mb-2">Admin Actions</p>

                  {/* Approve / Reject (PENDING) */}
                  {detailsOrder.orderStatus === 'PENDING' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => approveOrder(detailsOrder.id)}
                        disabled={updating}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        Approve
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'reject' ? null : 'reject')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <X className="h-4 w-4" /> Reject
                      </Button>
                    </div>
                  )}

                  {/* Preparing / Ship */}
                  {(detailsOrder.orderStatus === 'APPROVED' || detailsOrder.orderStatus === 'PREPARING') && (
                    <div className="flex flex-wrap gap-2">
                      {detailsOrder.orderStatus === 'APPROVED' && (
                        <Button
                          onClick={() => patchStatus(detailsOrder.id, { orderStatus: 'PREPARING' })}
                          disabled={updating}
                          variant="outline"
                        >
                          {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Package className="h-4 w-4" />}
                          Mark Preparing
                        </Button>
                      )}
                      <Button
                        onClick={() => setActionMode(actionMode === 'ship' ? null : 'ship')}
                        className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                      >
                        <Truck className="h-4 w-4" /> Ship
                      </Button>
                    </div>
                  )}

                  {/* Shipped actions */}
                  {detailsOrder.orderStatus === 'SHIPPED' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => patchStatus(detailsOrder.id, {
                          shippingStatus: 'OUT_FOR_DELIVERY',
                          orderStatus: 'OUT_FOR_DELIVERY',
                        })}
                        disabled={updating}
                        variant="outline"
                      >
                        {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                        Out for Delivery
                      </Button>
                      <Button
                        onClick={() => patchStatus(detailsOrder.id, {
                          shippingStatus: 'DELIVERED',
                          orderStatus: 'DELIVERED',
                        })}
                        disabled={updating}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Mark Delivered
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'fail' ? null : 'fail')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <XCircle className="h-4 w-4" /> Failed Delivery
                      </Button>
                    </div>
                  )}

                  {/* Out for delivery actions */}
                  {detailsOrder.orderStatus === 'OUT_FOR_DELIVERY' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => patchStatus(detailsOrder.id, {
                          shippingStatus: 'DELIVERED',
                          orderStatus: 'DELIVERED',
                        })}
                        disabled={updating}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> Mark Delivered
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'fail' ? null : 'fail')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <XCircle className="h-4 w-4" /> Failed Delivery
                      </Button>
                    </div>
                  )}

                  {/* Delivered - mark returned */}
                  {detailsOrder.orderStatus === 'DELIVERED' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => setActionMode(actionMode === 'return' ? null : 'return')}
                        variant="outline"
                        className="border-orange-400 text-orange-700 hover:bg-orange-50"
                      >
                        <AlertCircle className="h-4 w-4" /> Mark Returned
                      </Button>
                    </div>
                  )}

                  {/* Cancel - any non-terminal */}
                  {!isTerminal(detailsOrder.orderStatus) && (
                    <div className="pt-2">
                      <Button
                        onClick={() => setActionMode(actionMode === 'cancel' ? null : 'cancel')}
                        variant="ghost"
                        size="sm"
                        className="text-brand-red hover:bg-brand-red/5"
                      >
                        <XCircle className="h-4 w-4" /> Cancel Order
                      </Button>
                    </div>
                  )}

                  {/* Action forms */}
                  {actionMode === 'reject' && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-2">
                      <Label htmlFor="reject-reason" className="text-red-900">Rejection reason *</Label>
                      <Textarea
                        id="reject-reason"
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Explain why this order is being rejected..."
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => rejectOrder(detailsOrder.id)}
                          disabled={updating}
                          className="bg-brand-red text-white hover:bg-brand-red/90"
                        >
                          {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                          Confirm Rejection
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {actionMode === 'ship' && (
                    <div className="mt-3 rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-3 space-y-2">
                      <Label htmlFor="ship-company">Shipping company</Label>
                      <Input
                        id="ship-company"
                        value={shippingCompany}
                        onChange={(e) => setShippingCompany(e.target.value)}
                        placeholder="e.g. Aramex, DHL, Bosta..."
                      />
                      <Label htmlFor="ship-tracking">Tracking number</Label>
                      <Input
                        id="ship-tracking"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="Tracking number..."
                      />
                      <div className="flex gap-2 pt-1">
                        <Button
                          onClick={() => patchStatus(detailsOrder.id, {
                            orderStatus: 'SHIPPED',
                            shippingStatus: 'SHIPPED',
                            shippingCompany: shippingCompany.trim() || undefined,
                            trackingNumber: trackingNumber.trim() || undefined,
                          })}
                          disabled={updating}
                          className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                        >
                          {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Truck className="h-4 w-4" />}
                          Confirm Shipment
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {(actionMode === 'fail' || actionMode === 'return' || actionMode === 'cancel') && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-2">
                      <Label htmlFor="action-reason" className="text-red-900">
                        {actionMode === 'cancel' ? 'Cancellation reason *' : actionMode === 'fail' ? 'Failure reason *' : 'Return reason *'}
                      </Label>
                      <Textarea
                        id="action-reason"
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={
                          actionMode === 'cancel'
                            ? 'Why is this order being cancelled?'
                            : actionMode === 'fail'
                            ? 'Why did delivery fail?'
                            : 'Why is this order being returned?'
                        }
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            if (!reason.trim()) {
                              toast.error('A reason is required')
                              return
                            }
                            if (actionMode === 'fail') {
                              patchStatus(detailsOrder.id, {
                                shippingStatus: 'FAILED',
                                orderStatus: 'FAILED_DELIVERY',
                                reason: reason.trim(),
                              })
                            } else if (actionMode === 'return') {
                              patchStatus(detailsOrder.id, {
                                shippingStatus: 'RETURNED',
                                orderStatus: 'RETURNED',
                                reason: reason.trim(),
                              })
                            } else if (actionMode === 'cancel') {
                              patchStatus(detailsOrder.id, {
                                orderStatus: 'CANCELLED',
                                reason: reason.trim(),
                              })
                            }
                          }}
                          disabled={updating}
                          className="bg-brand-red text-white hover:bg-brand-red/90"
                        >
                          {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                          Confirm
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment status update */}
                <Separator />
                <div className="flex flex-wrap items-end gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Payment status</Label>
                    <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue />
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
                  <Button
                    onClick={() => handleUpdatePayment(detailsOrder.id)}
                    disabled={updating || paymentStatus === detailsOrder.paymentStatus}
                    variant="outline"
                  >
                    {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                    Update Payment
                  </Button>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    Method: <Badge variant="outline">{detailsOrder.paymentMethod}</Badge>
                  </span>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
