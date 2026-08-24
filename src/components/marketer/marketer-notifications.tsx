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
import { useT } from '@/hooks/use-t'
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
  { icon: typeof Bell; color: string; bg: string; labelKey: string }
> = {
  ORDER_STATUS: {
    icon: Bell,
    color: 'text-primary',
    bg: 'bg-primary/10',
    labelKey: 'notification.type.ORDER_STATUS',
  },
  EARNING: {
    icon: DollarSign,
    color: 'text-emerald-700',
    bg: 'bg-emerald-100',
    labelKey: 'notification.type.EARNING',
  },
  REGISTRATION: {
    icon: UserPlus,
    color: 'text-blue-700',
    bg: 'bg-blue-100',
    labelKey: 'notification.type.REGISTRATION',
  },
  SYSTEM: {
    icon: Settings,
    color: 'text-muted-foreground',
    bg: 'bg-muted',
    labelKey: 'notification.type.SYSTEM',
  },
}

const TYPE_FILTER_VALUES = [
  'all',
  'ORDER_STATUS',
  'EARNING',
  'REGISTRATION',
  'SYSTEM',
] as const

// ===== Relative time =====
function useRelativeTime() {
  const { t } = useT()
  return (dateStr: string): string => {
    const date = new Date(dateStr)
    const diff = Date.now() - date.getTime()
    const seconds = Math.floor(diff / 1000)
    if (seconds < 60) return t('common.justNow')
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return t('common.mAgo', { n: minutes })
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return t('common.hAgo', { n: hours })
    const days = Math.floor(hours / 24)
    if (days < 7) return t('common.dAgo', { n: days })
    const weeks = Math.floor(days / 7)
    if (weeks < 4) return t('common.wAgo', { n: weeks })
    const months = Math.floor(days / 30)
    if (months < 12) return t('common.moAgo', { n: months })
    return t('common.yAgo', { n: Math.floor(days / 365) })
  }
}

export function MarketerNotifications() {
  const { t, locale } = useT()
  const relativeTime = useRelativeTime()
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [markingAll, setMarkingAll] = useState(false)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [showOnlyUnread, setShowOnlyUnread] = useState(false)

  const fetchNotifications = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/notifications')
      if (!res.ok) throw new Error(t('marketerNotifications.title'))
      const data: NotificationsResponse = await res.json()
      setNotifications(data.notifications ?? [])
      setUnreadCount(data.unreadCount ?? 0)
    } catch {
      toast.error(t('marketerNotifications.title'))
      setNotifications([])
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    fetchNotifications()
  }, [fetchNotifications])

  const markAsRead = useCallback(async (id: string) => {
    setMarkingId(id)
    try {
      const res = await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' })
      if (!res.ok) throw new Error(t('common.error'))
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
      toast.error(t('common.error'))
    } finally {
      setMarkingId(null)
    }
  }, [t])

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
      toast.success(t('marketerNotifications.markedNAsRead', { count: unread.length }))
    } catch {
      toast.error(t('common.error'))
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
        title={t('marketerNotifications.title')}
        description={t('marketerNotifications.subtitle')}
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
                <Loader2 className="me-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCheck className="me-2 h-4 w-4" />
              )}
              {t('common.markAllAsRead')}
            </Button>
          ) : undefined
        }
      />

      {/* KPI Card */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {loading ? (
          <>
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </>
        ) : (
          <>
            <KpiCard
              title={t('marketerNotifications.unread')}
              value={unreadCount}
              icon={Bell}
              variant="gold"
              subtitle={unreadCount === 0 ? t('marketerNotifications.allCaughtUp') : t('marketerNotifications.needsAttention')}
            />
            <KpiCard
              title={t('marketerNotifications.totalNotifications')}
              value={notifications.length}
              icon={Mail}
              subtitle={t('marketerNotifications.recentUpdates')}
            />
            <KpiCard
              title={t('marketerNotifications.read')}
              value={notifications.length - unreadCount}
              icon={CheckCheck}
              subtitle={t('marketerNotifications.alreadyReviewed')}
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
                {t('marketerNotifications.filterByType')}
              </label>
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_FILTER_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v === 'all'
                        ? t('marketerNotifications.allTypes')
                        : v === 'ORDER_STATUS'
                        ? t('marketerNotifications.orderUpdates')
                        : v === 'EARNING'
                        ? t('marketerNotifications.earnings')
                        : v === 'REGISTRATION'
                        ? t('marketerNotifications.account')
                        : t('marketerNotifications.system')}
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
              <BellOff className="me-2 h-4 w-4" />
              {showOnlyUnread ? t('marketerNotifications.showingUnreadOnly') : t('marketerNotifications.showUnreadOnly')}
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
              title={notifications.length === 0 ? t('marketerNotifications.noNotificationsYet') : t('marketerNotifications.noMatching')}
              description={
                notifications.length === 0
                  ? t('marketerNotifications.noNotificationsDesc')
                  : t('marketerNotifications.tryAdjustingFilter')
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
                    {t('common.clearFilters')}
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
                        {t(config.labelKey)}
                      </Badge>
                      {!n.read && (
                        <span className="inline-block h-2 w-2 rounded-full bg-primary" aria-label={t('common.unread')} />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      <span title={formatDateTime(n.createdAt, locale)}>
                        {relativeTime(n.createdAt)}
                      </span>
                      <span className="text-muted-foreground/60">·</span>
                      <span>{formatDateTime(n.createdAt, locale)}</span>
                      {n.relatedEntityType && (
                        <>
                          <span className="text-muted-foreground/60">·</span>
                          <span className="font-mono text-[11px]" dir="ltr">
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
                            <CheckCheck className="me-1.5 h-4 w-4" /> {t('marketerNotifications.markRead')}
                          </>
                        )}
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground/60">{t('marketerNotifications.readLabel')}</span>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
          <Separator className="my-2" />
          <p className="text-center text-xs text-muted-foreground">
            {t('marketerNotifications.showingOf', { filtered: filtered.length, total: notifications.length })}
          </p>
        </div>
      )}
    </div>
  )
}
