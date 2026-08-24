'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/shared/status-badges'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { formatEGP, formatNumber, formatDate } from '@/lib/status-config'
import {
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  Eye,
  Package,
  FileText,
  ShoppingBag,
  Plus,
  TrendingUp,
} from 'lucide-react'

// ===== Types =====
interface ProductRef {
  id: string
  name: string
  images: string
}

interface Order {
  id: string
  orderNumber: string
  type: string
  customerName: string
  customerPhone: string
  productId: string | null
  basePrice: number | null
  sellingPrice: number
  marketerProfit: number
  requestedProduct: string | null
  actualCost: number | null
  orderStatus: string
  paymentStatus: string
  createdAt: string
  product: ProductRef | null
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

const TAB_FILTERS: Record<string, string | null> = {
  all: null,
  pending: 'PENDING',
  approved: 'APPROVED',
  shipped: 'SHIPPED',
  delivered: 'DELIVERED',
  cancelled: 'CANCELLED',
}

export function MyOrders() {
  const { t, locale } = useT()
  const { setView } = useUIStore()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('all')
  const [search, setSearch] = useState('')

  const loadOrders = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search.trim()) params.set('search', search.trim())
      const res = await fetch(`/api/orders?${params.toString()}`)
      if (!res.ok) throw new Error(t('myOrders.title'))
      const data = await res.json()
      setOrders(data.orders || [])
    } catch (e: any) {
      toast.error(e.message || t('myOrders.title'))
    } finally {
      setLoading(false)
    }
  }, [search, t])

  useEffect(() => {
    loadOrders()
  }, [loadOrders])

  const pendingCount = useMemo(() => orders.filter((o) => o.orderStatus === 'PENDING').length, [orders])
  const completedCount = useMemo(() => orders.filter((o) => o.orderStatus === 'DELIVERED').length, [orders])
  const cancelledCount = useMemo(
    () => orders.filter((o) => ['CANCELLED', 'REJECTED'].includes(o.orderStatus)).length,
    [orders]
  )

  const filtered = useMemo(() => {
    const statusFilter = TAB_FILTERS[tab]
    return orders.filter((o) => {
      if (statusFilter === 'PENDING') {
        // Pending tab includes both PENDING and APPROVED (in-progress)
        return ['PENDING', 'APPROVED'].includes(o.orderStatus)
      }
      if (statusFilter === 'shipped') {
        return ['PREPARING', 'SHIPPED', 'OUT_FOR_DELIVERY'].includes(o.orderStatus)
      }
      if (statusFilter === 'cancelled') {
        return ['CANCELLED', 'REJECTED', 'RETURNED', 'FAILED_DELIVERY'].includes(o.orderStatus)
      }
      if (statusFilter && o.orderStatus !== statusFilter) return false
      return true
    })
  }, [orders, tab])

  const goToOrder = (order: Order) => {
    setView('order-details', { orderId: order.id })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('myOrders.title')}
        description={t('myOrders.subtitle')}
        icon={ClipboardList}
        action={
          <Button
            onClick={() => setView('marketplace')}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> {t('myOrders.newOrder')}
          </Button>
        }
      />

      {/* KPIs */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title={t('marketer.dashboard.totalOrders')} value={formatNumber(orders.length, locale)} icon={ClipboardList} />
        <KpiCard
          title={t('marketer.dashboard.pendingKpi')}
          value={formatNumber(pendingCount, locale)}
          subtitle={t('myOrders.awaitingApproval')}
          icon={Clock}
          variant="gold"
        />
        <KpiCard
          title={t('marketer.dashboard.completedKpi')}
          value={formatNumber(completedCount, locale)}
          icon={CheckCircle2}
          variant="dark"
        />
        <KpiCard
          title={t('marketer.dashboard.cancelledKpi')}
          value={formatNumber(cancelledCount, locale)}
          icon={XCircle}
          variant="red"
        />
      </div>

      {/* Filter tabs + search */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full sm:w-auto flex-wrap h-auto">
              <TabsTrigger value="all">{t('myOrders.tabs.all')}</TabsTrigger>
              <TabsTrigger value="pending">{t('myOrders.tabs.pending')}</TabsTrigger>
              <TabsTrigger value="approved">{t('myOrders.tabs.approved')}</TabsTrigger>
              <TabsTrigger value="shipped">{t('myOrders.tabs.shipped')}</TabsTrigger>
              <TabsTrigger value="delivered">{t('myOrders.tabs.delivered')}</TabsTrigger>
              <TabsTrigger value="cancelled">{t('myOrders.tabs.cancelled')}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('myOrders.searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ps-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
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
              icon={ShoppingBag}
              title={orders.length === 0 ? t('myOrders.empty') : t('myOrders.noMatch')}
              description={
                orders.length === 0
                  ? t('myOrders.noOrdersDescAlt')
                  : t('myOrders.noMatchDesc')
              }
              action={
                orders.length === 0 ? (
                  <Button
                    onClick={() => setView('marketplace')}
                    className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                  >
                    <ShoppingBag className="h-4 w-4" /> {t('myOrders.browseMarketplace')}
                  </Button>
                ) : (
                  <Button variant="outline" onClick={() => { setTab('all'); setSearch('') }}>
                    {t('common.clearFilters')}
                  </Button>
                )
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[150px]">{t('myOrders.col.orderNum')}</TableHead>
                    <TableHead>{t('myOrders.col.type')}</TableHead>
                    <TableHead className="min-w-[200px]">{t('myOrders.col.productRequest')}</TableHead>
                    <TableHead className="min-w-[160px]">{t('myOrders.col.customer')}</TableHead>
                    <TableHead className="text-end">{t('myOrders.col.selling')}</TableHead>
                    <TableHead className="text-end">{t('myOrders.col.profit')}</TableHead>
                    <TableHead>{t('myOrders.col.status')}</TableHead>
                    <TableHead>{t('myOrders.col.payment')}</TableHead>
                    <TableHead>{t('myOrders.col.date')}</TableHead>
                    <TableHead className="text-end">{t('myOrders.col.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((o) => {
                    const images = parseImages(o.product?.images)
                    const isPending = o.orderStatus === 'PENDING'
                    const isRejected = o.orderStatus === 'REJECTED'
                    return (
                      <TableRow
                        key={o.id}
                        className={`cursor-pointer transition-colors ${
                          isPending
                            ? 'bg-amber-50/60 hover:bg-amber-100/60'
                            : isRejected
                            ? 'bg-red-50/40 hover:bg-red-100/40'
                            : 'hover:bg-muted/40'
                        }`}
                        onClick={() => goToOrder(o)}
                      >
                        <TableCell>
                          <span className="font-semibold text-sm font-mono" dir="ltr">{o.orderNumber}</span>
                        </TableCell>
                        <TableCell>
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
                                <FileText className="h-3 w-3 me-0.5" /> {t('orderType.COMMISSION.short')}
                              </>
                            ) : (
                              <>
                                <Package className="h-3 w-3 me-0.5" /> {t('orderType.PRODUCT.short')}
                              </>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {o.type === 'COMMISSION' ? (
                            <span className="text-sm truncate block max-w-[200px]">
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
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-medium truncate max-w-[150px]">{o.customerName}</span>
                            <span className="text-xs text-muted-foreground" dir="ltr">{o.customerPhone}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-end font-medium" dir="ltr">{formatEGP(o.sellingPrice, locale)}</TableCell>
                        <TableCell className="text-end">
                          {o.type === 'COMMISSION' && o.actualCost == null ? (
                            <span className="text-xs text-muted-foreground">{t('myOrders.pendingProfit')}</span>
                          ) : (
                            <span className="font-semibold text-emerald-700 flex items-center justify-end gap-0.5">
                              <TrendingUp className="h-3 w-3" />
                              <span dir="ltr">{formatEGP(o.marketerProfit, locale)}</span>
                            </span>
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
                              goToOrder(o)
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
    </div>
  )
}
