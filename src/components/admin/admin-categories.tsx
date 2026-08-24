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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { useT } from '@/hooks/use-t'
import { formatNumber } from '@/lib/status-config'
import {
  FolderTree,
  Plus,
  Pencil,
  Trash2,
  MoreVertical,
  Loader2,
  Folder,
  Power,
  Package,
} from 'lucide-react'

interface Category {
  id: string
  name: string
  description: string | null
  active: boolean
  createdAt: string
  _count?: { products: number }
}

interface FormState {
  name: string
  description: string
  active: boolean
}

const emptyForm: FormState = { name: '', description: '', active: true }

export function AdminCategories() {
  const { t, locale } = useT()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const loadCategories = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/categories')
      const data = await res.json()
      setCategories(data.categories || [])
    } catch {
      toast.error(t('admin.categories.loadFailed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const activeCount = categories.filter((c) => c.active).length
  const totalProducts = categories.reduce(
    (sum, c) => sum + (c._count?.products || 0),
    0
  )

  const openCreate = () => {
    setForm(emptyForm)
    setEditingId(null)
    setDialogOpen(true)
  }

  const openEdit = (cat: Category) => {
    setForm({
      name: cat.name,
      description: cat.description || '',
      active: cat.active,
    })
    setEditingId(cat.id)
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error(t('admin.categories.nameRequired'))
      return
    }
    setSaving(true)
    try {
      const body = {
        name: form.name.trim(),
        description: form.description.trim(),
        active: form.active,
      }
      const url = editingId ? `/api/categories/${editingId}` : '/api/categories'
      const method = editingId ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || t('admin.categories.saveFailed'))
      toast.success(
        editingId ? t('admin.categories.updated') : t('admin.categories.created')
      )
      setDialogOpen(false)
      loadCategories()
    } catch (e: any) {
      toast.error(e.message || t('admin.categories.saveFailed'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/categories/${deleteId}`, { method: 'DELETE' })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || t('admin.categories.deleteFailed'))
      }
      toast.success(t('admin.categories.deleted'))
      setDeleteId(null)
      loadCategories()
    } catch (e: any) {
      toast.error(e.message || t('admin.categories.deleteFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const toggleActive = async (cat: Category) => {
    const next = !cat.active
    try {
      const res = await fetch(`/api/categories/${cat.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active: next }),
      })
      if (!res.ok) throw new Error(t('admin.categories.toggleFailed'))
      toast.success(next ? t('admin.products.activated') : t('admin.products.deactivated'))
      setCategories((prev) =>
        prev.map((c) => (c.id === cat.id ? { ...c, active: next } : c))
      )
    } catch (e: any) {
      toast.error(e.message || t('admin.categories.toggleFailed'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('admin.categories.title')}
        description={t('admin.categories.subtitle')}
        icon={FolderTree}
        action={
          <Button
            onClick={openCreate}
            className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
          >
            <Plus className="h-4 w-4" /> {t('admin.categories.addCategory')}
          </Button>
        }
      />

      {/* KPI Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title={t('admin.kpi.totalCategories')}
          value={formatNumber(categories.length, locale)}
          icon={Folder}
        />
        <KpiCard
          title={t('admin.kpi.activeCategories')}
          value={formatNumber(activeCount, locale)}
          icon={Power}
          variant="gold"
        />
        <KpiCard
          title={t('admin.kpi.linkedProducts')}
          value={formatNumber(totalProducts, locale)}
          icon={Package}
          variant="dark"
        />
      </div>

      {/* Categories Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <EmptyState
              icon={FolderTree}
              title={t('admin.categories.noCategories')}
              description={t('admin.categories.noCategoriesDesc')}
              action={
                <Button
                  onClick={openCreate}
                  className="bg-brand-gold text-brand-brown hover:bg-brand-gold/90"
                >
                  <Plus className="h-4 w-4" /> {t('admin.categories.addCategory')}
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10">
                  <TableRow>
                    <TableHead className="min-w-[200px]">{t('admin.categories.col.name')}</TableHead>
                    <TableHead className="min-w-[280px]">{t('admin.categories.col.description')}</TableHead>
                    <TableHead className="text-center">{t('admin.categories.col.productCount')}</TableHead>
                    <TableHead>{t('admin.categories.col.status')}</TableHead>
                    <TableHead className="text-end">{t('admin.categories.col.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-gold/10 text-brand-gold">
                            <Folder className="h-4 w-4" />
                          </div>
                          <span className="font-medium">{cat.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-muted-foreground line-clamp-2 max-w-md">
                          {cat.description || t('admin.categories.noDescription')}
                        </p>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary">
                          {cat._count?.products || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={cat.active ? 'default' : 'secondary'}
                          className={
                            cat.active
                              ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                              : ''
                          }
                        >
                          {cat.active ? t('common.active') : t('common.inactive')}
                        </Badge>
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
                            <DropdownMenuItem onClick={() => openEdit(cat)}>
                              <Pencil className="h-4 w-4" /> {t('common.edit')}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => toggleActive(cat)}>
                              <Power className="h-4 w-4" />{' '}
                              {cat.active ? t('admin.marketers.actions.deactivate') : t('admin.marketers.actions.activate')}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setDeleteId(cat.id)}
                            >
                              <Trash2 className="h-4 w-4" /> {t('common.delete')}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editingId ? t('admin.categories.editTitle') : t('admin.categories.createTitle')}</DialogTitle>
            <DialogDescription>
              {editingId
                ? t('admin.categories.editDesc')
                : t('admin.categories.createDesc')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name">
                {t('common.name')} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t('admin.categories.namePlaceholder')}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="description">{t('common.description')}</Label>
              <Textarea
                id="description"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t('admin.categories.descriptionPlaceholder')}
              />
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div className="pe-3">
                <Label htmlFor="active" className="cursor-pointer">
                  {t('admin.products.fields.active')}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {t('admin.categories.activeHint')}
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
              {editingId ? t('admin.categories.saveChanges') : t('admin.categories.createTitle')}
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
            <AlertDialogTitle>{t('admin.categories.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('admin.categories.deleteDesc')}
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
