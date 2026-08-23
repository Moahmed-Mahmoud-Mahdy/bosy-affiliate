import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'
import { generateOrderNumber } from '@/lib/helpers'

// GET /api/orders - list orders
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') || ''
  const type = searchParams.get('type') || ''
  const search = searchParams.get('search') || ''

  const where: any = {}
  // BR-015: marketers only see their own orders
  if (user.role === 'MARKETER') {
    where.marketerId = user.id
  }
  if (status) where.orderStatus = status
  if (type) where.type = type
  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { customerName: { contains: search } },
      { customerPhone: { contains: search } },
    ]
  }

  const orders = await db.order.findMany({
    where,
    include: {
      product: true,
      marketer: { select: { id: true, name: true, email: true, phone: true } },
      shipping: true,
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ orders })
}

// POST /api/orders - create order (marketer only, must be approved)
export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MARKETER') {
    return NextResponse.json({ error: 'Marketer access required' }, { status: 403 })
  }
  // BR-001: marketer must be approved
  if (user.status !== 'APPROVED' && user.status !== 'ACTIVE') {
    return NextResponse.json({ error: 'Account not approved' }, { status: 403 })
  }

  const body = await req.json()
  const {
    type,
    // Customer data
    customerName, customerPhone, customerSecondaryPhone, customerGovernorate, customerCity, customerAddress, customerNotes, customerReference,
    // Product order
    productId, sellingPrice, shippingFee,
    // Commission order
    requestedProduct, description, attachments,
    // Payment
    paymentMethod, depositAmount,
  } = body

  if (!customerName || !customerPhone || !customerGovernorate || !customerCity || !customerAddress) {
    return NextResponse.json({ error: 'Customer data is required' }, { status: 400 })
  }

  let basePrice: number | null = null
  let marketerProfit = 0
  let actualCost: number | null = null
  let resolvedProductId: string | null = null
  let resolvedSellingPrice = Number(sellingPrice || 0)
  const resolvedShipping = Number(shippingFee || 0)
  const resolvedDeposit = Number(depositAmount || 0)

  if (type === 'PRODUCT') {
    if (!productId) return NextResponse.json({ error: 'Product ID is required for product orders' }, { status: 400 })
    const product = await db.product.findUnique({ where: { id: productId } })
    if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    if (!product.active) return NextResponse.json({ error: 'Product is not active' }, { status: 400 })

    basePrice = product.finalPrice
    // BR-003 & BR-004: selling price must be >= base price
    if (resolvedSellingPrice < basePrice) {
      return NextResponse.json({ error: `Selling price must be at least ${basePrice} EGP (base price)` }, { status: 400 })
    }
    marketerProfit = resolvedSellingPrice - basePrice // BR: profit = selling - base
    resolvedProductId = productId
  } else if (type === 'COMMISSION') {
    if (!requestedProduct) return NextResponse.json({ error: 'Requested product/service is required for commission orders' }, { status: 400 })
    // For commission orders, profit is determined by admin at approval (BR-017)
    // For now, profit = 0 until admin sets actualCost
    marketerProfit = 0
    actualCost = null
  } else {
    return NextResponse.json({ error: 'Invalid order type' }, { status: 400 })
  }

  const customerTotal = resolvedSellingPrice + resolvedShipping
  const remainingAmount = customerTotal - resolvedDeposit

  const order = await db.order.create({
    data: {
      orderNumber: await generateOrderNumber(),
      type,
      customerName,
      customerPhone,
      customerSecondaryPhone: customerSecondaryPhone || null,
      customerGovernorate,
      customerCity,
      customerAddress,
      customerNotes: customerNotes || null,
      customerReference: customerReference || null,
      productId: resolvedProductId,
      basePrice,
      sellingPrice: resolvedSellingPrice,
      marketerProfit,
      requestedProduct: requestedProduct || null,
      description: description || null,
      attachments: attachments ? JSON.stringify(attachments) : null,
      actualCost,
      shippingFee: resolvedShipping,
      customerTotal,
      depositAmount: resolvedDeposit,
      remainingAmount,
      orderStatus: 'PENDING',
      paymentMethod: paymentMethod || 'COD',
      paymentStatus: resolvedDeposit > 0 ? 'DEPOSIT_PENDING' : 'UNPAID',
      marketerId: user.id,
    },
    include: { product: true },
  })

  // Create pending wallet transaction for the earning (BR-006, BR-024)
  if (type === 'PRODUCT' && marketerProfit > 0) {
    const wallet = await db.wallet.findUnique({ where: { marketerId: user.id } })
    if (wallet) {
      await db.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'EARNING',
          amount: marketerProfit,
          status: 'PENDING',
          description: `Pending earnings from order ${order.orderNumber}`,
          orderId: order.id,
        },
      })
      await db.wallet.update({
        where: { id: wallet.id },
        data: {
          totalEarnings: { increment: marketerProfit },
          pendingEarnings: { increment: marketerProfit },
        },
      })
    }
  }

  // Notify admins
  const admins = await db.user.findMany({ where: { role: 'ADMIN' } })
  await db.notification.createMany({
    data: admins.map((a) => ({
      userId: a.id,
      title: type === 'COMMISSION' ? 'New Commission Order' : 'New Product Order',
      message: `Order ${order.orderNumber} requires your review.`,
      type: 'ORDER_STATUS',
      relatedEntityType: 'ORDER',
      relatedEntityId: order.id,
    })),
  })

  // Notify the marketer
  await db.notification.create({
    data: {
      userId: user.id,
      title: 'Order Submitted',
      message: `Your order ${order.orderNumber} has been submitted and is pending admin review.`,
      type: 'ORDER_STATUS',
      relatedEntityType: 'ORDER',
      relatedEntityId: order.id,
    },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'CREATE_ORDER',
      entity: 'Order',
      entityId: order.id,
      newValue: `Created ${type} order ${order.orderNumber}`,
    },
  })

  return NextResponse.json({ order })
}
