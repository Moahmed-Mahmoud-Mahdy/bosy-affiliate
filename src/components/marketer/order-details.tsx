'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shared/status-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui-store'
import { formatEGP, formatDateTime, formatDate } from '@/lib/status-config'
import {
  ArrowLeft,
  Package,
  FileText,
  User,
  Phone,
  MapPin,
  Truck,
  Wallet,
  Receipt,
  Banknote,
  TrendingUp,
  AlertCircle,
  Loader2,
  XCircle,
  Check,
  Clock,
  PackageCheck,
  ShoppingBag,
  StickyNote,
  MessageSquare,
} from 'lucide-react'

// ===== Types =====
interface ProductRef {
  id: string
  name: string
  description: string | null
  images: string
  finalPrice: number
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

interface WalletTransaction {
  id: string
  type: string
  amount: number
  status: string // PENDING | AVAILABLE | COMPLETED | CANCELLED
  description: string
  createdAt: string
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
  createdAt: string
  product: ProductRef | null
  shipping: ShippingRef | null
  walletTransaction: WalletTransaction | null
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

// Status lifecycle steps for the visual stepper
const LIFECYCLE_STEPS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'PREPARING', label: 'Preparing' },
  { key: 'SHIPPED', label: 'Shipped' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
]

function getStepIndex(status: string): number {
  const idx = LIFECYCLE_STEPS.findIndex((s) => s.key === status)
  if (idx >= 0) return idx
  if (status === 'REJECTED') return 0
  if (status === 'CANCELLED') return 0
  return -1
}

export function OrderDetails() {
  const { params, setView } = useUIStore()
  const orderId: string | undefined = params?.orderId

  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)

  const loadOrder = useCallback(async () => {
    if (!orderId) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/orders/${orderId}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to load order')
      }
      const data = await res.json()
      setOrder(data.order)
    } catch (e: any) {
      toast.error(e.message || 'Failed to load order')
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [orderId])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  const handleCancel = async () => {
    if (!order) return
    if (!cancelReason.trim()) {
      toast.error('Please provide a cancellation reason')
      return
    }
    setCancelling(true)
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderStatus: 'CANCELLED',
          reason: cancelReason.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to cancel order')
      toast.success('Order cancelled')
      setOrder(data.order)
      setCancelOpen(false)
      setCancelReason('')
    } catch (e: any) {
      toast.error(e.message || 'Failed to cancel order')
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setView('my-orders')} className="mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Button>
        <Skeleton className="h-8 w-1/2" />
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (notFound || !order) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setView('my-orders')} className="mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to My Orders
        </Button>
        <EmptyState
          icon={Package}
          title="Order not found"
          description="This order may have been removed, or you don't have permission to view it."
          action={
            <Button onClick={() => setView('my-orders')} variant="outline">
              <ArrowLeft className="h-4 w-4" /> Back to My Orders
            </Button>
          }
        />
      </div>
    )
  }

  const images = parseImages(order.product?.images)
  const isRejected = order.orderStatus === 'REJECTED'
  const isCancelled = order.orderStatus === 'CANCELLED'
  const isPending = order.orderStatus === 'PENDING'
  const isDelivered = order.orderStatus === 'DELIVERED'
  const stepIndex = getStepIndex(order.orderStatus)
  const wt = order.walletTransaction
  const isCommissionPending = order.type === 'COMMISSION' && order.actualCost == null

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => setView('my-orders')} className="mb-2 -ml-2">
        <ArrowLeft className="h-4 w-4" /> Back to My Orders
      </Button>

      <PageHeader
        title={order.orderNumber}
        description={`Placed on ${formatDateTime(order.createdAt)}`}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge
              variant="outline"
              className={
                order.type === 'COMMISSION'
                  ? 'border-primary/40 text-primary bg-primary/10'
                  : 'border-brand-brown/30 text-brand-brown'
              }
            >
              {order.type === 'COMMISSION' ? (
                <>
                  <FileText className="h-3 w-3 mr-0.5" /> Commission
                </>
              ) : (
                <>
                  <Package className="h-3 w-3 mr-0.5" /> Product
                </>
              )}
            </Badge>
            <OrderStatusBadge status={order.orderStatus} />
          </div>
        }
      />

      {/* Rejection banner */}
      {isRejected && order.rejectionReason && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700">
            <AlertCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-red-900">This order was rejected</p>
            <p className="text-sm text-red-700 mt-0.5">{order.rejectionReason}</p>
            <p className="text-xs text-red-600 mt-2">
              You can submit a new order with corrected details if needed.
            </p>
          </div>
        </div>
      )}

      {/* Cancellation banner */}
      {isCancelled && order.cancellationReason && (
        <div className="rounded-lg border border-gray-300 bg-gray-50 p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-200 text-gray-700">
            <XCircle className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900">This order was cancelled</p>
            <p className="text-sm text-gray-700 mt-0.5">{order.cancellationReason}</p>
          </div>
        </div>
      )}

      {/* Cancel CTA */}
      {isPending && (
        <div className="rounded-lg border border-brand-gold/40 bg-brand-gold/5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-brand-brown">Awaiting admin review</p>
              <p className="text-sm text-muted-foreground">
                This order is pending approval. You can cancel it before it&apos;s approved if needed.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => setCancelOpen(true)}
            className="border-brand-red/40 text-brand-red hover:bg-brand-red/5 shrink-0"
          >
            <XCircle className="h-4 w-4" /> Cancel Order
          </Button>
        </div>
      )}

      {/* Commission pending cost notice */}
      {isCommissionPending && (
        <div className="rounded-lg border border-brand-gold/40 bg-brand-gold/10 p-4 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-gold/30 text-brand-gold">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-brand-brown">Profit pending admin review</p>
            <p className="text-sm text-brand-brown/80">
              For commission orders, profit is calculated once an admin approves your request and sets
              the actual cost. Your profit will be <span className="font-medium">Selling Price − Actual Cost</span>.
            </p>
          </div>
        </div>
      )}

      {/* Order Status Timeline */}
      {!isRejected && !isCancelled && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-brand-gold" /> Order Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center overflow-x-auto pb-2 -mx-1 px-1">
              {LIFECYCLE_STEPS.map((step, idx) => {
                const isComplete = stepIndex >= 0 && idx < stepIndex
                const isCurrent = idx === stepIndex
                const isFuture = stepIndex >= 0 && idx > stepIndex
                return (
                  <div key={step.key} className="flex items-center min-w-fit">
                    <div className="flex flex-col items-center text-center min-w-[80px]">
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition-colors ${
                          isComplete
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : isCurrent
                            ? 'bg-brand-gold border-brand-gold text-brand-brown'
                            : isFuture
                            ? 'bg-muted border-muted-foreground/30 text-muted-foreground'
                            : 'bg-muted border-muted-foreground/30 text-muted-foreground'
                        }`}
                      >
                        {isComplete ? (
                          <Check className="h-4 w-4" />
                        ) : isCurrent ? (
                          <span className="text-xs font-bold">{idx + 1}</span>
                        ) : (
                          <span className="text-xs font-medium">{idx + 1}</span>
                        )}
                      </div>
                      <span
                        className={`mt-1.5 text-xs whitespace-nowrap ${
                          isCurrent
                            ? 'font-semibold text-brand-brown'
                            : isComplete
                            ? 'text-emerald-700 font-medium'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    {idx < LIFECYCLE_STEPS.length - 1 && (
                      <div
                        className={`h-0.5 w-10 sm:w-16 mx-1 shrink-0 ${
                          isComplete ? 'bg-emerald-600' : 'bg-muted-foreground/20'
                        }`}
                      />
                    )}
                  </div>
                )
              })}
            </div>
            {isDelivered && (
              <p className="mt-3 text-xs text-emerald-700 flex items-center gap-1">
                <Check className="h-3.5 w-3.5" /> Order delivered on{' '}
                {order.shipping?.deliveredAt ? formatDate(order.shipping.deliveredAt) : 'recently'}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {/* Customer Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <User className="h-4 w-4 text-brand-gold" /> Customer Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm pt-0">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium text-right">{order.customerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground flex items-center gap-1">
                <Phone className="h-3 w-3" /> Phone
              </span>
              <span className="font-medium">{order.customerPhone}</span>
            </div>
            {order.customerSecondaryPhone && (
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">Secondary</span>
                <span className="font-medium">{order.customerSecondaryPhone}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" /> City
              </span>
              <span className="font-medium text-right">
                {order.customerCity}, {order.customerGovernorate}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Address</span>
              <p className="mt-0.5">{order.customerAddress}</p>
            </div>
            {order.customerNotes && (
              <div>
                <span className="text-muted-foreground flex items-center gap-1">
                  <StickyNote className="h-3 w-3" /> Notes
                </span>
                <p className="mt-0.5">{order.customerNotes}</p>
              </div>
            )}
            {order.customerReference && (
              <div>
                <span className="text-muted-foreground">Reference</span>
                <p className="mt-0.5 font-mono text-xs">{order.customerReference}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product / Request */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              {order.type === 'COMMISSION' ? (
                <><FileText className="h-4 w-4 text-brand-gold" /> Requested</>
              ) : (
                <><Package className="h-4 w-4 text-brand-gold" /> Product</>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm pt-0">
            {order.type === 'PRODUCT' && order.product ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="h-20 w-20 shrink-0 rounded-md overflow-hidden bg-muted border border-border flex items-center justify-center">
                    {images[0] ? (
                      <img src={images[0]} alt={order.product.name} className="h-full w-full object-cover" />
                    ) : (
                      <Package className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium truncate">{order.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Catalog base: {formatEGP(order.product.finalPrice)}
                    </p>
                  </div>
                </div>
                {order.product.description && (
                  <p className="text-xs text-muted-foreground line-clamp-3">{order.product.description}</p>
                )}
              </>
            ) : (
              <>
                <div>
                  <span className="text-muted-foreground">Requested product/service</span>
                  <p className="mt-0.5 font-medium">{order.requestedProduct || '—'}</p>
                </div>
                {order.description && (
                  <div>
                    <span className="text-muted-foreground flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> Description
                    </span>
                    <p className="mt-0.5 text-sm whitespace-pre-wrap">{order.description}</p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial Breakdown */}
      <Card className="border-brand-gold/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <Wallet className="h-4 w-4 text-brand-gold" /> Financial Breakdown
          </CardTitle>
          <CardDescription className="text-xs">
            {order.approvedAt
              ? `Frozen at approval on ${formatDate(order.approvedAt)}`
              : 'Values may update upon approval'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Base price</span>
              <span className="font-medium">
                {order.basePrice != null ? formatEGP(order.basePrice) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Selling price</span>
              <span className="font-medium">{formatEGP(order.sellingPrice)}</span>
            </div>
            {order.type === 'COMMISSION' && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Actual cost</span>
                <span className="font-medium">
                  {order.actualCost != null ? formatEGP(order.actualCost) : 'Pending admin'}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping fee</span>
              <span className="font-medium">{formatEGP(order.shippingFee)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer total</span>
              <span className="font-semibold">{formatEGP(order.customerTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-1">
                {order.paymentMethod === 'DEPOSIT' ? (
                  <><Banknote className="h-3 w-3" /> Deposit paid</>
                ) : (
                  <><Receipt className="h-3 w-3" /> COD</>
                )}
              </span>
              <span className="font-medium">{formatEGP(order.depositAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Remaining</span>
              <span className="font-medium">{formatEGP(order.remainingAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment status</span>
              <PaymentStatusBadge status={order.paymentStatus} />
            </div>
          </div>

          <Separator />

          {/* Profit Highlight */}
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <TrendingUp className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-medium text-emerald-900">Your Profit</p>
                <p className="text-xs text-emerald-700">
                  {order.type === 'PRODUCT' && 'Selling price − Base price'}
                  {order.type === 'COMMISSION' && order.actualCost != null && 'Selling price − Actual cost'}
                  {order.type === 'COMMISSION' && order.actualCost == null && 'Set by admin at approval'}
                </p>
              </div>
            </div>
            <p className={`text-xl font-bold ${order.marketerProfit > 0 ? 'text-emerald-700' : 'text-muted-foreground'}`}>
              {isCommissionPending ? '—' : formatEGP(order.marketerProfit)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Shipping Info */}
      {order.shipping && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-gold" /> Shipping Information
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping company</span>
                <span className="font-medium">{order.shipping.shippingCompany || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tracking #</span>
                <span className="font-mono text-xs">{order.shipping.trackingNumber || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping status</span>
                <Badge variant="outline">{order.shipping.shippingStatus}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipped at</span>
                <span>{order.shipping.shippedAt ? formatDate(order.shipping.shippedAt) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivered at</span>
                <span>{order.shipping.deliveredAt ? formatDate(order.shipping.deliveredAt) : '—'}</span>
              </div>
            </div>
            {order.shipping.notes && (
              <div>
                <span className="text-muted-foreground">Notes</span>
                <p className="mt-0.5 text-sm">{order.shipping.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Wallet Transaction / Earning */}
      {wt && (
        <Card className="border-brand-gold/30 bg-brand-gold/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Wallet className="h-4 w-4 text-brand-gold" /> Earning Status
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-gold/20 text-brand-gold">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-brand-brown">{wt.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Recorded on {formatDate(wt.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:items-end">
                <span className="text-lg font-bold text-brand-brown">{formatEGP(wt.amount)}</span>
                {wt.status === 'PENDING' && (
                  <Badge variant="outline" className="mt-1 border-primary/40 text-primary bg-primary/10">
                    <Clock className="h-3 w-3 mr-0.5" /> Pending — available after delivery
                  </Badge>
                )}
                {wt.status === 'AVAILABLE' && (
                  <Badge className="mt-1 bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="h-3 w-3 mr-0.5" /> Available in wallet
                  </Badge>
                )}
                {wt.status === 'COMPLETED' && (
                  <Badge className="mt-1 bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="h-3 w-3 mr-0.5" /> Completed
                  </Badge>
                )}
                {wt.status === 'CANCELLED' && (
                  <Badge className="mt-1 bg-gray-200 text-gray-700 border border-gray-400">
                    <XCircle className="h-3 w-3 mr-0.5" /> Cancelled
                  </Badge>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Earnings become available in your wallet once the order is delivered.
            </p>
          </CardContent>
        </Card>
      )}

      {/* CTA - related actions */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setView('my-orders')}>
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Button>
        <Button
          variant="outline"
          onClick={() => setView('marketplace')}
          className="border-brand-gold/40 text-brand-brown hover:bg-brand-gold/5"
        >
          <ShoppingBag className="h-4 w-4" /> Browse Marketplace
        </Button>
        {wt && wt.status === 'AVAILABLE' && (
          <Button
            onClick={() => setView('wallet')}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Wallet className="h-4 w-4" /> Go to Wallet
          </Button>
        )}
      </div>

      {/* Cancel Dialog */}
      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The order will be marked as cancelled and any pending
              earnings will be reversed. Please provide a reason.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <Label htmlFor="cancel-reason" className="text-sm font-medium">
              Cancellation reason <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cancel-reason"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Why are you cancelling this order?"
              className="mt-1.5"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep Order</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleCancel()
              }}
              disabled={cancelling}
              className="bg-brand-red text-white hover:bg-brand-red/90"
            >
              {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              Cancel Order
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
