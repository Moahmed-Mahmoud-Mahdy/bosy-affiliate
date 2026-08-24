'use client'

import { useState, useEffect, useCallback } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui-store'
import { useT } from '@/hooks/use-t'
import { formatEGP, formatDate } from '@/lib/status-config'
import {
  ArrowLeft,
  Package,
  Eye,
  Star,
  ImageIcon,
  ShoppingBag,
  Tag,
  Percent,
  Calculator,
  TrendingUp,
  Loader2,
} from 'lucide-react'

interface CategoryRef {
  id: string
  name: string
}

interface Offer {
  id: string
  name: string
  discountType: string
  discountValue: number
  startDate: string
  endDate: string
  active: boolean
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
  offers: Offer[]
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

function isOfferLive(offer: Offer): boolean {
  if (!offer.active) return false
  const now = new Date()
  const start = new Date(offer.startDate)
  const end = new Date(offer.endDate)
  return now >= start && now <= end
}

export function ProductDetails() {
  const { t, locale } = useT()
  const { params, setView } = useUIStore()
  const productId: string | undefined = params?.productId

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [activeImage, setActiveImage] = useState(0)
  const [sellingPriceInput, setSellingPriceInput] = useState('')

  const loadProduct = useCallback(async () => {
    if (!productId) {
      setNotFound(true)
      setLoading(false)
      return
    }
    setLoading(true)
    try {
      const res = await fetch(`/api/products/${productId}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || t('productDetails.notFound'))
      }
      const data = await res.json()
      const p = data.product as Product
      setProduct(p)
      // default selling price = finalPrice (no profit yet) — user can raise
      setSellingPriceInput(String(p?.finalPrice ?? ''))
    } catch (e: any) {
      toast.error(e.message || t('productDetails.notFound'))
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [productId, t])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  const images = product ? parseImages(product.images) : []
  const sellingPrice = Number(sellingPriceInput || 0)
  const finalPrice = product?.finalPrice || 0
  const profit = sellingPrice - finalPrice
  const profitValid = sellingPrice > 0 && profit >= 0

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" disabled>
          <ArrowLeft className="h-4 w-4" /> {t('productDetails.backToMarketplace')}
        </Button>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        </div>
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className="space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setView('marketplace')}
        >
          <ArrowLeft className="h-4 w-4" /> {t('productDetails.backToMarketplace')}
        </Button>
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Package}
              title={t('productDetails.notFound')}
              description={t('productDetails.notFoundDesc')}
              action={
                <Button onClick={() => setView('marketplace')}>
                  {t('productDetails.backToMarketplace')}
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView('marketplace')}
        className="-ms-2"
      >
        <ArrowLeft className="h-4 w-4" /> {t('productDetails.backToMarketplace')}
      </Button>

      <PageHeader
        title={product.name}
        description={`${t('productDetails.basePrice')} ${formatEGP(product.basePrice, locale)} · ${t('productDetails.finalPrice')} ${formatEGP(product.finalPrice, locale)}`}
        icon={Package}
        action={
          <Button
            onClick={() =>
              setView('create-product-order', { productId: product.id })
            }
            className="bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
          >
            <ShoppingBag className="h-4 w-4" /> {t('productDetails.createOrder')}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Image gallery */}
        <Card className="overflow-hidden p-0">
          <div className="aspect-square w-full bg-muted relative">
            {images[activeImage] ? (
              <img
                src={images[activeImage]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                <ImageIcon className="h-12 w-12" />
              </div>
            )}
            {product.featured && (
              <div className="absolute top-3 start-3">
                <Badge className="bg-brand-gold/95 text-brand-brown shadow-sm">
                  <Star className="h-3 w-3 fill-current" /> {t('common.featured')}
                </Badge>
              </div>
            )}
            {product.discount > 0 && (
              <div className="absolute top-3 end-3">
                <Badge className="bg-brand-red text-white shadow-sm">
                  {t('productDetails.saveLabel', { value: formatEGP(product.discount, locale) })}
                </Badge>
              </div>
            )}
          </div>
          {images.length > 1 && (
            <div className="p-3 flex gap-2 overflow-x-auto">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveImage(idx)}
                  className={
                    'h-16 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-colors ' +
                    (idx === activeImage
                      ? 'border-brand-gold'
                      : 'border-transparent hover:border-muted')
                  }
                  aria-label={`${idx + 1}`}
                >
                  <img
                    src={img}
                    alt={`${product.name} ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Right: Details */}
        <div className="space-y-4">
          {/* Quick info card */}
          <Card>
            <CardContent className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {product.category ? (
                  <Badge
                    variant="outline"
                    className="border-brand-gold/30 text-brand-gold bg-brand-gold/5"
                  >
                    <Tag className="h-3 w-3" />
                    {product.category.name}
                  </Badge>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    {t('marketplace.uncategorized')}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Eye className="h-3 w-3" />
                  {t('productDetails.views', { count: product.views })}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  {t('productDetails.addedOn', { date: formatDate(product.createdAt, locale) })}
                </span>
              </div>

              <div>
                <h2 className="text-lg font-semibold mb-1">{t('productDetails.description')}</h2>
                <p className="text-sm text-muted-foreground whitespace-pre-line">
                  {product.description || t('marketplace.noDescription')}
                </p>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">{t('productDetails.basePrice')}</p>
                  <p className="text-lg font-semibold" dir="ltr">
                    {formatEGP(product.basePrice, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{t('productDetails.discount')}</p>
                  <p className="text-lg font-semibold" dir="ltr">
                    {product.discount > 0
                      ? `- ${formatEGP(product.discount, locale)}`
                      : '—'}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-muted-foreground">
                    {t('productDetails.finalPriceHint')}
                  </p>
                  <p className="text-2xl font-bold text-brand-gold" dir="ltr">
                    {formatEGP(product.finalPrice, locale)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Profit calculator */}
          <Card className="border-brand-gold/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Calculator className="h-4 w-4 text-brand-gold" />
                {t('productDetails.profitCalculator')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-2">
                <Label htmlFor="selling-price">{t('productDetails.sellingPrice')}</Label>
                <Input
                  id="selling-price"
                  type="number"
                  min={0}
                  step="0.01"
                  value={sellingPriceInput}
                  onChange={(e) => setSellingPriceInput(e.target.value)}
                  placeholder={t('productDetails.sellingPricePlaceholder')}
                />
                <p className="text-xs text-muted-foreground">
                  {t('productDetails.sellingPriceHint', { price: formatEGP(finalPrice, locale) })}
                </p>
              </div>

              <div
                className={
                  'rounded-lg p-4 border ' +
                  (profitValid
                    ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900'
                    : 'bg-muted border-border')
                }
              >
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp
                    className={
                      'h-4 w-4 ' +
                      (profitValid ? 'text-emerald-600' : 'text-muted-foreground')
                    }
                  />
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    {t('productDetails.estimatedProfit')}
                  </span>
                </div>
                <p
                  className={
                    'text-2xl font-bold ' +
                    (profitValid
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-muted-foreground')
                  }
                  dir="ltr"
                >
                  {profitValid ? formatEGP(profit, locale) : '—'}
                </p>
                {sellingPrice > 0 && !profitValid && (
                  <p className="text-xs text-destructive mt-1">
                    {t('productDetails.sellingPriceError', { price: formatEGP(finalPrice, locale) })}
                  </p>
                )}
              </div>

              <Button
                className="w-full bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
                onClick={() =>
                  setView('create-product-order', { productId: product.id })
                }
              >
                <ShoppingBag className="h-4 w-4" /> {t('productDetails.createOrderForProduct')}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Offers */}
      {product.offers && product.offers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Percent className="h-4 w-4 text-brand-gold" />
              {t('productDetails.activeOffers')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {product.offers.map((offer) => {
                const live = isOfferLive(offer)
                return (
                  <div
                    key={offer.id}
                    className={
                      'rounded-lg border p-4 ' +
                      (live
                        ? 'border-brand-gold/30 bg-brand-gold/5'
                        : 'border-border opacity-70')
                    }
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-sm">{offer.name}</p>
                      <Badge
                        variant={live ? 'default' : 'secondary'}
                        className={
                          live
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : ''
                        }
                      >
                        {live ? t('productDetails.offerLive') : t('productDetails.offerScheduled')}
                      </Badge>
                    </div>
                    <p className="text-xl font-bold text-brand-gold" dir="ltr">
                      {offer.discountType === 'PERCENTAGE'
                        ? t('productDetails.offPercent', { value: offer.discountValue })
                        : t('productDetails.offAmount', { value: formatEGP(offer.discountValue, locale) })}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1" dir="ltr">
                      {formatDate(offer.startDate, locale)} →{' '}
                      {formatDate(offer.endDate, locale)}
                    </p>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
