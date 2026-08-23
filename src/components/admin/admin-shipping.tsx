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

const SHIPPING_STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'SHIPPED', label: 'Shipped' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'RETURNED', label: 'Returned' },
]

const FILTER_OPTIONS = [
  { value: 'all', label: 'All shipping statuses' },
  ...SHIPPING_STATUS_OPTIONS,
]

const SHIPPING_STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-gray-100 text-gray-800 border-gray-300',
  SHIPPED: 'bg-blue-100 text-blue-900 border-blue-300',
  OUT_FOR_DELIVERY: 'bg-purple-100 text-purple-900 border-purple-300',
  DELIVERED: 'bg-emerald-600 text-white border-emerald-700',
  FAILED: 'bg-red-200 text-red-900 border-red-400',
  RETURNED: 'bg-orange-100 text-orange-900 border-orange-300',
}

function ShippingStatusBadge({ status }: { status: string }) {
  const cls = SHIPPING_STATUS_BADGE[status] || 'bg-gray-100 text-gray-800 border-gray-300'
  const label = SHIPPING_STATUS_OPTIONS.find((s) => s.value === status)?.label || status
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  )
}

export function AdminShipping() {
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

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/orders?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load orders')
      const data = await res.json()
      // Only orders that are or could be shipped (i.e. approved or beyond, OR has shipping record)
      const shipped = (data.orders || []).filter((o: Order) => {
        const inShippableState = ['APPROVED', 'PREPARING', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED_DELIVERY', 'RETURNED'].includes(o.orderStatus)
        return inShippableState || !!o.shipping
      })
      setOrders(shipped)
    } catch (e: any) {
      toast.error(e.message || 'Failed to load shipping data')
    } finally {
      setLoading(false)
    }
  }, [search])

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
      if (!res.ok) throw new Error(data.error || 'Failed to update shipping')
      toast.success('Shipping information updated')
      setOrders((prev) =>
        prev.map((o) => (o.id === editOrder.id ? { ...o, shipping: data.order.shipping, orderStatus: data.order.orderStatus } : o))
      )
      closeEdit()
    } catch (e: any) {
      toast.error(e.message || 'Failed to update shipping')
    } finally {
      setSaving(false)
    }
  }

  const quickUpdate = async (order: Order, shippingStatus: string) => {
    setUpdatingId(order.id)
    try {
      const orderStatusMap: Record<string, string> = {
        SHIPPED: 'SHIPPED',
        OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
        DELIVERED: 'DELIVERED',
        FAILED: 'FAILED_DELIVERY',
        RETURNED: 'RETURNED',
      }
      const body: any = { shippingStatus }
      if (orderStatusMap[shippingStatus]) body.orderStatus = orderStatusMap[shippingStatus]
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to update status')
      toast.success(`Marked as ${shippingStatus}`)
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, shipping: data.order.shipping, orderStatus: data.order.orderStatus } : o))
      )
    } catch (e: any) {
      toast.error(e.message || 'Failed to update status')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Shipping"
        description="Track shipments, manage couriers and update delivery status"
        icon={Truck}
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Total Shipments" value={formatNumber(orders.length)} icon={Package} />
        <KpiCard
          title="In Transit"
          value={formatNumber(inTransit)}
          subtitle="Shipped + Out for delivery"
          icon={Truck}
          variant="gold"
        />
        <KpiCard
          title="Delivered"
          value={formatNumber(deliveredCount)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title="Failed / Returned"
          value={formatNumber(failedCount)}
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
                placeholder="Search by order # or customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="All shipping statuses" />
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
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No shipments found"
              description="No orders match your shipping filter. Approved orders will appear here for shipping."
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[130px]">Order #</TableHead>
                    <TableHead className="min-w-[180px]">Customer</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead className="min-w-[140px]">Tracking #</TableHead>
                    <TableHead>Shipping Status</TableHead>
                    <TableHead>Order Status</TableHead>
                    <TableHead>Shipped</TableHead>
                    <TableHead>Delivered</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => (
                    <TableRow key={o.id} className="hover:bg-muted/40">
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
                          <span className="font-mono text-xs">{o.shipping.trackingNumber}</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <ShippingStatusBadge status={o.shipping?.shippingStatus || 'PENDING'} />
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={o.orderStatus} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {o.shipping?.shippedAt ? formatDate(o.shipping.shippedAt) : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {o.shipping?.deliveredAt ? formatDate(o.shipping.deliveredAt) : '—'}
                      </TableCell>
                      <TableCell className="text-right">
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
                              title="Mark shipped"
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Send className="h-3.5 w-3.5" />
                              )}
                              Ship
                            </Button>
                          )}
                          {o.shipping?.shippingStatus === 'SHIPPED' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-purple-700 hover:bg-purple-50"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'OUT_FOR_DELIVERY')}
                              title="Out for delivery"
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Truck className="h-3.5 w-3.5" />
                              )}
                              Out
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
                              title="Mark delivered"
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <PackageCheck className="h-3.5 w-3.5" />
                              )}
                              Delivered
                            </Button>
                          )}
                          {['SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.shipping?.shippingStatus || '') && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-brand-red hover:bg-brand-red/5"
                              disabled={updatingId === o.id}
                              onClick={() => quickUpdate(o, 'FAILED')}
                              title="Failed delivery"
                            >
                              {updatingId === o.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <AlertTriangle className="h-3.5 w-3.5" />
                              )}
                              Fail
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEdit(o)}
                          >
                            <Eye className="h-3.5 w-3.5" /> Edit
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
              Edit Shipping — {editOrder?.orderNumber}
            </DialogTitle>
            <DialogDescription>
              Update shipping company, tracking number, and delivery status.
            </DialogDescription>
          </DialogHeader>

          {editOrder && (
            <div className="space-y-4">
              {/* Customer recap */}
              <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                <div className="flex items-center gap-2 mb-1">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-muted-foreground">Destination</span>
                </div>
                <p className="font-medium">{editOrder.customerName}</p>
                <p className="text-xs text-muted-foreground">{editOrder.customerPhone}</p>
                <p className="text-xs text-muted-foreground">
                  {editOrder.customerAddress}, {editOrder.customerCity}, {editOrder.customerGovernorate}
                </p>
              </div>

              <div className="grid gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="company">Shipping company</Label>
                  <Input
                    id="company"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="e.g. Aramex, DHL, Bosta..."
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="tracking">Tracking number</Label>
                  <Input
                    id="tracking"
                    value={tracking}
                    onChange={(e) => setTracking(e.target.value)}
                    placeholder="Tracking number provided by the courier"
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="status">Shipping status</Label>
                  <Select value={shippingStatus} onValueChange={setShippingStatus}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SHIPPING_STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Updating to &quot;Shipped&quot; / &quot;Out for Delivery&quot; / &quot;Delivered&quot; / &quot;Failed&quot; / &quot;Returned&quot;
                    will also update the order status accordingly.
                  </p>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Internal notes about this shipment..."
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
                        <p className="font-medium">Shipped at</p>
                        <p>{formatDateTime(editOrder.shipping.shippedAt)}</p>
                      </div>
                    )}
                    {editOrder.shipping?.deliveredAt && (
                      <div>
                        <p className="font-medium">Delivered at</p>
                        <p>{formatDateTime(editOrder.shipping.deliveredAt)}</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeEdit} disabled={saving}>
              Cancel
            </Button>
            <Button
              onClick={handleSaveEdit}
              disabled={saving}
              className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
