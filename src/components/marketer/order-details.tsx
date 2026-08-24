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
import { useT } from '@/hooks/use-t'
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
  'PENDING',
  'APPROVED',
  'PREPARING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
]

function getStepIndex(status: string): number {
  const idx = LIFECYCLE_STEPS.indexOf(status)
  if (idx >= 0) return idx
  if (status === 'REJECTED') return 0
  if (status === 'CANCELLED') return 0
  return -1
}

export function OrderDetails() {
  const { t, locale } = useT()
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
        throw new Error(data.error || t('orderDetails.notFoundTitle'))
      }
      const data = await res.json()
      setOrder(data.order)
    } catch (e: any) {
      toast.error(e.message || t('orderDetails.notFoundTitle'))
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [orderId, t])

  useEffect(() => {
    loadOrder()
  }, [loadOrder])

  const handleCancel = async () => {
    if (!order) return
    if (!cancelReason.trim()) {
      toast.error(t('orderDetails.cancelReasonRequired'))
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
      if (!res.ok) throw new Error(data.error || t('orderDetails.orderCancelled'))
      toast.success(t('orderDetails.orderCancelled'))
      setOrder(data.order)
      setCancelOpen(false)
      setCancelReason('')
    } catch (e: any) {
      toast.error(e.message || t('orderDetails.orderCancelled'))
    } finally {
      setCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setView('my-orders')} className="mb-2">
          <ArrowLeft className="h-4 w-4" /> {t('orderDetails.backToMyOrders')}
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
          <ArrowLeft className="h-4 w-4" /> {t('orderDetails.backToMyOrders')}
        </Button>
        <EmptyState
          icon={Package}
          title={t('orderDetails.notFoundTitle')}
          description={t('orderDetails.notFoundDesc')}
          action={
            <Button onClick={() => setView('my-orders')} variant="outline">
              <ArrowLeft className="h-4 w-4" /> {t('orderDetails.backToMyOrders')}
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
      <Button variant="ghost" size="sm" onClick={() => setView('my-orders')} className="mb-2 -ms-2">
        <ArrowLeft className="h-4 w-4" /> {t('orderDetails.backToMyOrders')}
      </Button>

      <PageHeader
        title={order.orderNumber}
        description={t('orderDetails.placedOn', { date: formatDateTime(order.createdAt, locale) })}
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
                  <FileText className="h-3 w-3 me-0.5" /> {t('orderType.COMMISSION.short')}
                </>
              ) : (
                <>
                  <Package className="h-3 w-3 me-0.5" /> {t('orderType.PRODUCT.short')}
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
            <p className="text-sm font-semibold text-red-900">{t('orderDetails.rejectedTitle')}</p>
            <p className="text-sm text-red-700 mt-0.5">{order.rejectionReason}</p>
            <p className="text-xs text-red-600 mt-2">
              {t('orderDetails.rejectedHint')}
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
            <p className="text-sm font-semibold text-gray-900">{t('orderDetails.cancelledTitle')}</p>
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
              <p className="text-sm font-semibold text-brand-brown">{t('orderDetails.awaitingReviewTitle')}</p>
              <p className="text-sm text-muted-foreground">
                {t('orderDetails.awaitingReviewDesc')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => setCancelOpen(true)}
            className="border-brand-red/40 text-brand-red hover:bg-brand-red/5 shrink-0"
          >
            <XCircle className="h-4 w-4" /> {t('orderDetails.cancelOrder')}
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
            <p className="text-sm font-semibold text-brand-brown">{t('orderDetails.commissionPendingTitle')}</p>
            <p className="text-sm text-brand-brown/80">
              {t('orderDetails.commissionPendingDesc')}{' '}
              <span className="font-medium">{t('orderDetails.commissionPendingFormula')}</span>
            </p>
          </div>
        </div>
      )}

      {/* Order Status Timeline */}
      {!isRejected && !isCancelled && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-brand-gold" /> {t('orderDetails.orderProgress')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex items-center overflow-x-auto pb-2 -mx-1 px-1">
              {LIFECYCLE_STEPS.map((stepKey, idx) => {
                const isComplete = stepIndex >= 0 && idx < stepIndex
                const isCurrent = idx === stepIndex
                const isFuture = stepIndex >= 0 && idx > stepIndex
                return (
                  <div key={stepKey} className="flex items-center min-w-fit">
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
                        {t(`status.order.${stepKey}`)}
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
                <Check className="h-3.5 w-3.5" />{' '}
                {t('orderDetails.deliveredOn', {
                  date: order.shipping?.deliveredAt ? formatDate(order.shipping.deliveredAt, locale) : t('orderDetails.deliveredRecently'),
                })}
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
              <User className="h-4 w-4 text-brand-gold" /> {t('orderDetails.customerInfo')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm pt-0">
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground">{t('orderDetails.customerFields.name')}</span>
              <span className="font-medium text-end">{order.customerName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground flex items-center gap-1">
                <Phone className="h-3 w-3" /> {t('orderDetails.customerFields.phone')}
              </span>
              <span className="font-medium" dir="ltr">{order.customerPhone}</span>
            </div>
            {order.customerSecondaryPhone && (
              <div className="flex justify-between gap-2">
                <span className="text-muted-foreground">{t('orderDetails.customerFields.secondary')}</span>
                <span className="font-medium" dir="ltr">{order.customerSecondaryPhone}</span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-muted-foreground flex items-center gap-1">
                <MapPin className="h-3 w-3" /> {t('orderDetails.customerFields.city')}
              </span>
              <span className="font-medium text-end">
                {order.customerCity}, {t('governorate.' + order.customerGovernorate)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">{t('orderDetails.customerFields.address')}</span>
              <p className="mt-0.5">{order.customerAddress}</p>
            </div>
            {order.customerNotes && (
              <div>
                <span className="text-muted-foreground flex items-center gap-1">
                  <StickyNote className="h-3 w-3" /> {t('orderDetails.customerFields.notes')}
                </span>
                <p className="mt-0.5">{order.customerNotes}</p>
              </div>
            )}
            {order.customerReference && (
              <div>
                <span className="text-muted-foreground">{t('orderDetails.customerFields.reference')}</span>
                <p className="mt-0.5 font-mono text-xs" dir="ltr">{order.customerReference}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Product / Request */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              {order.type === 'COMMISSION' ? (
                <><FileText className="h-4 w-4 text-brand-gold" /> {t('orderDetails.requestedTitle')}</>
              ) : (
                <><Package className="h-4 w-4 text-brand-gold" /> {t('orderDetails.productTitle')}</>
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
                      {t('orderDetails.catalogBase', { price: formatEGP(order.product.finalPrice, locale) })}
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
                  <span className="text-muted-foreground">{t('orderDetails.requestedProductService')}</span>
                  <p className="mt-0.5 font-medium">{order.requestedProduct || '—'}</p>
                </div>
                {order.description && (
                  <div>
                    <span className="text-muted-foreground flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" /> {t('orderDetails.descriptionLabel')}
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
            <Wallet className="h-4 w-4 text-brand-gold" /> {t('orderDetails.financialBreakdown')}
          </CardTitle>
          <CardDescription className="text-xs">
            {order.approvedAt
              ? t('orderDetails.frozenAtApproval', { date: formatDate(order.approvedAt, locale) })
              : t('orderDetails.valuesMayUpdate')}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('productDetails.basePrice')}</span>
              <span className="font-medium" dir="ltr">
                {order.basePrice != null ? formatEGP(order.basePrice, locale) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('productDetails.sellingPrice')}</span>
              <span className="font-medium" dir="ltr">{formatEGP(order.sellingPrice, locale)}</span>
            </div>
            {order.type === 'COMMISSION' && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.actualCost')}</span>
                <span className="font-medium" dir="ltr">
                  {order.actualCost != null ? formatEGP(order.actualCost, locale) : t('orderDetails.pendingAdmin')}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('orderDetails.shippingFee')}</span>
              <span className="font-medium" dir="ltr">{formatEGP(order.shippingFee, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('orderDetails.customerTotal')}</span>
              <span className="font-semibold" dir="ltr">{formatEGP(order.customerTotal, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground flex items-center gap-1">
                {order.paymentMethod === 'DEPOSIT' ? (
                  <><Banknote className="h-3 w-3" /> {t('orderDetails.depositPaid')}</>
                ) : (
                  <><Receipt className="h-3 w-3" /> {t('orderDetails.cod')}</>
                )}
              </span>
              <span className="font-medium" dir="ltr">{formatEGP(order.depositAmount, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('orderDetails.remaining')}</span>
              <span className="font-medium" dir="ltr">{formatEGP(order.remainingAmount, locale)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">{t('orderDetails.paymentStatus')}</span>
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
                <p className="text-xs font-medium text-emerald-900">{t('orderDetails.yourProfitLabel')}</p>
                <p className="text-xs text-emerald-700">
                  {order.type === 'PRODUCT' && t('orderDetails.profitProduct')}
                  {order.type === 'COMMISSION' && order.actualCost != null && t('orderDetails.profitCommission')}
                  {order.type === 'COMMISSION' && order.actualCost == null && t('orderDetails.profitSetByAdmin')}
                </p>
              </div>
            </div>
            <p className={`text-xl font-bold ${order.marketerProfit > 0 ? 'text-emerald-700' : 'text-muted-foreground'}`} dir="ltr">
              {isCommissionPending ? '—' : formatEGP(order.marketerProfit, locale)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Shipping Info */}
      {order.shipping && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Truck className="h-4 w-4 text-brand-gold" /> {t('orderDetails.shippingInfo')}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.shippingCompany')}</span>
                <span className="font-medium">{order.shipping.shippingCompany || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.trackingNum')}</span>
                <span className="font-mono text-xs" dir="ltr">{order.shipping.trackingNumber || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.shippingStatus')}</span>
                <Badge variant="outline">{t('status.shipping.' + order.shipping.shippingStatus)}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.shippedAt')}</span>
                <span>{order.shipping.shippedAt ? formatDate(order.shipping.shippedAt, locale) : '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t('orderDetails.deliveredAt')}</span>
                <span>{order.shipping.deliveredAt ? formatDate(order.shipping.deliveredAt, locale) : '—'}</span>
              </div>
            </div>
            {order.shipping.notes && (
              <div>
                <span className="text-muted-foreground">{t('common.notes')}</span>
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
              <Wallet className="h-4 w-4 text-brand-gold" /> {t('orderDetails.walletTransaction')}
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
                    {t('orderDetails.recordedOn', { date: formatDate(wt.createdAt, locale) })}
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:items-end">
                <span className="text-lg font-bold text-brand-brown" dir="ltr">{formatEGP(wt.amount, locale)}</span>
                {wt.status === 'PENDING' && (
                  <Badge variant="outline" className="mt-1 border-primary/40 text-primary bg-primary/10">
                    <Clock className="h-3 w-3 me-0.5" /> {t('orderDetails.pendingAvailable')}
                  </Badge>
                )}
                {wt.status === 'AVAILABLE' && (
                  <Badge className="mt-1 bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="h-3 w-3 me-0.5" /> {t('orderDetails.availableInWallet')}
                  </Badge>
                )}
                {wt.status === 'COMPLETED' && (
                  <Badge className="mt-1 bg-emerald-100 text-emerald-800 border border-emerald-300">
                    <Check className="h-3 w-3 me-0.5" /> {t('orderDetails.completedBadge')}
                  </Badge>
                )}
                {wt.status === 'CANCELLED' && (
                  <Badge className="mt-1 bg-gray-200 text-gray-700 border border-gray-400">
                    <XCircle className="h-3 w-3 me-0.5" /> {t('orderDetails.cancelledBadge')}
                  </Badge>
                )}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              {t('orderDetails.earningLifecycleNote')}
            </p>
          </CardContent>
        </Card>
      )}

      {/* CTA - related actions */}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setView('my-orders')}>
          <ArrowLeft className="h-4 w-4" /> {t('orderDetails.backToOrders')}
        </Button>
        <Button
          variant="outline"
          onClick={() => setView('marketplace')}
          className="border-brand-gold/40 text-brand-brown hover:bg-brand-gold/5"
        >
          <ShoppingBag className="h-4 w-4" /> {t('orderDetails.browseMarketplace')}
        </Button>
        {wt && wt.status === 'AVAILABLE' && (
          <Button
            onClick={() => setView('wallet')}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Wallet className="h-4 w-4" /> {t('orderDetails.goToWallet')}
          </Button>
        )}
      </div>

      {/* Cancel Dialog */}
      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('orderDetails.cancelOrder')}?</AlertDialogTitle>
            <AlertDialogDescription>
              {t('orderDetails.cancelDialogDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2">
            <Label htmlFor="cancel-reason" className="text-sm font-medium">
              {t('orderDetails.cancelReasonLabel')} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cancel-reason"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder={t('orderDetails.cancelReasonPlaceholder')}
              className="mt-1.5"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>{t('orderDetails.keepOrder')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleCancel()
              }}
              disabled={cancelling}
              className="bg-brand-red text-white hover:bg-brand-red/90"
            >
              {cancelling ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4" />}
              {t('orderDetails.cancelOrder')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
