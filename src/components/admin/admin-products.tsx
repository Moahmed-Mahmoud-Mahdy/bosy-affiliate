'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { KpiCard } from '@/components/shared/kpi-card'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { formatEGP, formatNumber } from '@/lib/status-config'
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Star,
  Search,
  MoreVertical,
  Power,
  Loader2,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react'

interface CategoryRef {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  description: string | null
  images: string
  basePrice: number
  discount: number
  finalPrice: number
  active: boolean
  featured: boolean
  views: number
  categoryId: string | null
  category: CategoryRef | null
  createdAt: string
}

interface FormState {
  name: string
  description: string
  images: string
  basePrice: string
  discount: string
  categoryId: string
  active: boolean
  featured: boolean
}

const emptyForm: FormState = {
  name: '',
  description: '',
  images: '',
  basePrice: '',
  discount: '0',
  categoryId: '',
  active: true,
  featured: false,
}

function parseImages(images: string): string[] {
  if (!images) return []
  try {
    const parsed = JSON.parse(images)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

export function AdminProducts() {
  const { t, locale } = useT()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<CategoryRef[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [featuredOnly, setFeaturedOnly] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/categories'),
      ])
      const productsData = await productsRes.json()
      const categoriesData = await categoriesRes.json()
      setProducts(productsData.products || [])
      setCategories(categoriesData.categories || [])
    } catch {
      toast.error(t('admin.products.loadDataFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadData()
  }, [loadData])

  const filtered = products.filter((p) => {
    if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
    if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false
    if (featuredOnly && !p.featured) return false
    return true
  })

  const totalValue = products.reduce((sum, p) => sum + (p.finalPrice || 0), 0)
  const activeCount = products.filter((p) => p.active).length
  const featuredCount = products.filter((p) => p.featured).length

  const openCreate = () => {
    setForm(emptyForm)
    setEditingId(null)
    setDialogOpen(true)
  }

  const openEdit = (product: Product) => {
    const images = parseImages(product.images)
    setForm({
      name: product.name,
      description: product.description || '',
      images: images.join(', '),
      basePrice: String(product.basePrice),
      discount: String(product.discount),
      categoryId: product.categoryId || '',
      active: product.active,
      featured: product.featured,
    })
    setEditingId(product.id)
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error(t('admin.products.nameRequired'))
      return
    }
    if (form.basePrice === '' || Number(form.basePrice) < 0) {
      toast.error(t('admin.products.basePriceRequired'))
      return
    }
    setSaving(true)
    try {
      const images = form.images
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        images,
        basePrice: Number(form.basePrice),
        discount: Number(form.discount) || 0,
        categoryId: form.categoryId || null,
        active: form.active,
        featured: form.featured,
      }
      const url = editingId ? `/api/products/${editingId}` : '/api/products'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.products.saveFailed'))
      toast.success(editingId ? t('admin.products.updated') : t('admin.products.created'))
      setDialogOpen(false)
      loadData()
    } catch (e: any) {
      toast.error(e.message || t('admin.products.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/products/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || t('admin.products.deleteFailed'))
      }
      toast.success(t('admin.products.deleted'))
      setDeleteId(null)
      loadData()
    } catch (e: any) {
      toast.error(e.message || t('admin.products.deleteFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const toggleActive = async (product: Product) => {
    const next = !product.active
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      })
      if (!res.ok) throw new Error(t('admin.products.toggleFailed'))
      toast.success(next ? t('admin.products.activated') : t('admin.products.deactivated'))
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, active: next } : p))
      )
    } catch (e: any) {
      toast.error(e.message || t('admin.products.toggleFailed'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.products.title')}
        description={t('admin.products.subtitle')}
        icon={Package}
        action={
          <Button
            onClick={openCreate}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> {t('admin.products.addProduct')}
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title={t('admin.kpi.totalProducts')} value={formatNumber(products.length, locale)} icon={Package} />
        <KpiCard
          title={t('admin.kpi.activeProducts')}
          value={formatNumber(activeCount, locale)}
          icon={Power}
          variant="gold"
        />
        <KpiCard
          title={t('admin.kpi.featured')}
          value={formatNumber(featuredCount, locale)}
          icon={Star}
          variant="dark"
        />
        <KpiCard title={t('admin.kpi.catalogValue')} value={formatEGP(totalValue, locale)} icon={Sparkles} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('admin.products.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t('admin.products.allCategories')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('admin.products.allCategories')}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2 px-3 py-1.5 border rounded-md">
              <Switch checked={featuredOnly} onCheckedChange={setFeaturedOnly} id="featured-filter" />
              <Label htmlFor="featured-filter" className="text-sm cursor-pointer">
                {t('admin.products.featuredOnly')}
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Table */}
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
              icon={Package}
              title={t('admin.products.noProducts')}
              description={t('admin.products.noProductsDesc')}
              action={
                <Button
                  onClick={openCreate}
                  className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                >
                  <Plus className="h-4 w-4" /> {t('admin.products.addProduct')}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[240px]">{t('admin.products.col.product')}</TableHead>
                    <TableHead>{t('common.category')}</TableHead>
                    <TableHead className="text-end">{t('admin.products.col.basePrice')}</TableHead>
                    <TableHead className="text-end">{t('common.discount')}</TableHead>
                    <TableHead className="text-end">{t('admin.products.col.finalPrice')}</TableHead>
                    <TableHead>{t('common.status')}</TableHead>
                    <TableHead className="text-center">{t('admin.products.col.featured')}</TableHead>
                    <TableHead className="text-end">{t('common.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((product) => {
                    const images = parseImages(product.images)
                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 shrink-0 rounded-md overflow-hidden bg-muted border border-border flex items-center justify-center">
                              {images[0] ? (
                                <img
                                  src={images[0]}
                                  alt={product.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <ImageIcon className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium truncate max-w-[200px]">
                                {product.name}
                              </p>
                              <p className="text-xs text-muted-foreground truncate max-w-[220px]">
                                {product.description || t('admin.products.noDescription')}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {product.category ? (
                            <Badge variant="secondary">{product.category.name}</Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">{t('admin.products.fields.uncategorized')}</span>
                          )}
                        </TableCell>
                        <TableCell className="text-end font-medium" dir="ltr">
                          {formatEGP(product.basePrice, locale)}
                        </TableCell>
                        <TableCell className="text-end">
                          {product.discount > 0 ? (
                            <Badge
                              variant="outline"
                              className="text-brand-red border-brand-red/30"
                            >
                              -{formatEGP(product.discount, locale)}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-end font-semibold text-brand-gold" dir="ltr">
                          {formatEGP(product.finalPrice, locale)}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={product.active ? 'default' : 'secondary'}
                            className={
                              product.active
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : ''
                            }
                          >
                            {product.active ? t('common.active') : t('common.inactive')}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {product.featured ? (
                            <Star className="h-4 w-4 inline fill-brand-gold text-brand-gold" />
                          ) : (
                            <Star className="h-4 w-4 inline text-muted-foreground/40" />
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
                              <DropdownMenuItem onClick={() => openEdit(product)}>
                                <Pencil className="h-4 w-4" /> {t('common.edit')}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleActive(product)}>
                                <Power className="h-4 w-4" />{' '}
                                {product.active ? t('admin.marketers.actions.deactivate') : t('admin.marketers.actions.activate')}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteId(product.id)}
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
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? t('admin.products.editTitle') : t('admin.products.createTitle')}</DialogTitle>
            <DialogDescription>
              {editingId
                ? t('admin.products.editDesc')
                : t('admin.products.createDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                {t('admin.products.fields.name')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t('admin.products.namePlaceholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">{t('admin.products.fields.description')}</Label>
              <Textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t('admin.products.descriptionPlaceholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="images">{t('admin.products.fields.images')}</Label>
              <Textarea
                id="images"
                rows={2}
                value={form.images}
                onChange={(e) => setForm({ ...form, images: e.target.value })}
                placeholder={t('admin.products.imagesPlaceholder')}
              />
              <p className="text-xs text-muted-foreground">
                {t('admin.products.imagesHint')}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="basePrice">
                  {t('admin.products.fields.basePrice')} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="basePrice"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.basePrice}
                  onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="discount">{t('admin.products.fields.discount')}</Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discount}
                  onChange={(e) => setForm({ ...form, discount: e.target.value })}
                  placeholder="0.00"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t('admin.products.fields.category')}</Label>
              <Select
                value={form.categoryId || 'none'}
                onValueChange={(v) =>
                  setForm({ ...form, categoryId: v === 'none' ? '' : v })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t('admin.products.fields.uncategorized')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t('admin.products.fields.uncategorized')}</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pe-3">
                <Label htmlFor="active" className="cursor-pointer">
                  {t('admin.products.fields.active')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('admin.products.activeHint')}
                </p>
              </div>
              <Switch
                id="active"
                checked={form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pe-3">
                <Label htmlFor="featured" className="cursor-pointer">
                  {t('admin.products.fields.featured')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('admin.products.featuredHint')}
                </p>
              </div>
              <Switch
                id="featured"
                checked={form.featured}
                onCheckedChange={(v) => setForm({ ...form, featured: v })}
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
              {editingId ? t('admin.products.saveChanges') : t('admin.products.createTitle')}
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
            <AlertDialogTitle>{t('admin.products.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.products.deleteDesc')}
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
