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
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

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
      toast.error('Offer name is required')
      return
    }
    if (!form.productId) {
      toast.error('Please select a product')
      return
    }
    if (form.discountValue === '' || Number(form.discountValue) < 0) {
      toast.error('A valid discount value is required')
      return
    }
    if (form.discountType === 'PERCENTAGE' && Number(form.discountValue) > 100) {
      toast.error('Percentage discount cannot exceed 100%')
      return
    }
    if (form.endDate < form.startDate) {
      toast.error('End date must be after start date')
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
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      toast.success(
        editingId ? 'Offer updated successfully' : 'Offer created successfully'
      )
      setDialogOpen(false)
      loadData()
    } catch (e: any) {
      toast.error(e.message || 'Failed to save offer')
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
        throw new Error(data.error || 'Failed to delete')
      }
      toast.success('Offer deleted')
      setDeleteId(null)
      loadData()
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete offer')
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
      if (!res.ok) throw new Error('Failed to toggle status')
      toast.success(`Offer ${next ? 'activated' : 'paused'}`)
      setOffers((prev) =>
        prev.map((o) => (o.id === offer.id ? { ...o, active: next } : o))
      )
    } catch (e: any) {
      toast.error(e.message || 'Failed to update status')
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
        title="Offers"
        description="Create promotional offers and discounts for your products"
        icon={Tag}
        action={
          <Button
            onClick={openCreate}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> Create Offer
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
        <KpiCard title="Total Offers" value={formatNumber(offers.length)} icon={Tag} />
        <KpiCard
          title="Active Offers"
          value={formatNumber(activeCount)}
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
              title="No offers yet"
              description="Create promotional offers to boost product sales and attract marketers."
              action={
                <Button
                  onClick={openCreate}
                  className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                >
                  <Plus className="h-4 w-4" /> Create Offer
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[200px]">Offer</TableHead>
                    <TableHead className="min-w-[180px]">Product</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead className="text-right">Value</TableHead>
                    <TableHead className="min-w-[220px]">Period</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                                  ? 'Live now'
                                  : expired
                                    ? 'Ended'
                                    : scheduled
                                      ? 'Scheduled'
                                      : 'Paused'}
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
                              <Percent className="h-3 w-3" /> Percentage
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="gap-1">
                              <BadgeDollarSign className="h-3 w-3" /> Fixed
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {offer.discountType === 'PERCENTAGE'
                            ? `${formatNumber(offer.discountValue)}%`
                            : formatEGP(offer.discountValue)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5 text-sm">
                            <CalendarClock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span>{formatDate(offer.startDate)}</span>
                            <span className="text-muted-foreground">→</span>
                            <span>{formatDate(offer.endDate)}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          {live ? (
                            <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300">
                              Live
                            </Badge>
                          ) : expired ? (
                            <Badge variant="secondary">Expired</Badge>
                          ) : scheduled ? (
                            <Badge
                              variant="outline"
                              className="text-amber-900 bg-amber-100 border-amber-300"
                            >
                              Scheduled
                            </Badge>
                          ) : (
                            <Badge variant="secondary">Paused</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Open actions</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => openEdit(offer)}>
                                <Pencil className="h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleActive(offer)}>
                                <Power className="h-4 w-4" />{' '}
                                {offer.active ? 'Pause' : 'Activate'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteId(offer.id)}
                              >
                                <Trash2 className="h-4 w-4" /> Delete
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
            <DialogTitle>{editingId ? 'Edit Offer' : 'Create Offer'}</DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Update offer details below.'
                : 'Create a new promotional offer for a product.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                Offer Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Summer Sale - 20% Off"
              />
            </div>
            <div className="grid gap-2">
              <Label>
                Product <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.productId}
                onValueChange={(v) => setForm({ ...form, productId: v })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a product" />
                </SelectTrigger>
                <SelectContent>
                  {products.length === 0 ? (
                    <SelectItem value="none" disabled>
                      No products available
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
                <Label>Discount Type</Label>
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
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FIXED">Fixed (EGP)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="discountValue">
                  Discount Value <span className="text-destructive">*</span>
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
                <Label htmlFor="startDate">Start Date</Label>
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
                <Label htmlFor="endDate">End Date</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pr-3">
                <Label htmlFor="active" className="cursor-pointer">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inactive offers won&apos;t be applied to products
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
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Offer'}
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
            <AlertDialogTitle>Delete this offer?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The offer will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                handleDelete()
              }}
              disabled={deleting}
              className="bg-brand-red text-white hover:bg-brand-red/90"
            >
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
