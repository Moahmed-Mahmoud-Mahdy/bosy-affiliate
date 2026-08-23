'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { formatDateTime } from '@/lib/status-config'
import {
  Bell,
  DollarSign,
  UserPlus,
  Settings,
  CheckCheck,
  Loader2,
  BellOff,
  Mail,
} from 'lucide-react'

// ===== Types =====
interface NotificationItem {
  id: string
  title: string
  message: string
  type: string // ORDER_STATUS | EARNING | SYSTEM | REGISTRATION
  read: boolean
  relatedEntityType?: string | null
  relatedEntityId?: string | null
  createdAt: string
}

interface NotificationsResponse {
  notifications: NotificationItem[]
  unreadCount: number
}

const TYPE_CONFIG: Record<
  string,
  { icon: typeof Bell; color: string; bg: string; label: string }
> = {
  ORDER_STATUS: {
    icon: Bell,
    color: 'text-primary',
    bg: 'bg-primary/10',
    label: 'Order',
  },
  EARNING: {
    icon: DollarSign,
    color: 'text-emerald-700',
    bg: 'bg-emerald-100',
    label: 'Earning',
  },
  REGISTRATION: {
    icon: UserPlus,
    color: 'text-blue-700',
    bg: 'bg-blue-100',
    label: 'Account',
  },
  SYSTEM: {
    icon: Settings,
    color: 'text-muted-foreground',
    bg: 'bg-muted',
    label: 'System',
  },
}

const TYPE_FILTER_OPTIONS = [
  { value: 'all', label: 'All Types' },
  { value: 'ORDER_STATUS', label: 'Order Updates' },
  { value: 'EARNING', label: 'Earnings' },
  { value: 'REGISTRATION', label: 'Account' },
  { value: 'SYSTEM', label: 'System' },
]

// ===== Relative time =====
function relativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const diff = Date.now() - date.getTime()
  const seconds = Math.floor(diff / 1000)
  if (seconds < 60) return 'just now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  const weeks = Math.floor(days / 7)
  if (weeks < 4) return `${weeks}w ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(days / 365)}y ago`
}

export function AdminNotifications() {
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [typeFilter, setTypeFilter] = useState('all')
  const [markingAll, setMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [showOnlyUnread, setShowOnlyUnread] = useState(false)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      if (!res.ok) throw new Error('Failed to load notifications')
      const data: NotificationsResponse = await res.json()
      setNotifications(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
    } catch {
      toast.error('Failed to load notifications')
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const markAsRead = useCallback(async (id: string) => {
    setMarkingId(id)
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
      if (!res.ok) throw new Error('Failed to mark as read')
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
      toast.error('Could not mark as read')
    } finally {
      setMarkingId(null)
    }
  }, [])

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.read)
    if (unread.length === 0) return
    setMarkingAll(true)
    try {
      await Promise.all(
        unread.map((n) =>
          fetch(`/api/notifications/${n.id}/read`, { method: 'PATCH' })
        )
      )
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      setUnreadCount(0)
      toast.success(`Marked ${unread.length} notification${unread.length === 1 ? '' : 's'} as read`)
    } catch {
      toast.error('Could not mark all as read')
    } finally {
      setMarkingAll(false)
    }
  }

  // Filtered list
  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (typeFilter !== 'all' && n.type !== typeFilter) return false
      if (showOnlyUnread && n.read) return false
      return true
    })
  }, [notifications, typeFilter, showOnlyUnread])

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Stay on top of orders, earnings and system activity."
        icon={Bell}
        action={
          unreadCount > 0 ? (
            <Button
              onClick={markAllAsRead}
              disabled={markingAll}
              variant="outline"
              className="border-primary/40 text-primary hover:bg-primary/5"
            >
              {markingAll ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="mr-2 h-4 w-4" />
              )}
              Mark all as read
            </Button>
          ) : undefined
        }
      />

      {/* KPI Card */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {loading ? (
          <>
            <Skeleton className="h-28 sm:col-span-1" />
            <Skeleton className="h-28 sm:col-span-1" />
            <Skeleton className="h-28 sm:col-span-1" />
          </>
        ) : (
          <>
            <KpiCard
              title="Unread"
              value={unreadCount}
              icon={Bell}
              variant="gold"
              subtitle={unreadCount === 0 ? 'All caught up!' : 'Needs your attention'}
            />
            <KpiCard
              title="Total Notifications"
              value={notifications.length}
              icon={Mail}
              subtitle="Last 50 shown"
            />
            <KpiCard
              title="Read"
              value={notifications.length - unreadCount}
              icon={CheckCheck}
              subtitle="Already reviewed"
            />
          </>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:w-56">
              <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Filter by type
              </label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_FILTER_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant={showOnlyUnread ? 'default' : 'outline'}
              onClick={() => setShowOnlyUnread((v) => !v)}
              className={
                showOnlyUnread
                  ? 'bg-brand-brown text-brand-cream hover:bg-brand-brown/90'
                  : ''
              }
            >
              <BellOff className="mr-2 h-4 w-4" />
              {showOnlyUnread ? 'Showing unread only' : 'Show unread only'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Notifications list */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Bell}
              title={notifications.length === 0 ? 'No notifications yet' : 'No matching notifications'}
              description={
                notifications.length === 0
                  ? 'New orders, earnings and account activity will appear here.'
                  : 'Try adjusting your filter or showing all notifications.'
              }
              action={
                (typeFilter !== 'all' || showOnlyUnread) && notifications.length > 0 ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setTypeFilter('all')
                      setShowOnlyUnread(false)
                    }}
                  >
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.SYSTEM
            const Icon = config.icon
            const isMarking = markingId === n.id
            return (
              <Card
                key={n.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  !n.read
                    ? 'border-primary/40 bg-primary/5'
                    : 'bg-card'
                }`}
                onClick={() => {
                  if (!n.read) markAsRead(n.id)
                }}
              >
                <CardContent className="flex items-start gap-3 p-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${config.bg} ${config.color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold">{n.title}</h3>
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wide">
                        {config.label}
                      </Badge>
                      {!n.read && (
                        <span className="inline-block h-2 w-2 rounded-full bg-primary" aria-label="Unread" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      <span title={formatDateTime(n.createdAt)}>
                        {relativeTime(n.createdAt)}
                      </span>
                      <span className="text-muted-foreground/60">·</span>
                      <span>{formatDateTime(n.createdAt)}</span>
                      {n.relatedEntityType && (
                        <>
                          <span className="text-muted-foreground/60">·</span>
                          <span className="font-mono text-[11px]">
                            {n.relatedEntityType}
                            {n.relatedEntityId ? ` #${n.relatedEntityId.slice(-6).toUpperCase()}` : ''}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center">
                    {!n.read ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isMarking}
                        className="h-8 text-primary hover:bg-primary/10"
                        onClick={(e) => {
                          e.stopPropagation()
                          markAsRead(n.id)
                        }}
                      >
                        {isMarking ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <CheckCheck className="mr-1.5 h-4 w-4" /> Mark read
                          </>
                        )}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground/60">Read</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
          <Separator className="my-2" />
          <p className="text-center text-xs text-muted-foreground">
            Showing {filtered.length} of {notifications.length} notification
            {notifications.length === 1 ? '' : 's'}
          </p>
        </div>
      )}
    </div>
  )
}
