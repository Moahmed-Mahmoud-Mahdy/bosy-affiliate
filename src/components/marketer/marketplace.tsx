'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { formatEGP } from '@/lib/status-config'
import {
  Store,
  Search,
  Star,
  Eye,
  ImageIcon,
  Sparkles,
  ChevronRight,
  ArrowLeft,
  Loader2,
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

function parseImages(images: string): string[] {
  if (!images) return []
  try {
    const parsed = JSON.parse(images)
    return Array.isArray(parsed) ? parsed.filter(Boolean) : []
  } catch {
    return []
  }
}

function ProductImage({
  src,
  alt,
  className,
}: {
  src?: string
  alt: string
  className?: string
}) {
  const [errored, setErrored] = useState(false)
  if (!src || errored) {
    return (
      <div
        className={
          'flex items-center justify-center bg-muted text-muted-foreground ' +
          (className || '')
        }
      >
        <ImageIcon className="h-8 w-8" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setErrored(true)}
      className={className}
    />
  )
}

function ProductCard({ product }: { product: Product }) {
  const { t, locale } = useT()
  const { setView } = useUIStore()
  const images = parseImages(product.images)

  return (
    <Card className="overflow-hidden p-0 gap-0 hover:shadow-md transition-shadow">
      <button
        onClick={() => setView('product-details', { productId: product.id })}
        className="block w-full text-start"
        aria-label={t('marketplace.viewDetails')}
      >
        <div className="aspect-square w-full overflow-hidden bg-muted relative">
          <ProductImage
            src={images[0]}
            alt={product.name}
            className="h-full w-full object-cover"
          />
          {product.featured && (
            <div className="absolute top-2 start-2">
              <Badge className="bg-brand-gold/95 text-brand-brown shadow-sm">
                <Star className="h-3 w-3 fill-current" /> {t('common.featured')}
              </Badge>
            </div>
          )}
          {product.discount > 0 && (
            <div className="absolute top-2 end-2">
              <Badge className="bg-brand-red text-white shadow-sm" dir="ltr">
                -{formatEGP(product.discount, locale)}
              </Badge>
            </div>
          )}
        </div>
      </button>
      <CardContent className="p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          {product.category ? (
            <Badge
              variant="outline"
              className="border-brand-gold/30 text-brand-gold bg-brand-gold/5"
            >
              {product.category.name}
            </Badge>
          ) : (
            <span className="text-xs text-muted-foreground">{t('marketplace.uncategorized')}</span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Eye className="h-3 w-3" />
            {product.views}
          </span>
        </div>
        <h3 className="font-semibold text-sm sm:text-base leading-snug line-clamp-1">
          {product.name}
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2 min-h-[2rem]">
          {product.description || t('marketplace.noDescription')}
        </p>
        <div className="flex items-end justify-between pt-1">
          <div>
            <p className="text-[11px] text-muted-foreground">{t('marketplace.basePriceLabel')}</p>
            <p className="font-bold text-brand-gold text-base sm:text-lg leading-none" dir="ltr">
              {formatEGP(product.finalPrice, locale)}
            </p>
          </div>
          {product.discount > 0 && (
            <span className="text-xs text-muted-foreground line-through" dir="ltr">
              {formatEGP(product.basePrice, locale)}
            </span>
          )}
        </div>
        <div className="flex gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() =>
              setView('product-details', { productId: product.id })
            }
          >
            <Eye className="h-3.5 w-3.5" /> {t('marketplace.detailsBtn')}
          </Button>
          <Button
            size="sm"
            className="flex-1 bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
            onClick={() =>
              setView('create-product-order', { productId: product.id })
            }
          >
            {t('marketplace.marketBtn')} <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden p-0 gap-0">
      <Skeleton className="aspect-square w-full rounded-none" />
      <CardContent className="p-4 space-y-2">
        <Skeleton className="h-5 w-20" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-6 w-1/2 mt-2" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-8 flex-1" />
          <Skeleton className="h-8 flex-1" />
        </div>
      </CardContent>
    </Card>
  )
}

export function Marketplace() {
  const { t, locale } = useT()
  const { setView } = useUIStore()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<CategoryRef[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [featuredOnly, setFeaturedOnly] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [productsRes, categoriesRes] = await Promise.all([
        fetch('/api/products?active=true'),
        fetch('/api/categories'),
      ])
      const productsData = await productsRes.json()
      const categoriesData = await categoriesRes.json()
      setProducts(productsData.products || [])
      setCategories(
        (categoriesData.categories || []).filter((c: any) => c.active !== false)
      )
    } catch {
      toast.error(t('marketplace.failedToLoad'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadData()
  }, [loadData])

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured),
    [products]
  )

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (search) {
        const q = search.toLowerCase()
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.description?.toLowerCase().includes(q)
        )
          return false
      }
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter)
        return false
      if (featuredOnly && !p.featured) return false
      return true
    })
  }, [products, search, categoryFilter, featuredOnly])

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('marketplace.title')}
        description={t('marketplace.subtitle')}
        icon={Store}
        action={
          <Button
            variant="outline"
            onClick={() => setView('create-commission-order')}
          >
            <Sparkles className="h-4 w-4" /> {t('nav.commissionOrder')}
          </Button>
        }
      />

      {/* Featured Section */}
      {!loading && featuredProducts.length > 0 && !featuredOnly && (
        <Card className="border-brand-gold/20 bg-gradient-to-br from-brand-gold/5 to-transparent">
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
                  <Star className="h-4 w-4 fill-current" />
                </div>
                <div>
                  <h2 className="font-semibold text-base sm:text-lg">
                    {t('marketplace.featuredProducts')}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {t('marketplace.featuredDesc')}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-brand-gold"
                onClick={() => setFeaturedOnly(true)}
              >
                {t('common.viewAll')} <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {featuredProducts.slice(0, 5).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('marketplace.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="ps-9"
                aria-label={t('common.search')}
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-full sm:w-[220px]">
                <SelectValue placeholder={t('marketplace.allCategories')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('marketplace.allCategories')}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex items-center gap-2 px-3 py-1.5 border rounded-md">
              <Switch
                checked={featuredOnly}
                onCheckedChange={setFeaturedOnly}
                id="featured-only"
              />
              <Label
                htmlFor="featured-only"
                className="text-sm cursor-pointer whitespace-nowrap"
              >
                {t('marketplace.featuredOnly')}
              </Label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Product Grid */}
      {loading ? (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Store}
              title={
                products.length === 0
                  ? t('marketplace.noProducts')
                  : t('marketplace.noProductsMatch')
              }
              description={
                products.length === 0
                  ? t('marketplace.noActiveProductsDesc')
                  : t('marketplace.noProductsMatchDesc')
              }
              action={
                (search ||
                  categoryFilter !== 'all' ||
                  featuredOnly) && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSearch('')
                      setCategoryFilter('all')
                      setFeaturedOnly(false)
                    }}
                  >
                    <ArrowLeft className="h-4 w-4" /> {t('common.clearFilters')}
                  </Button>
                )
              }
            />
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {t('marketplace.showing', {
                count: filtered.length,
                product: filtered.length === 1 ? t('marketplace.product') : t('marketplace.products'),
              })}
            </p>
          </div>
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
