'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { useT } from '@/hooks/use-t'
import { formatDate, formatEGP, formatNumber } from '@/lib/status-config'
import {
  Tag,
  Plus,
  Pencil,
  Trash2,
  MoreVertical,
  Loader2,
  Power,
  Percent,
  BadgeDollarSign,
  CalendarClock,
} from 'lucide-react'

interface ProductRef {
  id: string
  name: string
}

interface Offer {
  id: string
  name: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: number
  startDate: string
  endDate: string
  active: boolean
  productId: string
  product: ProductRef
  createdAt: string
}

interface FormState {
  name: string
  productId: string
  discountType: 'PERCENTAGE' | 'FIXED'
  discountValue: string
  startDate: string
  endDate: string
  active: boolean
}

function toDateInput(dateStr: string): string {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function inSevenDays(): string {
  const d = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  return d.toISOString().slice(0, 10)
}

function emptyForm(): FormState {
  return {
    name: '',
    productId: '',
    discountType: 'PERCENTAGE',
    discountValue: '',
    startDate: todayDate(),
    endDate: inSevenDays(),
    active: true,
  }
}

export function AdminOffers() {
  const { t, locale } = useT()
  const [offers, setOffers] = useState<Offer[]>([])
  const [products, setProducts] = useState<ProductRef[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [offersRes, productsRes] = await Promise.all([
        fetch('/api/offers'),
        fetch('/api/products'),
      ])
      const offersData = await offersRes.json()
      const productsData = await productsRes.json()
      setOffers(offersData.offers || [])
      setProducts(productsData.products || [])
    } catch {
      toast.error(t('admin.offers.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadData()
  }, [loadData])

  const activeCount = offers.filter((o) => o.active).length

  const openCreate = () => {
    setForm(emptyForm())
    setEditingId(null)
    setDialogOpen(true)
  }

  const openEdit = (offer: Offer) => {
    setForm({
      name: offer.name,
      productId: offer.productId,
      discountType: offer.discountType,
      discountValue: String(offer.discountValue),
      startDate: toDateInput(offer.startDate) || todayDate(),
      endDate: toDateInput(offer.endDate) || inSevenDays(),
      active: offer.active,
    })
    setEditingId(offer.id)
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error(t('admin.offers.nameRequired'))
      return
    }
    if (!form.productId) {
      toast.error(t('admin.offers.productRequired'))
      return
    }
    if (form.discountValue === '' || Number(form.discountValue) < 0) {
      toast.error(t('admin.offers.valueRequired'))
      return
    }
    if (form.discountType === 'PERCENTAGE' && Number(form.discountValue) > 100) {
      toast.error(t('admin.offers.percentTooHigh'))
      return
    }
    if (form.endDate < form.startDate) {
      toast.error(t('admin.offers.endDateBeforeStart'))
      return
    }
    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        productId: form.productId,
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        startDate: form.startDate,
        endDate: form.endDate,
        active: form.active,
      }
      const url = editingId ? `/api/offers/${editingId}` : '/api/offers'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.offers.saveFailed'))
      toast.success(
        editingId ? t('admin.products.updated') : t('admin.products.created')
      )
      setDialogOpen(false)
      loadData()
    } catch (e: any) {
      toast.error(e.message || t('admin.offers.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/offers/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || t('admin.offers.deleteFailed'))
      }
      toast.success(t('admin.products.deleted'))
      setDeleteId(null)
      loadData()
    } catch (e: any) {
      toast.error(e.message || t('admin.offers.deleteFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const toggleActive = async (offer: Offer) => {
    const next = !offer.active
    try {
      const res = await fetch(`/api/offers/${offer.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      })
      if (!res.ok) throw new Error(t('admin.offers.toggleFailed'))
      toast.success(next ? t('admin.offers.activated') : t('admin.offers.pausedToast'))
      setOffers((prev) =>
        prev.map((o) => (o.id === offer.id ? { ...o, active: next } : o))
      )
    } catch (e: any) {
      toast.error(e.message || t('admin.offers.toggleFailed'))
    }
  }

  const isLive = (offer: Offer) => {
    const now = new Date()
    const start = new Date(offer.startDate)
    const end = new Date(offer.endDate)
    return offer.active && now >= start && now <= end
  }

  const isExpired = (offer: Offer) => {
    return new Date(offer.endDate) < new Date()
  }

  const isScheduled = (offer: Offer) => {
    return offer.active && new Date(offer.startDate) > new Date()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.offers.title')}
        description={t('admin.offers.subtitle')}
        icon={Tag}
        action={
          <Button
            onClick={openCreate}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> {t('admin.offers.createOffer')}
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        <KpiCard title={t('admin.kpi.totalOffers')} value={formatNumber(offers.length, locale)} icon={Tag} />
        <KpiCard
          title={t('admin.kpi.activeOffers')}
          value={formatNumber(activeCount, locale)}
          icon={Power}
          variant="gold"
        />
      </div>

      {/* Offers Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : offers.length === 0 ? (
            <EmptyState
              icon={Tag}
              title={t('admin.offers.noOffers')}
              description={t('admin.offers.noOffersDesc')}
              action={
                <Button
                  onClick={openCreate}
                  className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                >
                  <Plus className="h-4 w-4" /> {t('admin.offers.createOffer')}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[200px]">{t('admin.offers.col.offerName')}</TableHead>
                    <TableHead className="min-w-[180px]">{t('admin.offers.col.product')}</TableHead>
                    <TableHead>{t('admin.offers.col.type')}</TableHead>
                    <TableHead className="text-end">{t('admin.offers.col.value')}</TableHead>
                    <TableHead className="min-w-[220px]">{t('admin.offers.col.period')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-end">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {offers.map((offer) => {
                    const live = isLive(offer)
                    const expired = isExpired(offer)
                    const scheduled = isScheduled(offer)
                    return (
                      <TableRow key={offer.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-gold/10 text-brand-gold">
                              <Tag className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium truncate max-w-[220px]">
                                {offer.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {live
                                  ? t('admin.offers.status.live')
                                  : expired
                                    ? t('admin.offers.status.expired')
                                    : scheduled
                                      ? t('admin.offers.status.scheduled')
                                      : t('admin.offers.status.paused')}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {offer.product ? (
                            <Badge variant="secondary">{offer.product.name}</Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {offer.discountType === 'PERCENTAGE' ? (
                            <Badge variant="outline" className="gap-1">
                              <Percent className="h-3 w-3" /> {t('admin.offers.type.percentage')}
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <BadgeDollarSign className="h-3 w-3" /> {t('admin.offers.type.fixed')}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-end font-semibold">
                          {offer.discountType === 'PERCENTAGE'
                            ? `${formatNumber(offer.discountValue, locale)}%`
                            : formatEGP(offer.discountValue, locale)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <CalendarClock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span>{formatDate(offer.startDate, locale)}</span>
                            <span className="text-muted-foreground">→</span>
                            <span>{formatDate(offer.endDate, locale)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {live ? (
                            <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300">
                              {t('admin.offers.status.live')}
                            </Badge>
                          ) : expired ? (
                            <Badge variant="secondary">{t('admin.offers.status.expired')}</Badge>
                          ) : scheduled ? (
                            <Badge
                              variant="outline"
                              className="text-amber-900 bg-amber-100 border-amber-300"
                            >
                              {t('admin.offers.status.scheduled')}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">{t('admin.offers.status.paused')}</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">{t('common.openActions')}</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(offer)}>
                                <Pencil className="h-4 w-4" /> {t('common.edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleActive(offer)}>
                                <Power className="h-4 w-4" />{' '}
                                {offer.active ? t('admin.offers.togglePause') : t('admin.offers.toggleActivate')}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteId(offer.id)}
                              >
                                <Trash2 className="h-4 w-4" /> {t('common.delete')}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? t('admin.offers.editTitle') : t('admin.offers.createTitle')}</DialogTitle>
            <DialogDescription>
              {editingId
                ? t('admin.offers.editDesc')
                : t('admin.offers.createDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                {t('admin.offers.fields.offerName')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t('admin.offers.namePlaceholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label>
                {t('admin.offers.fields.product')} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.productId}
                onValueChange={(v) => setForm({ ...form, productId: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('admin.offers.fields.selectProduct')} />
                </SelectTrigger>
                <SelectContent>
                  {products.length === 0 ? (
                    <SelectItem value="none" disabled>
                      {t('admin.offers.noProductsAvailable')}
                    </SelectItem>
                  ) : (
                    products.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t('admin.offers.fields.discountType')}</Label>
                <Select
                  value={form.discountType}
                  onValueChange={(v: 'PERCENTAGE' | 'FIXED') =>
                    setForm({ ...form, discountType: v })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PERCENTAGE">{t('admin.offers.percentageShort')}</SelectItem>
                    <SelectItem value="FIXED">{t('admin.offers.fixedShort')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="discountValue">
                  {t('admin.offers.fields.discountValue')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="discountValue"
                  type="number"
                  min="0"
                  step={form.discountType === 'PERCENTAGE' ? '1' : '0.01'}
                  value={form.discountValue}
                  onChange={(e) =>
                    setForm({ ...form, discountValue: e.target.value })
                  }
                  placeholder={form.discountType === 'PERCENTAGE' ? '20' : '50.00'}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="startDate">{t('admin.offers.fields.startDate')}</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={form.startDate}
                  onChange={(e) =>
                    setForm({ ...form, startDate: e.target.value })
                  }
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="endDate">{t('admin.offers.fields.endDate')}</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pe-3">
                <Label htmlFor="active" className="cursor-pointer">
                  {t('common.active')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('admin.offers.activeHint')}
                </p>
              </div>
              <Switch
                id="active"
                checked={form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? t('admin.offers.saveChanges') : t('admin.offers.createOffer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog
        open={!!deleteId}
        onOpenChange={(open) => !open && setDeleteId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('admin.offers.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.offers.deleteDesc')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('common.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              disabled={deleting}
              className="bg-brand-red text-white hover:bg-brand-red/90"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('common.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
