'use client'

import { useState, useMemo } from 'react'
import { PageHeader } from '@/components/shared/page-header'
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
  Sparkles,
  User,
  Wallet,
  Receipt,
  Truck,
  AlertCircle,
  Loader2,
  Info,
  Banknote,
  PiggyBank,
  PackageSearch,
} from 'lucide-react'

interface CommissionForm {
  requestedProduct: string
  description: string
  sellingPrice: string
  shippingFee: string
  paymentMethod: 'COD' | 'DEPOSIT'
  depositAmount: string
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

const emptyForm: CommissionForm = {
  requestedProduct: '',
  description: '',
  sellingPrice: '',
  shippingFee: '80',
  paymentMethod: 'COD',
  depositAmount: '0',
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

export function CreateCommissionOrder() {
  const { setView } = useUIStore()
  const [form, setForm] = useState<CommissionForm>(emptyForm)
  const [customer, setCustomer] = useState<CustomerForm>(emptyCustomer)
  const [submitting, setSubmitting] = useState(false)

  const sp = Number(form.sellingPrice || 0)
  const sf = Number(form.shippingFee || 0)
  const da = Number(form.depositAmount || 0)

  const customerTotal = sp + sf
  const remaining = customerTotal - da

  const formErrors = useMemo(() => {
    const errs: Partial<Record<keyof CommissionForm, string>> = {}
    if (!form.requestedProduct.trim())
      errs.requestedProduct = 'Requested product / service is required'
    if (!form.description.trim() || form.description.trim().length < 10)
      errs.description = 'Please provide a detailed description (min 10 chars)'
    if (sp <= 0) errs.sellingPrice = 'Selling price must be greater than zero'
    if (sf < 0) errs.shippingFee = 'Shipping fee cannot be negative'
    return errs
  }, [form, sp, sf])

  const customerErrors = useMemo(() => {
    const errs: Partial<Record<keyof CustomerForm, string>> = {}
    if (!customer.name.trim()) errs.name = 'Customer name is required'
    if (!customer.phone.trim()) errs.phone = 'Phone is required'
    if (!customer.governorate) errs.governorate = 'Governorate is required'
    if (!customer.city.trim()) errs.city = 'City is required'
    if (!customer.address.trim()) errs.address = 'Address is required'
    return errs
  }, [customer])

  const depositTooHigh =
    form.paymentMethod === 'DEPOSIT' && da > customerTotal

  const canSubmit =
    Object.keys(formErrors).length === 0 &&
    Object.keys(customerErrors).length === 0 &&
    !depositTooHigh &&
    !submitting

  const handleSubmit = async () => {
    if (Object.keys(formErrors).length > 0) {
      toast.error('Please complete the requested product section')
      return
    }
    if (Object.keys(customerErrors).length > 0) {
      toast.error('Please complete all required customer fields')
      return
    }
    if (depositTooHigh) {
      toast.error('Deposit cannot exceed the customer total')
      return
    }
    setSubmitting(true)
    try {
      const body = {
        type: 'COMMISSION',
        customerName: customer.name.trim(),
        customerPhone: customer.phone.trim(),
        customerSecondaryPhone: customer.secondaryPhone.trim() || undefined,
        customerGovernorate: customer.governorate,
        customerCity: customer.city.trim(),
        customerAddress: customer.address.trim(),
        customerNotes: customer.notes.trim() || undefined,
        requestedProduct: form.requestedProduct.trim(),
        description: form.description.trim(),
        sellingPrice: sp,
        shippingFee: sf,
        paymentMethod: form.paymentMethod,
        depositAmount: form.paymentMethod === 'DEPOSIT' ? da : 0,
      }
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create order')
      toast.success('Commission request submitted', {
        description: `Order ${data.order?.orderNumber || ''} is now pending admin review.`,
      })
      setView('my-orders')
    } catch (e: any) {
      toast.error(e.message || 'Failed to create commission order')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView('marketplace')}
        className="-ml-2"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Marketplace
      </Button>

      <PageHeader
        title="Create Commission Order"
        description="For special requests not in the marketplace"
        icon={Sparkles}
      />

      {/* Info banner */}
      <Card className="border-brand-gold/30 bg-gradient-to-br from-brand-gold/5 to-transparent">
        <CardContent className="p-4 sm:p-6">
          <div className="flex gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-gold/15 text-brand-gold">
              <Info className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h2 className="font-semibold text-sm sm:text-base">
                How commission orders work
              </h2>
              <p className="text-sm text-muted-foreground">
                Commission orders are for custom products/services. Admin will
                review and set the actual cost.{' '}
                <span className="font-medium text-foreground">
                  Your profit = Approved Selling Price − Approved Cost.
                </span>{' '}
                Profit is calculated by admin at approval and shown on your
                earnings page afterwards.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Requested Product/Service */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <PackageSearch className="h-4 w-4 text-brand-gold" />
                Requested Product / Service
              </CardTitle>
              <CardDescription>
                Describe the custom product or service the customer wants.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="requested">
                  Requested Product / Service{' '}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="requested"
                  value={form.requestedProduct}
                  onChange={(e) =>
                    setForm({ ...form, requestedProduct: e.target.value })
                  }
                  aria-invalid={!!formErrors.requestedProduct}
                  placeholder="e.g. Custom Gold Necklace"
                />
                {formErrors.requestedProduct && (
                  <p className="text-xs text-destructive">
                    {formErrors.requestedProduct}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label htmlFor="description">
                  Detailed Description <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="description"
                  rows={5}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  aria-invalid={!!formErrors.description}
                  placeholder="Provide as much detail as possible: specifications, materials, size, color, brand references, links, etc. Admin will use this to determine the actual cost."
                />
                <p className="text-xs text-muted-foreground">
                  {form.description.trim().length} characters · minimum 10
                </p>
                {formErrors.description && (
                  <p className="text-xs text-destructive">
                    {formErrors.description}
                  </p>
                )}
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
                Set the selling price and payment method for the customer.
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
                    value={form.sellingPrice}
                    onChange={(e) =>
                      setForm({ ...form, sellingPrice: e.target.value })
                    }
                    aria-invalid={!!formErrors.sellingPrice}
                    placeholder="e.g. 3000"
                  />
                  {formErrors.sellingPrice && (
                    <p className="text-xs text-destructive">
                      {formErrors.sellingPrice}
                    </p>
                  )}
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
                    value={form.shippingFee}
                    onChange={(e) =>
                      setForm({ ...form, shippingFee: e.target.value })
                    }
                    aria-invalid={!!formErrors.shippingFee}
                    placeholder="80"
                  />
                  {formErrors.shippingFee && (
                    <p className="text-xs text-destructive">
                      {formErrors.shippingFee}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Payment Method */}
              <div className="grid gap-2">
                <Label>Payment Method</Label>
                <RadioGroup
                  value={form.paymentMethod}
                  onValueChange={(v) =>
                    setForm({ ...form, paymentMethod: v as 'COD' | 'DEPOSIT' })
                  }
                  className="grid gap-3 sm:grid-cols-2"
                >
                  <Label
                    htmlFor="pay-cod"
                    className={
                      'flex items-start gap-3 rounded-lg border p-3 cursor-pointer transition-colors ' +
                      (form.paymentMethod === 'COD'
                        ? 'border-brand-gold bg-brand-gold/5'
                        : 'border-border hover:bg-accent/50')
                    }
                  >
                    <RadioGroupItem id="pay-cod" value="COD" className="mt-0.5" />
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
                      (form.paymentMethod === 'DEPOSIT'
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
                        <span className="font-medium text-sm">Deposit</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Customer pays a deposit upfront; the rest on delivery.
                      </p>
                    </div>
                  </Label>
                </RadioGroup>
              </div>

              {form.paymentMethod === 'DEPOSIT' && (
                <div className="grid gap-2 sm:max-w-sm">
                  <Label htmlFor="deposit-amount">
                    Deposit Amount (EGP) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="deposit-amount"
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.depositAmount}
                    onChange={(e) =>
                      setForm({ ...form, depositAmount: e.target.value })
                    }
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
                  {depositTooHigh && (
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
                      setCustomer({
                        ...customer,
                        secondaryPhone: e.target.value,
                      })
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
                Review before submitting the request.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Order Type</span>
                <Badge
                  variant="outline"
                  className="border-brand-gold/30 text-brand-gold"
                >
                  Commission
                </Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Selling Price</span>
                <span className="font-medium">{formatEGP(sp)}</span>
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
              {form.paymentMethod === 'DEPOSIT' && (
                <>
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
                  {form.paymentMethod === 'COD'
                    ? 'Cash on Delivery'
                    : 'Deposit'}
                </span>
              </div>
              <div className="rounded-md p-3 bg-brand-gold/5 border border-brand-gold/20 text-xs text-muted-foreground flex items-start gap-2">
                <Sparkles className="h-3.5 w-3.5 mt-0.5 shrink-0 text-brand-gold" />
                <span>
                  Your profit will be calculated by admin at approval based on
                  the actual cost they set.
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
                Submit Commission Request
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setView('marketplace')}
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
