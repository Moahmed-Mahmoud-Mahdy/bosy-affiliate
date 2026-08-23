'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
  History,
  Search,
  Shield,
  ArrowRight,
  Loader2,
  Filter,
} from 'lucide-react'

// ===== Types =====
interface AuditUser {
  name: string | null
  email: string | null
}

interface AuditLog {
  id: string
  action: string
  entity: string
  entityId: string | null
  oldValue: string | null
  newValue: string | null
  createdAt: string
  user: AuditUser
}

interface AuditLogsResponse {
  logs: AuditLog[]
}

// ===== Action color categorization =====
type ActionTone = 'create' | 'update' | 'delete' | 'approve' | 'reject' | 'info'

function actionTone(action: string): ActionTone {
  const a = action.toUpperCase()
  if (a.startsWith('CREATE') || a.startsWith('REGISTER') || a.startsWith('APPROVE')) return 'approve'
  if (a.startsWith('UPDATE') || a.startsWith('EDIT') || a.startsWith('ACTIVATE') || a.startsWith('DEACTIVATE')) return 'update'
  if (a.startsWith('DELETE') || a.startsWith('REJECT') || a.startsWith('CANCEL')) return 'reject'
  if (a.startsWith('APPROVE')) return 'approve'
  return 'info'
}

const TONE_BADGE: Record<ActionTone, string> = {
  create: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  update: 'bg-amber-100 text-amber-900 border-amber-300',
  delete: 'bg-red-100 text-red-900 border-red-300',
  approve: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  reject: 'bg-red-100 text-red-900 border-red-300',
  info: 'bg-muted text-foreground border-border',
}

const TONE_DOT: Record<ActionTone, string> = {
  create: 'bg-emerald-500',
  update: 'bg-amber-500',
  delete: 'bg-red-500',
  approve: 'bg-emerald-500',
  reject: 'bg-red-500',
  info: 'bg-muted-foreground',
}

// Pretty-print action: APPROVE_ORDER → "Approve Order"
function prettyAction(action: string): string {
  return action
    .toLowerCase()
    .split('_')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ')
}

// Relative time formatter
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
  return `${Math.floor(days / 30)}mo ago`
}

// Render JSON-ish values cleanly
function renderValue(value: string | null): string {
  if (value === null || value === undefined) return '—'
  const trimmed = value.trim()
  if (trimmed === '') return '—'
  // Try JSON parse for nicer display
  try {
    const parsed = JSON.parse(trimmed)
    if (typeof parsed === 'object' && parsed !== null) {
      return JSON.stringify(parsed)
    }
    return String(parsed)
  } catch {
    return trimmed
  }
}

export function AdminAuditLogs() {
  const [loading, setLoading] = useState(true)
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [actionFilter, setActionFilter] = useState('all')
  const [entityFilter, setEntityFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [searchInput, setSearchInput] = useState('')

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/audit-logs')
      if (!res.ok) throw new Error('Failed to load audit logs')
      const data: AuditLogsResponse = await res.json()
      setLogs(data.logs ?? [])
    } catch {
      toast.error('Failed to load audit logs')
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  // Build dynamic filter options from data
  const { actions, entities } = useMemo(() => {
    const actionSet = new Set<string>()
    const entitySet = new Set<string>()
    for (const log of logs) {
      if (log.action) actionSet.add(log.action)
      if (log.entity) entitySet.add(log.entity)
    }
    return {
      actions: Array.from(actionSet).sort(),
      entities: Array.from(entitySet).sort(),
    }
  }, [logs])

  const filtered = useMemo(() => {
    const searchLower = search.trim().toLowerCase()
    return logs.filter((log) => {
      if (actionFilter !== 'all' && log.action !== actionFilter) return false
      if (entityFilter !== 'all' && log.entity !== entityFilter) return false
      if (searchLower) {
        const haystack = [
          log.action,
          log.entity,
          log.entityId ?? '',
          log.oldValue ?? '',
          log.newValue ?? '',
          log.user?.name ?? '',
          log.user?.email ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(searchLower)) return false
      }
      return true
    })
  }, [logs, actionFilter, entityFilter, search])

  const recentCount = useMemo(() => {
    const now = Date.now()
    const day = 24 * 60 * 60 * 1000
    return logs.filter((l) => now - new Date(l.createdAt).getTime() < day).length
  }, [logs])

  const hasFilters = actionFilter !== 'all' || entityFilter !== 'all' || search !== ''

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="Track all system activities — every create, update, approval and deletion."
        icon={History}
      />

      {/* KPI */}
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
              title="Total Logged Actions"
              value={logs.length}
              icon={History}
              subtitle="Last 100 shown"
            />
            <KpiCard
              title="Recent Activity"
              value={recentCount}
              icon={Shield}
              variant="gold"
              subtitle="In the last 24 hours"
            />
            <KpiCard
              title="Entities Tracked"
              value={entities.length}
              icon={Filter}
              subtitle="Distinct entity types"
            />
          </>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <div className="flex-1">
              <Label htmlFor="audit-search" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                Search
              </Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="audit-search"
                  placeholder="Search user, entity, value…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setSearch(searchInput.trim())
                  }}
                  className="pl-9"
                />
              </div>
            </div>
            <div className="w-full sm:w-56">
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Action</Label>
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All actions</SelectItem>
                  {actions.map((a) => (
                    <SelectItem key={a} value={a}>
                      {prettyAction(a)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="w-full sm:w-48">
              <Label className="mb-1.5 block text-xs font-medium text-muted-foreground">Entity</Label>
              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All entities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All entities</SelectItem>
                  {entities.map((e) => (
                    <SelectItem key={e} value={e}>
                      {e}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button
                className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
                onClick={() => setSearch(searchInput.trim())}
              >
                <Search className="h-4 w-4" /> Filter
              </Button>
              {hasFilters && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setSearchInput('')
                    setActionFilter('all')
                    setEntityFilter('all')
                  }}
                >
                  Reset
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Logs table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={History}
              title={logs.length === 0 ? 'No audit logs yet' : 'No logs match your filters'}
              description={
                logs.length === 0
                  ? 'System activity will appear here as users perform actions.'
                  : 'Try clearing filters or adjusting your search terms.'
              }
              action={
                hasFilters ? (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setSearchInput('')
                      setActionFilter('all')
                      setEntityFilter('all')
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
                    <TableHead className="w-[180px]">Timestamp</TableHead>
                    <TableHead className="hidden md:table-cell">User</TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead className="hidden sm:table-cell">Entity</TableHead>
                    <TableHead className="hidden lg:table-cell">Entity ID</TableHead>
                    <TableHead>Change</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((log) => {
                    const tone = actionTone(log.action)
                    return (
                      <TableRow key={log.id} className="hover:bg-muted/40">
                        <TableCell>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs font-medium text-primary">
                              {relativeTime(log.createdAt)}
                            </span>
                            <span className="text-[11px] text-muted-foreground" title={formatDateTime(log.createdAt)}>
                              {formatDateTime(log.createdAt)}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {log.user?.name || log.user?.email ? (
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">{log.user.name || '—'}</span>
                              <span className="text-xs text-muted-foreground">{log.user.email}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">System</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_BADGE[tone]}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[tone]}`} />
                            {prettyAction(log.action)}
                          </span>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <Badge variant="outline" className="text-xs">
                            {log.entity}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          {log.entityId ? (
                            <span className="font-mono text-xs text-muted-foreground">
                              #{log.entityId.slice(-8).toUpperCase()}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono text-muted-foreground line-through decoration-muted-foreground/40">
                              {renderValue(log.oldValue)}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="font-mono font-medium text-foreground">
                              {renderValue(log.newValue)}
                            </span>
                          </div>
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

      {!loading && filtered.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          Showing {filtered.length} of {logs.length} log{logs.length === 1 ? '' : 's'}
        </p>
      )}
    </div>
  )
}
