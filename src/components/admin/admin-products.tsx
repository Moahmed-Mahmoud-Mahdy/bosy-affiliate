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
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }, [])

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
      toast.error('Product name is required')
      return
    }
    if (form.basePrice === '' || Number(form.basePrice) < 0) {
      toast.error('A valid base price is required')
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
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      toast.success(editingId ? 'Product updated successfully' : 'Product created successfully')
      setDialogOpen(false)
      loadData()
    } catch (e: any) {
      toast.error(e.message || 'Failed to save product')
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
        throw new Error(data.error || 'Failed to delete')
      }
      toast.success('Product deleted')
      setDeleteId(null)
      loadData()
    } catch (e: any) {
      toast.error(e.message || 'Failed to delete product')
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
      if (!res.ok) throw new Error('Failed to toggle status')
      toast.success(`Product ${next ? 'activated' : 'deactivated'}`)
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, active: next } : p))
      )
    } catch (e: any) {
      toast.error(e.message || 'Failed to update status')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Manage your product catalog, pricing, and availability"
        icon={Package}
        action={
          <Button
            onClick={openCreate}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> Add Product
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <KpiCard title="Total Products" value={formatNumber(products.length)} icon={Package} />
        <KpiCard
          title="Active Products"
          value={formatNumber(activeCount)}
          icon={Power}
          variant="gold"
        />
        <KpiCard
          title="Featured"
          value={formatNumber(featuredCount)}
          icon={Star}
          variant="dark"
        />
        <KpiCard title="Catalog Value" value={formatEGP(totalValue)} icon={Sparkles} />
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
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
                Featured only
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
              title="No products found"
              description={
                products.length === 0
                  ? 'Get started by creating your first product.'
                  : 'No products match your filters. Try adjusting your search.'
              }
              action={
                <Button
                  onClick={openCreate}
                  className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                >
                  <Plus className="h-4 w-4" /> Add Product
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[240px]">Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Base Price</TableHead>
                    <TableHead className="text-right">Discount</TableHead>
                    <TableHead className="text-right">Final Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Featured</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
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
                                {product.description || 'No description'}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {product.category ? (
                            <Badge variant="secondary">{product.category.name}</Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">Uncategorized</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatEGP(product.basePrice)}
                        </TableCell>
                        <TableCell className="text-right">
                          {product.discount > 0 ? (
                            <Badge
                              variant="outline"
                              className="text-brand-red border-brand-red/30"
                            >
                              -{formatEGP(product.discount)}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-semibold text-brand-gold">
                          {formatEGP(product.finalPrice)}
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
                            {product.active ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {product.featured ? (
                            <Star className="h-4 w-4 inline fill-brand-gold text-brand-gold" />
                          ) : (
                            <Star className="h-4 w-4 inline text-muted-foreground/40" />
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
                              <DropdownMenuItem onClick={() => openEdit(product)}>
                                <Pencil className="h-4 w-4" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => toggleActive(product)}>
                                <Power className="h-4 w-4" />{' '}
                                {product.active ? 'Deactivate' : 'Activate'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteId(product.id)}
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
        <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Product' : 'Create Product'}</DialogTitle>
            <DialogDescription>
              {editingId
                ? 'Update the product information below.'
                : 'Add a new product to your catalog.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                Name <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Wireless Headphones"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief description of the product..."
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="images">Image URLs (comma-separated)</Label>
              <Textarea
                id="images"
                rows={2}
                value={form.images}
                onChange={(e) => setForm({ ...form, images: e.target.value })}
                placeholder="/products/headphones.png, /products/earbuds.png"
              />
              <p className="text-xs text-muted-foreground">
                Separate multiple URLs with commas. First image is shown as the thumbnail.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="basePrice">
                  Base Price (EGP) <span className="text-destructive">*</span>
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
                <Label htmlFor="discount">Discount (EGP)</Label>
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
              <Label>Category</Label>
              <Select
                value={form.categoryId || 'none'}
                onValueChange={(v) =>
                  setForm({ ...form, categoryId: v === 'none' ? '' : v })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Uncategorized</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pr-3">
                <Label htmlFor="active" className="cursor-pointer">
                  Active
                </Label>
                <p className="text-xs text-muted-foreground">
                  Inactive products are hidden from marketers
                </p>
              </div>
              <Switch
                id="active"
                checked={form.active}
                onCheckedChange={(v) => setForm({ ...form, active: v })}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pr-3">
                <Label htmlFor="featured" className="cursor-pointer">
                  Featured
                </Label>
                <p className="text-xs text-muted-foreground">
                  Featured products are highlighted in the marketplace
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
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editingId ? 'Save Changes' : 'Create Product'}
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
            <AlertDialogTitle>Delete this product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The product will be permanently removed from the
              catalog and any related orders will keep their snapshot data.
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
