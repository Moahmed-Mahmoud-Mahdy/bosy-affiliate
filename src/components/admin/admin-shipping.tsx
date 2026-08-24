'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { OrderStatusBadge } from '@/components/shared/status-badges'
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
  DialogFooter,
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
import { formatNumber, formatDate, formatDateTime } from '@/lib/status-config'
import { useT } from '@/hooks/use-t'
import {
  Truck,
  Package,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Loader2,
  MapPin,
  Send,
  PackageCheck,
  AlertTriangle,
} from 'lucide-react'

// ===== Types =====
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
  customerGovernorate: string
  customerCity: string
  customerAddress: string
  orderStatus: string
  createdAt: string
  shipping: ShippingRef | null
}

const SHIPPING_STATUS_VALUES = [
  'PENDING',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'FAILED',
  'RETURNED',
]

const SHIPPING_STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-800 border-gray-300',
  SHIPPED: 'bg-blue-100 text-blue-900 border-blue-300',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-900 border-purple-300',
  DELIVERED: 'bg-emerald-600 text-white border-emerald-700',
  FAILED: 'bg-red-200 text-red-900 border-red-400',
  RETURNED: 'bg-orange-100 text-orange-900 border-orange-300',
}

function ShippingStatusBadge({ status, label }: { status: string; label: string }) {
  const cls = SHIPPING_STATUS_BADGE[status] || 'bg-gray-100 text-gray-800 border-gray-300'
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  )
}

export function AdminShipping() {
  const { t, locale } = useT()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [editOrder, setEditOrder] = useState<Order | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // Edit form state
  const [company, setCompany] = useState('')
  const [tracking, setTracking] = useState('')
  const [shippingStatus, setShippingStatus] = useState('PENDING')
  const [notes, setNotes] = useState('')

  const shippingStatusOptions = SHIPPING_STATUS_VALUES.map((value) => ({
    value,
    label: t(`status.shipping.${value}`),
  }))

  const filterOptions = [
    { value: 'all', label: t('admin.shipping.filter.allStatuses') },
    ...shippingStatusOptions,
  ]

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/orders?${params.toString()}`)
      if (!res.ok) throw new Error(t('admin.shipping.loadFailed'))
      const data = await res.json()
      // Only orders that are or could be shipped (i.e. approved or beyond, OR has shipping record)
      const shipped = (data.orders || []).filter((o: Order) => {
        const inShippableState = ['APPROVED', 'PREPARING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED_DELIVERY', 'RETURNED'].includes(o.orderStatus)
        return inShippableState || !!o.shipping
      })
      setOrders(shipped)
    } catch (e: any) {
      toast.error(e.message || t('admin.shipping.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [search, t])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const inTransit = useMemo(
    () =>
      orders.filter((o) =>
        o.shipping && ['SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.shipping.shippingStatus)
      ).length,
    [orders]
  )
  const deliveredCount = useMemo(
    () =>
      orders.filter((o) => o.shipping?.shippingStatus === 'DELIVERED').length,
    [orders]
  )
  const failedCount = useMemo(
    () =>
      orders.filter((o) =>
        o.shipping && ['FAILED', 'RETURNED'].includes(o.shipping.shippingStatus)
      ).length,
    [orders]
  )

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (filter === 'all') return true
      return o.shipping?.shippingStatus === filter
    })
  }, [orders, filter])

  const openEdit = (order: Order) => {
    setEditOrder(order)
    setCompany(order.shipping?.shippingCompany || '')
    setTracking(order.shipping?.trackingNumber || '')
    setShippingStatus(order.shipping?.shippingStatus || 'PENDING')
    setNotes(order.shipping?.notes || '')
  }

  const closeEdit = () => {
    setEditOrder(null)
    setCompany('')
    setTracking('')
    setShippingStatus('PENDING')
    setNotes('')
  }

  const handleSaveEdit = async () => {
    if (!editOrder) return
    setSaving(true)
    try {
      // Map shipping status → order status if relevant
      const orderStatusMap: Record<string, string> = {
        SHIPPED: 'SHIPPED',
        OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
        DELIVERED: 'DELIVERED',
        FAILED: 'FAILED_DELIVERY',
        RETURNED: 'RETURNED',
      }
      const body: any = {
        shippingCompany: company.trim() || undefined,
        trackingNumber: tracking.trim() || undefined,
        shippingStatus,
        notes: notes.trim() || undefined,
      }
      if (orderStatusMap[shippingStatus]) {
        body.orderStatus = orderStatusMap[shippingStatus]
      }
      const res = await fetch(`/api/orders/${editOrder.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.shipping.updateFailed'))
      toast.success(t('admin.shipping.updated'))
      setOrders((prev) =>
        prev.map((o) => (o.id === editOrder.id ? { ...o, shipping: data.order.shipping, orderStatus: data.order.orderStatus } : o))
      )
      closeEdit()
    } catch (e: any) {
      toast.error(e.message || t('admin.shipping.updateFailed'))
    } finally {
      setSaving(false)
    }
  }

  const quickUpdate = async (order: Order, status: string) => {
    setUpdatingId(order.id)
    try {
      const orderStatusMap: Record<string, string> = {
        SHIPPED: 'SHIPPED',
        OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
        DELIVERED: 'DELIVERED',
        FAILED: 'FAILED_DELIVERY',
        RETURNED: 'RETURNED',
      }
      const body: any = { shippingStatus: status }
      if (orderStatusMap[status]) body.orderStatus = orderStatusMap[status]
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.shipping.statusUpdateFailed'))
      toast.success(t('admin.shipping.markedAs', { status: t(`status.shipping.${status}`) }))
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, shipping: data.order.shipping, orderStatus: data.order.orderStatus } : o))
      )
    } catch (e: any) {
      toast.error(e.message || t('admin.shipping.statusUpdateFailed'))
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.shipping.title')}
        description={t('admin.shipping.subtitle')}
        icon={Truck}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title={t('admin.kpi.totalShipments')} value={formatNumber(orders.length, locale)} icon={Package} />
        <KpiCard
          title={t('admin.kpi.inTransit')}
          value={formatNumber(inTransit, locale)}
          subtitle={t('admin.shipping.inTransitSub')}
          icon={Truck}
          variant="gold"
        />
        <KpiCard
          title={t('admin.kpi.delivered')}
          value={formatNumber(deliveredCount, locale)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title={t('admin.kpi.failedReturned')}
          value={formatNumber(failedCount, locale)}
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
                placeholder={t('admin.shipping.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t('admin.shipping.filter.allStatuses')} />
              </SelectTrigger>
              <SelectContent>
                {filterOptions.map((f) => (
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
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Truck}
              title={t('admin.shipping.empty')}
              description={t('admin.shipping.emptyDesc')}
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[130px]">{t('admin.shipping.col.orderNumber')}</TableHead>
                    <TableHead className="min-w-[180px]">{t('common.customer')}</TableHead>
                    <TableHead>{t('admin.shipping.col.destination')}</TableHead>
                    <TableHead>{t('admin.shipping.col.company')}</TableHead>
                    <TableHead className="min-w-[140px]">{t('admin.shipping.col.tracking')}</TableHead>
                    <TableHead>{t('admin.shipping.col.shippingStatus')}</TableHead>
                    <TableHead>{t('admin.shipping.col.orderStatus')}</TableHead>
                    <TableHead>{t('admin.shipping.col.shippedAt')}</TableHead>
                    <TableHead>{t('admin.shipping.col.deliveredAt')}</TableHead>
                    <TableHead className="text-end">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id} className="hover:bg-muted/40">
                      <TableCell>
                        <span dir="ltr" className="font-semibold text-sm font-mono">{o.orderNumber}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium truncate max-w-[160px]">{o.customerName}</span>
                          <span dir="ltr" className="text-xs text-muted-foreground">{o.customerPhone}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-start gap-1 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                          <span className="truncate max-w-[140px]">
                            {o.customerCity}, {o.customerGovernorate}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {o.shipping?.shippingCompany ? (
                          <span className="text-sm font-medium">{o.shipping.shippingCompany}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {o.shipping?.trackingNumber ? (
                          <span dir="ltr" className="font-mono text-xs">{o.shipping.trackingNumber}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <ShippingStatusBadge
                          status={o.shipping?.shippingStatus || 'PENDING'}
                          label={t(`status.shipping.${o.shipping?.shippingStatus || 'PENDING'}`)}
                        />
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={o.orderStatus} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {o.shipping?.shippedAt ? formatDate(o.shipping.shippedAt, locale) : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {o.shipping?.deliveredAt ? formatDate(o.shipping.deliveredAt, locale) : '—'}
                      </TableCell>
                      <TableCell className="text-end">
                        <div className="flex items-center justify-end gap-1">
                          {/* Quick actions */}
                          {(o.shipping?.shippingStatus === 'PENDING' ||
                            !o.shipping ||
                            o.shipping?.shippingStatus === undefined) && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-blue-700 hover:bg-blue-50"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'SHIPPED')}
                              title={t('admin.shipping.actions.shipTitle')}
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              {t('admin.shipping.actions.ship')}
                            </Button>
                          )}
                          {o.shipping?.shippingStatus === 'SHIPPED' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-purple-700 hover:bg-purple-50"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'OUT_FOR_DELIVERY')}
                              title={t('admin.shipping.actions.outTitle')}
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Truck className="h-3.5 w-3.5" />
                              )}
                              {t('admin.shipping.actions.out')}
                            </Button>
                          )}
                          {(o.shipping?.shippingStatus === 'OUT_FOR_DELIVERY' ||
                            o.shipping?.shippingStatus === 'SHIPPED') && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-emerald-700 hover:bg-emerald-50"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'DELIVERED')}
                              title={t('admin.shipping.actions.deliveredTitle')}
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <PackageCheck className="h-3.5 w-3.5" />
                              )}
                              {t('admin.shipping.actions.delivered')}
                            </Button>
                          )}
                          {['SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.shipping?.shippingStatus || '') && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-brand-red hover:bg-brand-red/5"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'FAILED')}
                              title={t('admin.shipping.actions.failTitle')}
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                              {t('admin.shipping.actions.fail')}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(o)}
                          >
                            <Eye className="h-3.5 w-3.5" /> {t('common.edit')}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editOrder} onOpenChange={(open) => !open && closeEdit()}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-brand-gold" />
              {t('admin.shipping.editShipping')}
              {editOrder && (
                <span dir="ltr" className="font-mono">— {editOrder.orderNumber}</span>
              )}
            </DialogTitle>
            <DialogDescription>
              {t('admin.shipping.editShippingDesc')}
            </DialogDescription>
          </DialogHeader>

          {editOrder && (
            <div className="space-y-4">
              {/* Customer recap */}
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">{t('admin.shipping.destination')}</span>
                </div>
                <p className="font-medium">{editOrder.customerName}</p>
                <p dir="ltr" className="text-xs text-muted-foreground">{editOrder.customerPhone}</p>
                <p className="text-xs text-muted-foreground">
                  {editOrder.customerAddress}, {editOrder.customerCity}, {editOrder.customerGovernorate}
                </p>
              </div>

              <div className="grid gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="company">{t('admin.shipping.fields.company')}</Label>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder={t('admin.shipping.fields.companyPlaceholder')}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="tracking">{t('admin.shipping.fields.tracking')}</Label>
                  <Input
                    id="tracking"
                    value={tracking}
                    onChange={(e) => setTracking(e.target.value)}
                    placeholder={t('admin.shipping.fields.trackingPlaceholder')}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="status">{t('admin.shipping.fields.status')}</Label>
                  <Select value={shippingStatus} onValueChange={setShippingStatus}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {shippingStatusOptions.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {t('admin.shipping.statusUpdateHint')}
                  </p>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="notes">{t('admin.shipping.fields.notes')}</Label>
                  <Textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t('admin.shipping.fields.notesPlaceholder')}
                  />
                </div>
              </div>

              {/* Show timestamps */}
              {(editOrder.shipping?.shippedAt || editOrder.shipping?.deliveredAt) && (
                <>
                  <Separator />
                  <div className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
                    {editOrder.shipping?.shippedAt && (
                      <div>
                        <p className="font-medium">{t('admin.shipping.shippedAt')}</p>
                        <p dir="ltr">{formatDateTime(editOrder.shipping.shippedAt, locale)}</p>
                      </div>
                    )}
                    {editOrder.shipping?.deliveredAt && (
                      <div>
                        <p className="font-medium">{t('admin.shipping.deliveredAt')}</p>
                        <p dir="ltr">{formatDateTime(editOrder.shipping.deliveredAt, locale)}</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeEdit} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={saving}
              className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('admin.shipping.saveChanges')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
