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
import { useT } from '@/hooks/use-t'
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

const STATUS_VALUES = [
  'all',
  'PENDING',
  'APPROVED',
  'PREPARING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REJECTED',
  'FAILED_DELIVERY',
  'RETURNED',
]

const PAYMENT_VALUES = [
  'UNPAID',
  'DEPOSIT_PENDING',
  'DEPOSIT_PAID',
  'PARTIALLY_PAID',
  'PAID',
  'REFUNDED',
]

const isTerminal = (s: string) =>
  ['DELIVERED', 'CANCELLED', 'REJECTED', 'RETURNED', 'FAILED_DELIVERY'].includes(s)

export function AdminOrders() {
  const { t, locale } = useT()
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
      if (!res.ok) throw new Error(t('admin.orders.loadFailed'))
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (e: any) {
      toast.error(e.message || t('admin.orders.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter, search, t])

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
      if (!res.ok) throw new Error(data.error || t('admin.orders.updateFailed'))
      toast.success(t('admin.orders.statusUpdated'))
      // Refresh details + list
      setDetailsOrder(data.order)
      setPaymentStatus(data.order.paymentStatus || paymentStatus)
      setActionMode(null)
      setReason('')
      setShippingCompany(data.order.shipping?.shippingCompany || '')
      setTrackingNumber(data.order.shipping?.trackingNumber || '')
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || t('admin.orders.updateFailed'))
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
      if (!res.ok) throw new Error(data.error || t('admin.orders.approveFailed'))
      toast.success(t('admin.orders.orderApproved'))
      setDetailsOrder(data.order)
      setActionMode(null)
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || t('admin.orders.approveFailed'))
    } finally {
      setUpdating(false)
    }
  }

  const rejectOrder = async (id: string) => {
    if (!reason.trim()) {
      toast.error(t('admin.orders.rejectReasonRequired'))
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
      if (!res.ok) throw new Error(data.error || t('admin.orders.rejectFailed'))
      toast.success(t('admin.orders.orderRejected'))
      setDetailsOrder(data.order)
      setActionMode(null)
      setReason('')
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || t('admin.orders.rejectFailed'))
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
      if (!res.ok) throw new Error(data.error || t('admin.orders.paymentUpdateFailed'))
      toast.success(t('admin.orders.paymentUpdated'))
      setDetailsOrder(data.order)
      loadOrders()
    } catch (e: any) {
      toast.error(e.message || t('admin.orders.paymentUpdateFailed'))
      setPaymentStatus(detailsOrder.paymentStatus)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.orders.title')}
        description={t('admin.orders.subtitle')}
        icon={ClipboardList}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title={t('admin.kpi.totalOrders')} value={formatNumber(orders.length, locale)} icon={ClipboardList} />
        <KpiCard
          title={t('admin.kpi.pendingReview')}
          value={formatNumber(pendingCount, locale)}
          subtitle={t('admin.orders.needsAttention')}
          icon={Clock}
          variant="gold"
        />
        <KpiCard
          title={t('admin.kpi.completedOrders')}
          value={formatNumber(completedCount, locale)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title={t('admin.orders.cancelledFailed')}
          value={formatNumber(cancelledCount, locale)}
          icon={XCircle}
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
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder={t('admin.orders.filter.allStatuses')} />
              </SelectTrigger>
              <SelectContent>
                {STATUS_VALUES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s === 'all' ? t('admin.orders.filter.allStatuses') : t('status.order.' + s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-full sm:w-[160px]">
                <SelectValue placeholder={t('admin.orders.filter.allTypes')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.orders.filter.allTypes')}</SelectItem>
                <SelectItem value="PRODUCT">{t('orderType.PRODUCT')}</SelectItem>
                <SelectItem value="COMMISSION">{t('orderType.COMMISSION')}</SelectItem>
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
              title={t('admin.orders.noOrdersFound')}
              description={t('admin.orders.noOrdersDesc')}
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[160px]">{t('admin.orders.col.orderNumber')}</TableHead>
                    <TableHead className="min-w-[180px]">{t('admin.orders.col.customer')}</TableHead>
                    <TableHead className="min-w-[200px]">{t('admin.orders.col.productRequest')}</TableHead>
                    <TableHead className="text-end">{t('admin.orders.col.selling')}</TableHead>
                    <TableHead className="text-end">{t('admin.orders.col.profit')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead>{t('admin.orders.col.payment')}</TableHead>
                    <TableHead>{t('admin.orders.col.date')}</TableHead>
                    <TableHead className="text-end">{t('common.actions')}</TableHead>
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
                            <span className="font-semibold text-sm" dir="ltr">{o.orderNumber}</span>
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
                                  <FileText className="h-3 w-3 me-0.5" /> {t('orderType.COMMISSION')}
                                </>
                              ) : (
                                <>
                                  <Package className="h-3 w-3 me-0.5" /> {t('orderType.PRODUCT')}
                                </>
                              )}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium truncate max-w-[180px]">{o.customerName}</span>
                            <span className="text-xs text-muted-foreground" dir="ltr">{o.customerPhone}</span>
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
                        <TableCell className="text-end font-medium" dir="ltr">{formatEGP(o.sellingPrice, locale)}</TableCell>
                        <TableCell className="text-end">
                          {o.type === 'COMMISSION' && o.actualCost == null ? (
                            <span className="text-xs text-muted-foreground">{t('admin.orders.pendingCost')}</span>
                          ) : (
                            <span className="font-semibold text-emerald-700" dir="ltr">{formatEGP(o.marketerProfit, locale)}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <OrderStatusBadge status={o.orderStatus} />
                        </TableCell>
                        <TableCell>
                          <PaymentStatusBadge status={o.paymentStatus} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(o.createdAt, locale)}
                        </TableCell>
                        <TableCell className="text-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              openDetails(o)
                            }}
                          >
                            <Eye className="h-4 w-4" /> {t('common.view')}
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
                  <span dir="ltr">{detailsOrder.orderNumber}</span>
                  <Badge
                    variant="outline"
                    className={
                      detailsOrder.type === 'COMMISSION'
                        ? 'border-primary/40 text-primary bg-primary/10'
                        : 'border-brand-brown/30 text-brand-brown'
                    }
                  >
                    {detailsOrder.type === 'COMMISSION' ? t('orderType.COMMISSION') : t('orderType.PRODUCT')}
                  </Badge>
                  <OrderStatusBadge status={detailsOrder.orderStatus} />
                </DialogTitle>
                <DialogDescription>
                  {t('admin.orders.placedOn', { date: formatDateTime(detailsOrder.createdAt, locale) })}
                  {detailsOrder.approvedAt && ` · ${t('admin.orders.approvedOn', { date: formatDate(detailsOrder.approvedAt, locale) })}`}
                </DialogDescription>
              </DialogHeader>

              {/* Rejection / Cancellation Banner */}
              {detailsOrder.orderStatus === 'REJECTED' && detailsOrder.rejectionReason && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-red-900">{t('admin.orders.orderRejectedTitle')}</p>
                    <p className="text-sm text-red-700">{detailsOrder.rejectionReason}</p>
                  </div>
                </div>
              )}
              {detailsOrder.orderStatus === 'CANCELLED' && detailsOrder.cancellationReason && (
                <div className="rounded-lg border border-gray-300 bg-gray-50 p-3 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-gray-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{t('admin.orders.orderCancelledTitle')}</p>
                    <p className="text-sm text-gray-700">{detailsOrder.cancellationReason}</p>
                  </div>
                </div>
              )}

              {/* Marketer */}
              {detailsOrder.marketer && (
                <div className="rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-1">{t('admin.orders.marketer')}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <span className="font-medium">{detailsOrder.marketer.name}</span>
                    <span className="text-muted-foreground" dir="ltr">{detailsOrder.marketer.email}</span>
                    {detailsOrder.marketer.phone && (
                      <span className="text-muted-foreground" dir="ltr">{detailsOrder.marketer.phone}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {/* Customer Info */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4 text-brand-gold" /> {t('admin.orders.customerLabel')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm pt-0">
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">{t('common.name')}</span>
                      <span className="font-medium text-end">{detailsOrder.customerName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {t('common.phone')}
                      </span>
                      <span className="font-medium" dir="ltr">{detailsOrder.customerPhone}</span>
                    </div>
                    {detailsOrder.customerSecondaryPhone && (
                      <div className="flex justify-between gap-2">
                        <span className="text-muted-foreground">{t('admin.orders.secondary')}</span>
                        <span className="font-medium" dir="ltr">{detailsOrder.customerSecondaryPhone}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {t('admin.marketers.col.location')}
                      </span>
                      <span className="font-medium text-end">
                        {detailsOrder.customerCity}, {t('governorate.' + detailsOrder.customerGovernorate)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">{t('admin.orders.fields.address')}</span>
                      <p className="mt-0.5">{detailsOrder.customerAddress}</p>
                    </div>
                    {detailsOrder.customerNotes && (
                      <div>
                        <span className="text-muted-foreground">{t('common.notes')}</span>
                        <p className="mt-0.5">{detailsOrder.customerNotes}</p>
                      </div>
                    )}
                    {detailsOrder.customerReference && (
                      <div>
                        <span className="text-muted-foreground">{t('admin.orders.reference')}</span>
                        <p className="mt-0.5 font-mono text-xs" dir="ltr">{detailsOrder.customerReference}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Product / Request */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      {detailsOrder.type === 'COMMISSION' ? (
                        <><FileText className="h-4 w-4 text-brand-gold" /> {t('admin.orders.requestLabel')}</>
                      ) : (
                        <><Package className="h-4 w-4 text-brand-gold" /> {t('admin.orders.productLabel')}</>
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
                            <p className="text-xs text-muted-foreground" dir="ltr">{t('admin.orders.baseShort')}: {formatEGP(detailsOrder.product.finalPrice, locale)}</p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span className="text-muted-foreground">{t('admin.orders.requestedLabel')}</span>
                          <p className="mt-0.5 font-medium">{detailsOrder.requestedProduct || '—'}</p>
                        </div>
                        {detailsOrder.description && (
                          <div>
                            <span className="text-muted-foreground">{t('common.description')}</span>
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
                    <Wallet className="h-4 w-4 text-brand-gold" /> {t('admin.orders.sections.financials')}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.basePrice')}</span>
                      <span className="font-medium" dir="ltr">
                        {detailsOrder.basePrice != null ? formatEGP(detailsOrder.basePrice, locale) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.sellingPrice')}</span>
                      <span className="font-medium" dir="ltr">{formatEGP(detailsOrder.sellingPrice, locale)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.actualCost')}</span>
                      <span className="font-medium" dir="ltr">
                        {detailsOrder.actualCost != null ? formatEGP(detailsOrder.actualCost, locale) : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.shippingFee')}</span>
                      <span className="font-medium" dir="ltr">{formatEGP(detailsOrder.shippingFee, locale)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.customerTotal')}</span>
                      <span className="font-semibold" dir="ltr">{formatEGP(detailsOrder.customerTotal, locale)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.payments.col.deposit')}</span>
                      <span className="font-medium" dir="ltr">{formatEGP(detailsOrder.depositAmount, locale)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.payments.col.remaining')}</span>
                      <span className="font-medium" dir="ltr">{formatEGP(detailsOrder.remainingAmount, locale)}</span>
                    </div>
                    <div className="flex justify-between border-t pt-2 mt-1">
                      <span className="text-muted-foreground flex items-center gap-1">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> {t('admin.orders.fields.marketerProfit')}
                      </span>
                      <span className="font-bold text-emerald-700" dir="ltr">{formatEGP(detailsOrder.marketerProfit, locale)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Shipping info */}
              {detailsOrder.shipping && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Truck className="h-4 w-4 text-brand-gold" /> {t('admin.orders.sections.shipping')}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-0 text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.shippingCompany')}</span>
                      <span className="font-medium">{detailsOrder.shipping.shippingCompany || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.trackingNumber')}</span>
                      <span className="font-mono text-xs" dir="ltr">{detailsOrder.shipping.trackingNumber || '—'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">{t('admin.orders.fields.shippingStatus')}</span>
                      <Badge variant="outline">{t('status.shipping.' + detailsOrder.shipping.shippingStatus)}</Badge>
                    </div>
                    {detailsOrder.shipping.shippedAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('admin.shipping.col.shippedAt')}</span>
                        <span>{formatDate(detailsOrder.shipping.shippedAt, locale)}</span>
                      </div>
                    )}
                    {detailsOrder.shipping.deliveredAt && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t('admin.shipping.col.deliveredAt')}</span>
                        <span>{formatDate(detailsOrder.shipping.deliveredAt, locale)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              <Separator />

              {/* Admin Actions */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold mb-2">{t('admin.orders.adminActions')}</p>

                  {/* Approve / Reject (PENDING) */}
                  {detailsOrder.orderStatus === 'PENDING' && (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => approveOrder(detailsOrder.id)}
                        disabled={updating}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                        {t('admin.orders.actions.approve')}
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'reject' ? null : 'reject')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <X className="h-4 w-4" /> {t('admin.orders.actions.reject')}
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
                          {t('admin.orders.actions.markPreparing')}
                        </Button>
                      )}
                      <Button
                        onClick={() => setActionMode(actionMode === 'ship' ? null : 'ship')}
                        className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                      >
                        <Truck className="h-4 w-4" /> {t('admin.orders.actions.ship')}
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
                        {t('admin.orders.actions.outForDelivery')}
                      </Button>
                      <Button
                        onClick={() => patchStatus(detailsOrder.id, {
                          shippingStatus: 'DELIVERED',
                          orderStatus: 'DELIVERED',
                        })}
                        disabled={updating}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="h-4 w-4" /> {t('admin.orders.actions.markDelivered')}
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'fail' ? null : 'fail')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <XCircle className="h-4 w-4" /> {t('admin.orders.actions.failedDelivery')}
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
                        <CheckCircle2 className="h-4 w-4" /> {t('admin.orders.actions.markDelivered')}
                      </Button>
                      <Button
                        onClick={() => setActionMode(actionMode === 'fail' ? null : 'fail')}
                        variant="outline"
                        className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      >
                        <XCircle className="h-4 w-4" /> {t('admin.orders.actions.failedDelivery')}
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
                        <AlertCircle className="h-4 w-4" /> {t('admin.orders.actions.markReturned')}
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
                        <XCircle className="h-4 w-4" /> {t('admin.orders.actions.cancel')}
                      </Button>
                    </div>
                  )}

                  {/* Action forms */}
                  {actionMode === 'reject' && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-2">
                      <Label htmlFor="reject-reason" className="text-red-900">{t('admin.orders.fields.rejectionReason')} *</Label>
                      <Textarea
                        id="reject-reason"
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={t('admin.orders.rejectionPlaceholder')}
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => rejectOrder(detailsOrder.id)}
                          disabled={updating}
                          className="bg-brand-red text-white hover:bg-brand-red/90"
                        >
                          {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                          {t('admin.orders.confirmRejection')}
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          {t('common.cancel')}
                        </Button>
                      </div>
                    </div>
                  )}

                  {actionMode === 'ship' && (
                    <div className="mt-3 rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-3 space-y-2">
                      <Label htmlFor="ship-company">{t('admin.orders.fields.shippingCompany')}</Label>
                      <Input
                        id="ship-company"
                        value={shippingCompany}
                        onChange={(e) => setShippingCompany(e.target.value)}
                        placeholder={t('admin.orders.shippingCompanyPlaceholder')}
                      />
                      <Label htmlFor="ship-tracking">{t('admin.orders.fields.trackingNumber')}</Label>
                      <Input
                        id="ship-tracking"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder={t('admin.orders.trackingPlaceholder')}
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
                          {t('admin.orders.confirmShipment')}
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          {t('common.cancel')}
                        </Button>
                      </div>
                    </div>
                  )}

                  {(actionMode === 'fail' || actionMode === 'return' || actionMode === 'cancel') && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50/50 p-3 space-y-2">
                      <Label htmlFor="action-reason" className="text-red-900">
                        {actionMode === 'cancel' ? t('admin.orders.cancellationReasonLabel') : actionMode === 'fail' ? t('admin.orders.failureReasonLabel') : t('admin.orders.returnReasonLabel')}
                      </Label>
                      <Textarea
                        id="action-reason"
                        rows={3}
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder={
                          actionMode === 'cancel'
                            ? t('admin.orders.cancellationPlaceholder')
                            : actionMode === 'fail'
                            ? t('admin.orders.failurePlaceholder')
                            : t('admin.orders.returnPlaceholder')
                        }
                      />
                      <div className="flex gap-2">
                        <Button
                          onClick={() => {
                            if (!reason.trim()) {
                              toast.error(t('admin.orders.reasonRequired'))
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
                          {t('common.confirm')}
                        </Button>
                        <Button variant="outline" onClick={() => setActionMode(null)} disabled={updating}>
                          {t('common.cancel')}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Payment status update */}
                <Separator />
                <div className="flex flex-wrap items-end gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">{t('admin.orders.fields.paymentStatus')}</Label>
                    <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                      <SelectTrigger className="w-[200px]">
                        <SelectValue />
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
                  <Button
                    onClick={() => handleUpdatePayment(detailsOrder.id)}
                    disabled={updating || paymentStatus === detailsOrder.paymentStatus}
                    variant="outline"
                  >
                    {updating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wallet className="h-4 w-4" />}
                    {t('admin.orders.updatePayment')}
                  </Button>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    {t('admin.orders.methodLabel')} <Badge variant="outline">{t('paymentMethod.' + detailsOrder.paymentMethod)}</Badge>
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
