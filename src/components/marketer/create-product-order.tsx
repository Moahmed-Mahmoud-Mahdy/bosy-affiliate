'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
import { EmptyState } from '@/components/shared/empty-state'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import { useUIStore } from '@/stores/ui-store'
import { formatEGP, GOVERNORATES } from '@/lib/status-config'
import {
  ArrowLeft,
  Package,
  ShoppingBag,
  User,
  Wallet,
  Receipt,
  ImageIcon,
  TrendingUp,
  Truck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Banknote,
  PiggyBank,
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
  category: CategoryRef | null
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

interface CustomerForm {
  name: string
  phone: string
  secondaryPhone: string
  governorate: string
  city: string
  address: string
  notes: string
}

const emptyCustomer: CustomerForm = {
  name: '',
  phone: '',
  secondaryPhone: '',
  governorate: '',
  city: '',
  address: '',
  notes: '',
}

export function CreateProductOrder() {
  const { params, setView } = useUIStore()
  const productId: string | undefined = params?.productId

  const [product, setProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  const [sellingPrice, setSellingPrice] = useState('')
  const [shippingFee, setShippingFee] = useState('60')
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'DEPOSIT'>('COD')
  const [depositAmount, setDepositAmount] = useState('0')
  const [customer, setCustomer] = useState<CustomerForm>(emptyCustomer)
  const [submitting, setSubmitting] = useState(false)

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
        throw new Error(data.error || 'Failed to load product')
      }
      const data = await res.json()
      const p = data.product as Product
      setProduct(p)
      // Default selling price = final price (admin minimum) — encourage marketer to add margin
      setSellingPrice(String(p.finalPrice))
    } catch (e: any) {
      toast.error(e.message || 'Failed to load product')
      setNotFound(true)
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    loadProduct()
  }, [loadProduct])

  const basePrice = product?.finalPrice || 0
  const sp = Number(sellingPrice || 0)
  const sf = Number(shippingFee || 0)
  const da = Number(depositAmount || 0)

  const profit = sp - basePrice
  const sellingPriceError = sp > 0 && sp < basePrice
  const customerTotal = sp + sf
  const remaining = customerTotal - da

  const customerErrors = useMemo(() => {
    const errs: Partial<Record<keyof CustomerForm, string>> = {}
    if (!customer.name.trim()) errs.name = 'Customer name is required'
    if (!customer.phone.trim()) errs.phone = 'Phone is required'
    if (!customer.governorate) errs.governorate = 'Governorate is required'
    if (!customer.city.trim()) errs.city = 'City is required'
    if (!customer.address.trim()) errs.address = 'Address is required'
    return errs
  }, [customer])

  const canSubmit =
    !!product &&
    sp > 0 &&
    !sellingPriceError &&
    Object.keys(customerErrors).length === 0 &&
    !submitting

  const handleSubmit = async () => {
    if (!product) return
    if (sp <= 0) {
      toast.error('Selling price must be greater than zero')
      return
    }
    if (sp < basePrice) {
      toast.error(
        `Selling price must be at least ${formatEGP(basePrice)} (base price)`
      )
      return
    }
    if (Object.keys(customerErrors).length > 0) {
      toast.error('Please fill in all required customer fields')
      return
    }
    if (paymentMethod === 'DEPOSIT' && da > customerTotal) {
      toast.error('Deposit cannot exceed the customer total')
      return
    }
    setSubmitting(true)
    try {
      const body = {
        type: 'PRODUCT',
        customerName: customer.name.trim(),
        customerPhone: customer.phone.trim(),
        customerSecondaryPhone: customer.secondaryPhone.trim() || undefined,
        customerGovernorate: customer.governorate,
        customerCity: customer.city.trim(),
        customerAddress: customer.address.trim(),
        customerNotes: customer.notes.trim() || undefined,
        productId: product.id,
        sellingPrice: sp,
        shippingFee: sf,
        paymentMethod,
        depositAmount: paymentMethod === 'DEPOSIT' ? da : 0,
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create order')
      toast.success('Order submitted successfully', {
        description: `Order ${data.order?.orderNumber || ''} is now pending review.`,
      })
      setView('my-orders')
    } catch (e: any) {
      toast.error(e.message || 'Failed to create order')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" disabled>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <PageHeader title="Create Product Order" description="Loading..." />
        <div className="grid gap-6 lg:grid-cols-3">
          <Skeleton className="h-48 lg:col-span-2" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-96 w-full" />
      </div>
    )
  }

  if (notFound || !product) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setView('marketplace')}>
          <ArrowLeft className="h-4 w-4" /> Back to Marketplace
        </Button>
        <Card>
          <CardContent className="p-0">
            <EmptyState
              icon={Package}
              title="Product not found"
              description="The product you are trying to order could not be loaded."
              action={
                <Button onClick={() => setView('marketplace')}>
                  Go to Marketplace
                </Button>
              }
            />
          </CardContent>
        </Card>
      </div>
    )
  }

  const images = parseImages(product.images)

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() =>
          setView('product-details', { productId: product.id })
        }
        className="-ml-2"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Product
      </Button>

      <PageHeader
        title="Create Product Order"
        description="Submit a new order for this product"
        icon={ShoppingBag}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Product Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="h-4 w-4 text-brand-gold" />
                Product Summary
              </CardTitle>
              <CardDescription>
                The product you are creating an order for.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="h-24 w-24 shrink-0 rounded-lg overflow-hidden bg-muted border border-border flex items-center justify-center">
                  {images[0] ? (
                    <img
                      src={images[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="h-6 w-6 text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <h3 className="font-semibold">{product.name}</h3>
                    {product.category && (
                      <Badge
                        variant="outline"
                        className="border-brand-gold/30 text-brand-gold bg-brand-gold/5"
                      >
                        {product.category.name}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {product.description || 'No description available.'}
                  </p>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Base price: </span>
                      <span className="font-medium">
                        {formatEGP(product.basePrice)}
                      </span>
                    </div>
                    {product.discount > 0 && (
                      <div>
                        <span className="text-muted-foreground">
                          Discount:{' '}
                        </span>
                        <span className="font-medium text-brand-red">
                          -{formatEGP(product.discount)}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-muted-foreground">
                        Your cost:{' '}
                      </span>
                      <span className="font-bold text-brand-gold">
                        {formatEGP(product.finalPrice)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Section 2: Pricing */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="h-4 w-4 text-brand-gold" />
                Pricing & Payment
              </CardTitle>
              <CardDescription>
                Set your selling price and payment method.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="selling-price">
                    Selling Price (EGP) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="selling-price"
                    type="number"
                    min={0}
                    step="0.01"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    aria-invalid={sellingPriceError}
                    placeholder="e.g. 2500"
                  />
                  <p
                    className={
                      'text-xs ' +
                      (sellingPriceError
                        ? 'text-destructive'
                        : 'text-muted-foreground')
                    }
                  >
                    {sellingPriceError
                      ? `Must be at least ${formatEGP(basePrice)} (base price).`
                      : `Minimum is ${formatEGP(basePrice)}.`}
                  </p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="shipping-fee">
                    Shipping Fee (EGP) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="shipping-fee"
                    type="number"
                    min={0}
                    step="0.01"
                    value={shippingFee}
                    onChange={(e) => setShippingFee(e.target.value)}
                    placeholder="60"
                  />
                  <p className="text-xs text-muted-foreground">
                    Charged to the customer.
                  </p>
                </div>
              </div>

              {/* Profit highlight */}
              <div
                className={
                  'rounded-lg p-4 border ' +
                  (profit > 0
                    ? 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900'
                    : 'bg-muted border-border')
                }
              >
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp
                    className={
                      'h-4 w-4 ' +
                      (profit > 0
                        ? 'text-emerald-600'
                        : 'text-muted-foreground')
                    }
                  />
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    Your profit
                  </span>
                </div>
                <p
                  className={
                    'text-2xl font-bold ' +
                    (profit > 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-muted-foreground')
                  }
                >
                  {profit > 0 ? formatEGP(profit) : '—'}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Profit = Selling Price − Your Cost ({formatEGP(basePrice)})
                </p>
              </div>

              <Separator />

              {/* Payment Method */}
              <div className="grid gap-2">
                <Label>Payment Method</Label>
                <RadioGroup
                  value={paymentMethod}
                  onValueChange={(v) =>
                    setPaymentMethod(v as 'COD' | 'DEPOSIT')
                  }
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <Label
                    htmlFor="pay-cod"
                    className={
                      'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ' +
                      (paymentMethod === 'COD'
                        ? 'border-brand-gold bg-brand-gold/5'
                        : 'border-border hover:bg-accent/50')
                    }
                  >
                    <RadioGroupItem
                      id="pay-cod"
                      value="COD"
                      className="mt-0.5"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Banknote className="h-4 w-4 text-brand-gold" />
                        <span className="font-medium text-sm">
                          Cash on Delivery
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Customer pays the full amount in cash upon delivery.
                      </p>
                    </div>
                  </Label>
                  <Label
                    htmlFor="pay-deposit"
                    className={
                      'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ' +
                      (paymentMethod === 'DEPOSIT'
                        ? 'border-brand-gold bg-brand-gold/5'
                        : 'border-border hover:bg-accent/50')
                    }
                  >
                    <RadioGroupItem
                      id="pay-deposit"
                      value="DEPOSIT"
                      className="mt-0.5"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <PiggyBank className="h-4 w-4 text-brand-gold" />
                        <span className="font-medium text-sm">
                          Deposit
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Customer pays a deposit upfront; the rest on delivery.
                      </p>
                    </div>
                  </Label>
                </RadioGroup>
              </div>

              {paymentMethod === 'DEPOSIT' && (
                <div className="grid gap-2 sm:max-w-sm">
                  <Label htmlFor="deposit-amount">
                    Deposit Amount (EGP) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="deposit-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    placeholder="0"
                  />
                  <p className="text-xs text-muted-foreground">
                    Customer pays{' '}
                    <span className="font-medium text-foreground">
                      {formatEGP(da)}
                    </span>{' '}
                    now and{' '}
                    <span className="font-medium text-foreground">
                      {formatEGP(Math.max(remaining, 0))}
                    </span>{' '}
                    on delivery.
                  </p>
                  {da > customerTotal && (
                    <p className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      Deposit cannot exceed the customer total (
                      {formatEGP(customerTotal)}).
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Section 3: Customer Data */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-brand-gold" />
                Customer Data
              </CardTitle>
              <CardDescription>
                Delivery information for this order.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="cust-name">
                    Customer Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cust-name"
                    value={customer.name}
                    onChange={(e) =>
                      setCustomer({ ...customer, name: e.target.value })
                    }
                    aria-invalid={!!customerErrors.name}
                    placeholder="Khaled Mostafa"
                  />
                  {customerErrors.name && (
                    <p className="text-xs text-destructive">
                      {customerErrors.name}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cust-phone">
                    Phone <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cust-phone"
                    value={customer.phone}
                    onChange={(e) =>
                      setCustomer({ ...customer, phone: e.target.value })
                    }
                    aria-invalid={!!customerErrors.phone}
                    placeholder="+201000111222"
                  />
                  {customerErrors.phone && (
                    <p className="text-xs text-destructive">
                      {customerErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="cust-phone2">Secondary Phone (optional)</Label>
                  <Input
                    id="cust-phone2"
                    value={customer.secondaryPhone}
                    onChange={(e) =>
                      setCustomer({ ...customer, secondaryPhone: e.target.value })
                    }
                    placeholder="+201000111333"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cust-gov">
                    Governorate <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={customer.governorate}
                    onValueChange={(v) =>
                      setCustomer({ ...customer, governorate: v })
                    }
                  >
                    <SelectTrigger
                      id="cust-gov"
                      className="w-full"
                      aria-invalid={!!customerErrors.governorate}
                    >
                      <SelectValue placeholder="Select governorate" />
                    </SelectTrigger>
                    <SelectContent>
                      {GOVERNORATES.map((g) => (
                        <SelectItem key={g} value={g}>
                          {g}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {customerErrors.governorate && (
                    <p className="text-xs text-destructive">
                      {customerErrors.governorate}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2">
                  <Label htmlFor="cust-city">
                    City <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cust-city"
                    value={customer.city}
                    onChange={(e) =>
                      setCustomer({ ...customer, city: e.target.value })
                    }
                    aria-invalid={!!customerErrors.city}
                    placeholder="Nasr City"
                  />
                  {customerErrors.city && (
                    <p className="text-xs text-destructive">
                      {customerErrors.city}
                    </p>
                  )}
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="cust-address">
                    Address <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="cust-address"
                    value={customer.address}
                    onChange={(e) =>
                      setCustomer({ ...customer, address: e.target.value })
                    }
                    aria-invalid={!!customerErrors.address}
                    placeholder="Street, building, floor, apartment"
                  />
                  {customerErrors.address && (
                    <p className="text-xs text-destructive">
                      {customerErrors.address}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="cust-notes">Notes (optional)</Label>
                <Textarea
                  id="cust-notes"
                  rows={3}
                  value={customer.notes}
                  onChange={(e) =>
                    setCustomer({ ...customer, notes: e.target.value })
                  }
                  placeholder="Any special instructions for delivery, landmark, etc."
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right column: Order Summary */}
        <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Receipt className="h-4 w-4 text-brand-gold" />
                Order Summary
              </CardTitle>
              <CardDescription>
                Review before submitting the order.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Order Type</span>
                <Badge
                  variant="outline"
                  className="border-brand-gold/30 text-brand-gold"
                >
                  Product
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Selling Price</span>
                <span className="font-medium">{formatEGP(sp)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Your Cost</span>
                <span className="font-medium">{formatEGP(basePrice)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Truck className="h-3.5 w-3.5" />
                  Shipping Fee
                </span>
                <span className="font-medium">{formatEGP(sf)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Customer Total</span>
                <span className="font-semibold">{formatEGP(customerTotal)}</span>
              </div>
              <div className="rounded-lg p-3 border bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-900">
                <div className="flex items-center gap-2 mb-0.5">
                  <TrendingUp className="h-4 w-4 text-emerald-600" />
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    Your profit
                  </span>
                </div>
                <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                  {profit > 0 ? formatEGP(profit) : formatEGP(0)}
                </p>
              </div>
              {paymentMethod === 'DEPOSIT' && (
                <>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Deposit</span>
                    <span className="font-medium">{formatEGP(da)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Remaining</span>
                    <span className="font-medium">
                      {formatEGP(Math.max(remaining, 0))}
                    </span>
                  </div>
                </>
              )}
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Payment</span>
                <span className="font-medium">
                  {paymentMethod === 'COD'
                    ? 'Cash on Delivery'
                    : 'Deposit'}
                </span>
              </div>
              <div className="flex items-start gap-2 text-xs text-muted-foreground p-3 rounded-md bg-muted">
                <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-brand-gold" />
                <span>
                  Order will be created with status{' '}
                  <span className="font-medium text-foreground">Pending</span>{' '}
                  and reviewed by admin before shipping.
                </span>
              </div>
              <Button
                onClick={handleSubmit}
                disabled={!canSubmit}
                className="w-full bg-brand-brown text-brand-cream hover:bg-brand-brown/90"
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                Submit Order
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() =>
                  setView('product-details', { productId: product.id })
                }
                disabled={submitting}
              >
                Cancel
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
