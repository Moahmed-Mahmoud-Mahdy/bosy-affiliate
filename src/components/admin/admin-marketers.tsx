'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { MarketerStatusBadge, OrderStatusBadge } from '@/components/shared/status-badges'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useT } from '@/hooks/use-t'
import { formatEGP, formatDate, formatDateTime } from '@/lib/status-config'
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Eye,
  Check,
  X,
  Loader2,
  UserCheck,
  UserX,
  Power,
  MapPin,
  Phone,
  Mail,
  Wallet,
  ShoppingCart,
  History,
} from 'lucide-react'

// ===== Types =====
interface Wallet {
  totalEarnings: number
  pendingEarnings: number
  availableBalance: number
  withdrawnAmount?: number
}

interface MarketerListItem {
  id: string
  name: string
  email: string
  phone: string | null
  governorate: string | null
  city: string | null
  address: string | null
  status: string
  createdAt: string
  wallet: Wallet | null
  totalOrders: number
  completedOrders: number
  cancelledOrders: number
}

interface OrderRef {
  id: string
  orderNumber?: string
  orderType: string
  orderStatus: string
  marketerProfit: number
  createdAt: string
  productName?: string | null
}

interface MarketerDetail extends MarketerListItem {
  updatedAt?: string
}

interface MarketerDetailResponse {
  marketer: MarketerDetail
  orders: OrderRef[]
}

// ===== Helpers =====
function getInitials(name: string): string {
  if (!name) return '?'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}

export function AdminMarketers() {
  const { t, locale } = useT()
  const [loading, setLoading] = useState(true)
  const [marketers, setMarketers] = useState<MarketerListItem[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  // Details dialog state
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [detailsMarketer, setDetailsMarketer] = useState<MarketerDetail | null>(null)
  const [detailsOrders, setDetailsOrders] = useState<OrderRef[]>([])

  // Confirm dialog state
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{ marketer: MarketerListItem; status: string; actionType: string } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  const STATUS_OPTIONS = useMemo(() => [
    { value: 'all', label: t('admin.marketers.filter.all') },
    { value: 'PENDING', label: t('admin.marketers.filter.pending') },
    { value: 'APPROVED', label: t('admin.marketers.filter.approved') },
    { value: 'ACTIVE', label: t('common.active') },
    { value: 'INACTIVE', label: t('admin.marketers.filter.inactive') },
    { value: 'REJECTED', label: t('admin.marketers.filter.rejected') },
  ], [t])

  const fetchMarketers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/marketers?${params.toString()}`)
      if (!res.ok) throw new Error(t('admin.marketers.loadFailed'))
      const data = await res.json()
      setMarketers(data.marketers ?? [])
    } catch (err) {
      toast.error(t('admin.marketers.loadFailed'))
      setMarketers([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search, t])

  useEffect(() => {
    fetchMarketers()
  }, [fetchMarketers])

  const handleSearchSubmit = () => {
    setSearch(searchInput.trim())
  }

  const openDetails = async (marketer: MarketerListItem) => {
    setDetailsOpen(true)
    setDetailsLoading(true)
    setDetailsMarketer(null)
    setDetailsOrders([])
    try {
      const res = await fetch(`/api/marketers/${marketer.id}`)
      if (!res.ok) throw new Error(t('admin.marketers.loadDetailsFailed'))
      const data: MarketerDetailResponse = await res.json()
      setDetailsMarketer(data.marketer)
      setDetailsOrders(data.orders ?? [])
    } catch {
      toast.error(t('admin.marketers.loadDetailsFailed'))
      setDetailsOpen(false)
    } finally {
      setDetailsLoading(false)
    }
  }

  const requestAction = (marketer: MarketerListItem, status: string, actionType: string) => {
    setConfirmAction({ marketer, status, actionType })
    setConfirmOpen(true)
  }

  const getActionLabel = (actionType: string) => {
    switch (actionType) {
      case 'approve':
        return t('admin.marketers.actions.approve')
      case 'reject':
        return t('admin.marketers.actions.reject')
      case 'activate':
        return t('admin.marketers.actions.activate')
      case 'deactivate':
        return t('admin.marketers.actions.deactivate')
      case 'reapprove':
        return t('admin.marketers.actions.reapprove')
      default:
        return actionType
    }
  }

  const getSuccessToastKey = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return t('admin.marketers.approved')
      case 'REJECTED':
        return t('admin.marketers.rejected')
      case 'ACTIVE':
        return t('admin.marketers.activated')
      case 'INACTIVE':
        return t('admin.marketers.deactivated')
      default:
        return t('admin.marketers.updateFailed')
    }
  }

  const confirmActionExecute = async () => {
    if (!confirmAction) return
    setActionLoading(true)
    try {
      const res = await fetch(`/api/marketers/${confirmAction.marketer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: confirmAction.status }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => null)
        throw new Error(err?.error || t('admin.marketers.updateFailed'))
      }
      toast.success(getSuccessToastKey(confirmAction.status))
      setConfirmOpen(false)
      setConfirmAction(null)
      // Refresh list (and details if open)
      await fetchMarketers()
      if (detailsMarketer?.id === confirmAction.marketer.id && detailsOpen) {
        openDetails(confirmAction.marketer)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('admin.marketers.updateFailed'))
    } finally {
      setActionLoading(false)
    }
  }

  // ===== KPI stats =====
  const stats = useMemo(() => {
    let total = 0
    let approvedActive = 0
    let pending = 0
    let rejected = 0
    for (const m of marketers) {
      total++
      if (m.status === 'APPROVED' || m.status === 'ACTIVE') approvedActive++
      if (m.status === 'PENDING') pending++
      if (m.status === 'REJECTED') rejected++
    }
    return { total, approvedActive, pending, rejected }
  }, [marketers])

  // ===== Render helpers =====
  const renderRowActions = (m: MarketerListItem) => {
    return (
      <div className="flex items-center justify-end gap-1.5">
        <Button
          size="sm"
          variant="ghost"
          className="h-8 px-2 text-primary hover:bg-primary/10"
          onClick={() => openDetails(m)}
          title={t('common.viewDetails')}
        >
          <Eye className="h-4 w-4" />
          <span className="sr-only">{t('common.view')}</span>
        </Button>

        {m.status === 'PENDING' && (
          <>
            <Button
              size="sm"
              className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
              onClick={() => requestAction(m, 'APPROVED', 'approve')}
            >
              <Check className="h-3.5 w-3.5" /> {t('admin.marketers.actions.approve')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-brand-red/40 px-3 text-brand-red hover:bg-brand-red/5"
              onClick={() => requestAction(m, 'REJECTED', 'reject')}
            >
              <X className="h-3.5 w-3.5" /> {t('admin.marketers.actions.reject')}
            </Button>
          </>
        )}

        {(m.status === 'APPROVED' || m.status === 'ACTIVE') && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 border-amber-400/60 px-3 text-amber-700 hover:bg-amber-50"
            onClick={() => requestAction(m, 'INACTIVE', 'deactivate')}
          >
            <Power className="h-3.5 w-3.5" /> {t('admin.marketers.actions.deactivate')}
          </Button>
        )}

        {m.status === 'INACTIVE' && (
          <Button
            size="sm"
            className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
            onClick={() => requestAction(m, 'ACTIVE', 'activate')}
          >
            <Power className="h-3.5 w-3.5" /> {t('admin.marketers.actions.activate')}
          </Button>
        )}

        {m.status === 'REJECTED' && (
          <Button
            size="sm"
            className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
            onClick={() => requestAction(m, 'APPROVED', 'reapprove')}
          >
            <UserCheck className="h-3.5 w-3.5" /> {t('admin.marketers.actions.reapprove')}
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.marketers.title')}
        description={t('admin.marketers.subtitle')}
        icon={Users}
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <KpiCard title={t('admin.kpi.totalMarketers')} value={stats.total} icon={Users} subtitle={t('admin.marketers.allRegistered')} />
            <KpiCard
              title={t('admin.marketers.approvedActive')}
              value={stats.approvedActive}
              icon={CheckCircle2}
              subtitle={t('admin.marketers.currentlyAble')}
            />
            <KpiCard
              title={t('admin.kpi.pendingReview')}
              value={stats.pending}
              icon={Clock}
              variant="gold"
              subtitle={t('admin.kpi.pendingMarketersSub')}
            />
            <KpiCard
              title={t('admin.kpi.rejected')}
              value={stats.rejected}
              icon={XCircle}
              variant="red"
              subtitle={t('admin.marketers.declinedApplications')}
            />
          </>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Label htmlFor="search-marketers" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                {t('common.search')}
              </Label>
              <div className="relative">
                <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search-marketers"
                  placeholder={t('admin.marketers.searchPlaceholder')}
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearchSubmit()
                  }}
                  className="ps-9"
                />
              </div>
            </div>
            <div className="w-full sm:w-56">
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">{t('common.status')}</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('admin.marketers.filter.all')} />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSearchSubmit} className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90">
                <Search className="h-4 w-4" /> {t('common.filter')}
              </Button>
              {(search || statusFilter !== 'all') && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setSearchInput('')
                    setStatusFilter('all')
                  }}
                >
                  {t('common.reset')}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Marketers Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : marketers.length === 0 ? (
            <EmptyState
              icon={Users}
              title={t('admin.marketers.noMarketers')}
              description={
                search || statusFilter !== 'all'
                  ? t('admin.marketers.noMarketersFiltered')
                  : t('admin.marketers.noMarketersYet')
              }
              action={
                search || statusFilter !== 'all' ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setSearchInput('')
                      setStatusFilter('all')
                    }}
                  >
                    {t('common.clearFilters')}
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow>
                    <TableHead>{t('admin.marketers.col.marketer')}</TableHead>
                    <TableHead className="hidden md:table-cell">{t('admin.marketers.col.phone')}</TableHead>
                    <TableHead className="hidden lg:table-cell">{t('admin.marketers.col.location')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="hidden sm:table-cell text-center">{t('admin.marketers.col.totalOrders')}</TableHead>
                    <TableHead className="hidden md:table-cell text-center">{t('admin.marketers.col.completed')}</TableHead>
                    <TableHead className="text-end">{t('admin.marketers.col.earnings')}</TableHead>
                    <TableHead className="hidden lg:table-cell text-end">{t('admin.marketers.col.available')}</TableHead>
                    <TableHead className="hidden xl:table-cell">{t('admin.marketers.col.joined')}</TableHead>
                    <TableHead className="text-end">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marketers.map((m) => (
                    <TableRow
                      key={m.id}
                      className={m.status === 'PENDING' ? 'bg-amber-50/50' : undefined}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-9 w-9 shrink-0 bg-primary/15">
                            <AvatarFallback className="bg-primary/15 text-xs font-semibold text-primary">
                              {getInitials(m.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{m.name}</p>
                            <p className="truncate text-xs text-muted-foreground" dir="ltr">{m.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm" dir="ltr">{m.phone || '—'}</span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {m.governorate || m.city ? (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {[m.city, m.governorate ? t('governorate.' + m.governorate) : null].filter(Boolean).join(', ')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <MarketerStatusBadge status={m.status} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-center">
                        <span className="font-medium">{m.totalOrders}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-center">
                        <span className="text-emerald-700">{m.completedOrders}</span>
                      </TableCell>
                      <TableCell className="text-end" dir="ltr">
                        <span className="font-medium">
                          {formatEGP(m.wallet?.totalEarnings ?? 0, locale)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-end" dir="ltr">
                        <span className="text-primary font-medium">
                          {formatEGP(m.wallet?.availableBalance ?? 0, locale)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-sm text-muted-foreground">
                        {formatDate(m.createdAt, locale)}
                      </TableCell>
                      <TableCell>{renderRowActions(m)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={(o) => setDetailsOpen(o)}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-10 w-10 bg-primary/15">
                <AvatarFallback className="bg-primary/15 text-sm font-semibold text-primary">
                  {detailsMarketer ? getInitials(detailsMarketer.name) : '…'}
                </AvatarFallback>
              </Avatar>
              <span>{detailsMarketer?.name ?? t('admin.marketers.loadingShort')}</span>
            </DialogTitle>
            <DialogDescription>
              {detailsMarketer
                ? t('admin.marketers.marketerDetailsJoined', { date: formatDate(detailsMarketer.createdAt, locale) })
                : t('admin.marketers.loadingDetails')}
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : detailsMarketer ? (
            <div className="space-y-4">
              {/* Status row */}
              <div className="flex flex-wrap items-center gap-2">
                <MarketerStatusBadge status={detailsMarketer.status} />
                {detailsMarketer.updatedAt && (
                  <span className="text-xs text-muted-foreground">
                    {t('admin.marketers.lastUpdated', { date: formatDateTime(detailsMarketer.updatedAt, locale) })}
                  </span>
                )}
              </div>

              {/* Contact info */}
              <Card>
                <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{t('common.email')}</p>
                      <p className="truncate text-sm" dir="ltr">{detailsMarketer.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{t('common.phone')}</p>
                      <p className="text-sm" dir="ltr">{detailsMarketer.phone || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{t('admin.marketers.col.location')}</p>
                      <p className="text-sm">
                        {[detailsMarketer.city, detailsMarketer.governorate ? t('governorate.' + detailsMarketer.governorate) : null].filter(Boolean).join(', ') || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">{t('admin.orders.fields.address')}</p>
                      <p className="text-sm">{detailsMarketer.address || '—'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Wallet breakdown */}
              <Card className="border-primary/30 bg-primary/5">
                <CardContent className="p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-semibold">{t('admin.marketers.walletBreakdown')}</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted-foreground">{t('wallet.totalEarnings')}</p>
                      <p className="text-sm font-semibold" dir="ltr">{formatEGP(detailsMarketer.wallet?.totalEarnings ?? 0, locale)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('admin.marketers.pendingShort')}</p>
                      <p className="text-sm font-semibold text-amber-700" dir="ltr">{formatEGP(detailsMarketer.wallet?.pendingEarnings ?? 0, locale)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('admin.marketers.availableShort')}</p>
                      <p className="text-sm font-semibold text-emerald-700" dir="ltr">{formatEGP(detailsMarketer.wallet?.availableBalance ?? 0, locale)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{t('admin.marketers.withdrawnShort')}</p>
                      <p className="text-sm font-semibold" dir="ltr">{formatEGP(detailsMarketer.wallet?.withdrawnAmount ?? 0, locale)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Orders list */}
              <Card>
                <CardContent className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                      <h3 className="text-sm font-semibold">{t('admin.marketers.details.orders')}</h3>
                    </div>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {detailsOrders.length} {t('common.total').toLowerCase()}
                    </Badge>
                  </div>

                  {detailsOrders.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      {t('admin.marketers.noOrdersYet')}
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto rounded-md border">
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-muted/50">
                          <TableRow>
                            <TableHead className="text-xs">{t('admin.orders.col.orderNumber')}</TableHead>
                            <TableHead className="text-xs">{t('common.type')}</TableHead>
                            <TableHead className="text-xs">{t('common.status')}</TableHead>
                            <TableHead className="text-xs text-end">{t('common.profit')}</TableHead>
                            <TableHead className="text-xs">{t('common.date')}</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailsOrders.map((o) => (
                            <TableRow key={o.id}>
                              <TableCell className="font-mono text-xs" dir="ltr">
                                #{o.orderNumber || o.id.slice(-6).toUpperCase()}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-xs">
                                  {t('orderType.' + o.orderType + '.short')}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <OrderStatusBadge status={o.orderStatus} />
                              </TableCell>
                              <TableCell className="text-end text-sm font-medium text-emerald-700" dir="ltr">
                                {formatEGP(o.marketerProfit ?? 0, locale)}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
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

              {/* Action footer */}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => setDetailsOpen(false)}>
                  {t('common.close')}
                </Button>
                {detailsMarketer.status === 'PENDING' && (
                  <>
                    <Button
                      variant="outline"
                      className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      onClick={() => {
                        setDetailsOpen(false)
                        requestAction(detailsMarketer, 'REJECTED', 'reject')
                      }}
                    >
                      <UserX className="h-4 w-4" /> {t('admin.marketers.actions.reject')}
                    </Button>
                    <Button
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={() => {
                        setDetailsOpen(false)
                        requestAction(detailsMarketer, 'APPROVED', 'approve')
                      }}
                    >
                      <UserCheck className="h-4 w-4" /> {t('admin.marketers.approveMarketer')}
                    </Button>
                  </>
                )}
                {(detailsMarketer.status === 'APPROVED' || detailsMarketer.status === 'ACTIVE') && (
                  <Button
                    variant="outline"
                    className="border-amber-400/60 text-amber-700 hover:bg-amber-50"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'INACTIVE', 'deactivate')
                    }}
                  >
                    <Power className="h-4 w-4" /> {t('admin.marketers.actions.deactivate')}
                  </Button>
                )}
                {detailsMarketer.status === 'INACTIVE' && (
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'ACTIVE', 'activate')
                    }}
                  >
                    <Power className="h-4 w-4" /> {t('admin.marketers.actions.activate')}
                  </Button>
                )}
                {detailsMarketer.status === 'REJECTED' && (
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'APPROVED', 'reapprove')
                    }}
                  >
                    <UserCheck className="h-4 w-4" /> {t('admin.marketers.actions.reapprove')}
                  </Button>
                )}
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={(o) => {
        if (!actionLoading) setConfirmOpen(o)
      }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              {confirmAction?.status === 'REJECTED' && <XCircle className="h-5 w-5 text-brand-red" />}
              {confirmAction?.status === 'APPROVED' && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
              {confirmAction?.status === 'ACTIVE' && <Power className="h-5 w-5 text-emerald-600" />}
              {confirmAction?.status === 'INACTIVE' && <Power className="h-5 w-5 text-amber-600" />}
              {confirmAction && t('admin.marketers.confirmVerb', { verb: getActionLabel(confirmAction.actionType) })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction && (
                <>
                  {t('admin.marketers.confirmActionQuestion', {
                    verb: getActionLabel(confirmAction.actionType).toLowerCase(),
                    name: confirmAction.marketer.name,
                  })}
                  {confirmAction.status === 'REJECTED' && (
                    <span className="mt-2 block text-brand-red">
                      {t('admin.marketers.rejectNotice')}
                    </span>
                  )}
                  {confirmAction.status === 'APPROVED' && (
                    <span className="mt-2 block text-emerald-700">
                      {t('admin.marketers.approveNotice')}
                    </span>
                  )}
                  {confirmAction.status === 'INACTIVE' && (
                    <span className="mt-2 block text-amber-700">
                      {t('admin.marketers.deactivateNotice')}
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                confirmActionExecute()
              }}
              disabled={actionLoading}
              className={
                confirmAction?.status === 'REJECTED'
                  ? 'bg-brand-red text-white hover:bg-brand-red/90'
                  : confirmAction?.status === 'INACTIVE'
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }
            >
              {actionLoading ? (
                <>
                  <Loader2 className="me-2 h-4 w-4 animate-spin" /> {t('common.processing')}
                </>
              ) : (
                <>{confirmAction && t('admin.marketers.confirmVerb', { verb: getActionLabel(confirmAction.actionType) })}</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
