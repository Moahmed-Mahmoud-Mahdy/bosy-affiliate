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

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'PENDING', label: 'Pending Review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'REJECTED', label: 'Rejected' },
]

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

function statusVariant(status: string): 'default' | 'gold' | 'success' | 'outline' {
  if (status === 'APPROVED' || status === 'ACTIVE') return 'success'
  if (status === 'PENDING') return 'gold'
  if (status === 'REJECTED' || status === 'INACTIVE') return 'default'
  return 'outline'
}

export function AdminMarketers() {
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
  const [confirmAction, setConfirmAction] = useState<{ marketer: MarketerListItem; status: string; verb: string } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchMarketers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter)
      if (search) params.set('search', search)
      const res = await fetch(`/api/marketers?${params.toString()}`)
      if (!res.ok) throw new Error('Failed to load marketers')
      const data = await res.json()
      setMarketers(data.marketers ?? [])
    } catch (err) {
      toast.error('Failed to load marketers')
      setMarketers([])
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search])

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
      if (!res.ok) throw new Error('Failed to load details')
      const data: MarketerDetailResponse = await res.json()
      setDetailsMarketer(data.marketer)
      setDetailsOrders(data.orders ?? [])
    } catch {
      toast.error('Failed to load marketer details')
      setDetailsOpen(false)
    } finally {
      setDetailsLoading(false)
    }
  }

  const requestAction = (marketer: MarketerListItem, status: string, verb: string) => {
    setConfirmAction({ marketer, status, verb })
    setConfirmOpen(true)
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
        throw new Error(err?.error || 'Failed to update marketer')
      }
      toast.success(`${confirmAction.marketer.name} ${confirmAction.verb.toLowerCase()} successfully`)
      setConfirmOpen(false)
      setConfirmAction(null)
      // Refresh list (and details if open)
      await fetchMarketers()
      if (detailsMarketer?.id === confirmAction.marketer.id && detailsOpen) {
        openDetails(confirmAction.marketer)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update marketer')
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
          title="View details"
        >
          <Eye className="h-4 w-4" />
          <span className="sr-only">View</span>
        </Button>

        {m.status === 'PENDING' && (
          <>
            <Button
              size="sm"
              className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
              onClick={() => requestAction(m, 'APPROVED', 'approved')}
            >
              <Check className="h-3.5 w-3.5" /> Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-8 border-brand-red/40 px-3 text-brand-red hover:bg-brand-red/5"
              onClick={() => requestAction(m, 'REJECTED', 'rejected')}
            >
              <X className="h-3.5 w-3.5" /> Reject
            </Button>
          </>
        )}

        {(m.status === 'APPROVED' || m.status === 'ACTIVE') && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 border-amber-400/60 px-3 text-amber-700 hover:bg-amber-50"
            onClick={() => requestAction(m, 'INACTIVE', 'deactivated')}
          >
            <Power className="h-3.5 w-3.5" /> Deactivate
          </Button>
        )}

        {m.status === 'INACTIVE' && (
          <Button
            size="sm"
            className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
            onClick={() => requestAction(m, 'ACTIVE', 'activated')}
          >
            <Power className="h-3.5 w-3.5" /> Activate
          </Button>
        )}

        {m.status === 'REJECTED' && (
          <Button
            size="sm"
            className="h-8 bg-emerald-600 px-3 text-white hover:bg-emerald-700"
            onClick={() => requestAction(m, 'APPROVED', 're-approved')}
          >
            <UserCheck className="h-3.5 w-3.5" /> Re-approve
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketers"
        description="Manage affiliate marketers, review applications, and control account status."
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
            <KpiCard title="Total Marketers" value={stats.total} icon={Users} subtitle="All registered" />
            <KpiCard
              title="Approved / Active"
              value={stats.approvedActive}
              icon={CheckCircle2}
              subtitle="Currently able to sell"
            />
            <KpiCard
              title="Pending Review"
              value={stats.pending}
              icon={Clock}
              variant="gold"
              subtitle="Awaiting approval"
            />
            <KpiCard
              title="Rejected"
              value={stats.rejected}
              icon={XCircle}
              variant="red"
              subtitle="Declined applications"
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
                Search
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="search-marketers"
                  placeholder="Name, email or phone…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSearchSubmit()
                  }}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-full sm:w-56">
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All statuses" />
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
                <Search className="h-4 w-4" /> Filter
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
                  Reset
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
              title="No marketers found"
              description={
                search || statusFilter !== 'all'
                  ? 'No marketers match your current filters. Try adjusting your search.'
                  : 'There are no registered marketers yet.'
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
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 z-10 bg-card">
                  <TableRow>
                    <TableHead>Marketer</TableHead>
                    <TableHead className="hidden md:table-cell">Phone</TableHead>
                    <TableHead className="hidden lg:table-cell">Location</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden sm:table-cell text-center">Orders</TableHead>
                    <TableHead className="hidden md:table-cell text-center">Completed</TableHead>
                    <TableHead className="text-right">Earnings</TableHead>
                    <TableHead className="hidden lg:table-cell text-right">Available</TableHead>
                    <TableHead className="hidden xl:table-cell">Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                            <p className="truncate text-xs text-muted-foreground">{m.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <span className="text-sm">{m.phone || '—'}</span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {m.governorate || m.city ? (
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {[m.city, m.governorate].filter(Boolean).join(', ')}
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
                      <TableCell className="text-right">
                        <span className="font-medium">
                          {formatEGP(m.wallet?.totalEarnings ?? 0)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-right">
                        <span className="text-primary font-medium">
                          {formatEGP(m.wallet?.availableBalance ?? 0)}
                        </span>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-sm text-muted-foreground">
                        {formatDate(m.createdAt)}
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
              <span>{detailsMarketer?.name ?? 'Loading…'}</span>
            </DialogTitle>
            <DialogDescription>
              {detailsMarketer ? `Marketer details · Joined ${formatDate(detailsMarketer.createdAt)}` : 'Loading marketer details…'}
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
                    Last updated {formatDateTime(detailsMarketer.updatedAt)}
                  </span>
                )}
              </div>

              {/* Contact info */}
              <Card>
                <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">Email</p>
                      <p className="truncate text-sm">{detailsMarketer.email}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Phone</p>
                      <p className="text-sm">{detailsMarketer.phone || '—'}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Location</p>
                      <p className="text-sm">
                        {[detailsMarketer.city, detailsMarketer.governorate].filter(Boolean).join(', ') || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted-foreground">Address</p>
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
                    <h3 className="text-sm font-semibold">Wallet Breakdown</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-muted-foreground">Total Earnings</p>
                      <p className="text-sm font-semibold">{formatEGP(detailsMarketer.wallet?.totalEarnings ?? 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Pending</p>
                      <p className="text-sm font-semibold text-amber-700">{formatEGP(detailsMarketer.wallet?.pendingEarnings ?? 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Available</p>
                      <p className="text-sm font-semibold text-emerald-700">{formatEGP(detailsMarketer.wallet?.availableBalance ?? 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Withdrawn</p>
                      <p className="text-sm font-semibold">{formatEGP(detailsMarketer.wallet?.withdrawnAmount ?? 0)}</p>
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
                      <h3 className="text-sm font-semibold">Orders</h3>
                    </div>
                    <Badge variant="secondary" className="font-mono text-xs">
                      {detailsOrders.length} total
                    </Badge>
                  </div>

                  {detailsOrders.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                      This marketer has no orders yet.
                    </p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto rounded-md border">
                      <Table>
                        <TableHeader className="sticky top-0 z-10 bg-muted/50">
                          <TableRow>
                            <TableHead className="text-xs">Order #</TableHead>
                            <TableHead className="text-xs">Type</TableHead>
                            <TableHead className="text-xs">Status</TableHead>
                            <TableHead className="text-xs text-right">Profit</TableHead>
                            <TableHead className="text-xs">Date</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {detailsOrders.map((o) => (
                            <TableRow key={o.id}>
                              <TableCell className="font-mono text-xs">
                                #{o.orderNumber || o.id.slice(-6).toUpperCase()}
                              </TableCell>
                              <TableCell>
                                <Badge variant="outline" className="text-xs">
                                  {o.orderType === 'COMMISSION' ? 'COMM' : 'PROD'}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <OrderStatusBadge status={o.orderStatus} />
                              </TableCell>
                              <TableCell className="text-right text-sm font-medium text-emerald-700">
                                {formatEGP(o.marketerProfit ?? 0)}
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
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

              {/* Action footer */}
              <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
                <Button variant="outline" onClick={() => setDetailsOpen(false)}>
                  Close
                </Button>
                {detailsMarketer.status === 'PENDING' && (
                  <>
                    <Button
                      variant="outline"
                      className="border-brand-red/40 text-brand-red hover:bg-brand-red/5"
                      onClick={() => {
                        setDetailsOpen(false)
                        requestAction(detailsMarketer, 'REJECTED', 'rejected')
                      }}
                    >
                      <UserX className="h-4 w-4" /> Reject
                    </Button>
                    <Button
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={() => {
                        setDetailsOpen(false)
                        requestAction(detailsMarketer, 'APPROVED', 'approved')
                      }}
                    >
                      <UserCheck className="h-4 w-4" /> Approve Marketer
                    </Button>
                  </>
                )}
                {(detailsMarketer.status === 'APPROVED' || detailsMarketer.status === 'ACTIVE') && (
                  <Button
                    variant="outline"
                    className="border-amber-400/60 text-amber-700 hover:bg-amber-50"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'INACTIVE', 'deactivated')
                    }}
                  >
                    <Power className="h-4 w-4" /> Deactivate
                  </Button>
                )}
                {detailsMarketer.status === 'INACTIVE' && (
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'ACTIVE', 'activated')
                    }}
                  >
                    <Power className="h-4 w-4" /> Activate
                  </Button>
                )}
                {detailsMarketer.status === 'REJECTED' && (
                  <Button
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() => {
                      setDetailsOpen(false)
                      requestAction(detailsMarketer, 'APPROVED', 're-approved')
                    }}
                  >
                    <UserCheck className="h-4 w-4" /> Re-approve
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
              Confirm {confirmAction?.verb}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmAction && (
                <>
                  Are you sure you want to <strong className="text-foreground">{confirmAction.verb.toLowerCase()}</strong>{' '}
                  <strong className="text-foreground">{confirmAction.marketer.name}</strong>?
                  {confirmAction.status === 'REJECTED' && (
                    <span className="mt-2 block text-brand-red">
                      The marketer will be notified that their application was rejected.
                    </span>
                  )}
                  {confirmAction.status === 'APPROVED' && (
                    <span className="mt-2 block text-emerald-700">
                      The marketer will be notified and can start creating orders immediately.
                    </span>
                  )}
                  {confirmAction.status === 'INACTIVE' && (
                    <span className="mt-2 block text-amber-700">
                      The marketer will not be able to log in or create new orders until reactivated.
                    </span>
                  )}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>Cancel</AlertDialogCancel>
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing…
                </>
              ) : (
                <>Confirm {confirmAction?.verb}</>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
