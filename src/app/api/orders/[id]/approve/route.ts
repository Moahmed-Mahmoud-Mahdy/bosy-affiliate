import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// POST /api/orders/[id]/approve - approve order (admin only)
// For commission orders, admin sets actualCost and profit is calculated (BR-017)
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()
  const { action, actualCost, rejectionReason, sellingPrice } = body

  const order = await db.order.findUnique({
    where: { id },
    include: { walletTransaction: true },
  })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  if (order.orderStatus !== 'PENDING') {
    return NextResponse.json({ error: 'Order is not pending' }, { status: 400 })
  }

  if (action === 'reject') {
    const updated = await db.order.update({
      where: { id },
      data: {
        orderStatus: 'REJECTED',
        rejectionReason: rejectionReason || 'Rejected by admin',
      },
    })

    // Cancel pending wallet transaction
    if (order.walletTransaction) {
      await db.walletTransaction.update({
        where: { id: order.walletTransaction.id },
        data: { status: 'CANCELLED' },
      })
      await db.wallet.update({
        where: { id: order.walletTransaction.walletId },
        data: {
          pendingEarnings: { decrement: order.walletTransaction.amount },
          totalEarnings: { decrement: order.walletTransaction.amount },
        },
      })
    }

    await db.notification.create({
      data: {
        userId: order.marketerId,
        title: 'Order Rejected',
        message: `Your order ${order.orderNumber} has been rejected. Reason: ${rejectionReason || 'Rejected by admin'}`,
        type: 'ORDER_STATUS',
        relatedEntityType: 'ORDER',
        relatedEntityId: id,
      },
    })

    await db.auditLog.create({
      data: {
        userId: user.id,
        action: 'REJECT_ORDER',
        entity: 'Order',
        entityId: id,
        newValue: 'REJECTED',
      },
    })

    return NextResponse.json({ order: updated })
  }

  // Approve
  const updates: any = {
    orderStatus: 'APPROVED',
    approvedAt: new Date(),
    approvedById: user.id,
  }

  // BR-011: freeze financial values at approval
  // For commission orders, admin sets actualCost and profit is calculated (BR-017)
  if (order.type === 'COMMISSION') {
    if (actualCost == null) {
      return NextResponse.json({ error: 'Actual cost is required to approve commission orders' }, { status: 400 })
    }
    const resolvedSellingPrice = sellingPrice != null ? Number(sellingPrice) : order.sellingPrice
    const profit = resolvedSellingPrice - Number(actualCost)
    updates.actualCost = Number(actualCost)
    updates.sellingPrice = resolvedSellingPrice
    updates.marketerProfit = profit
    updates.customerTotal = resolvedSellingPrice + order.shippingFee
    updates.remainingAmount = updates.customerTotal - order.depositAmount

    // Create pending wallet transaction for commission order earnings
    if (profit > 0) {
      const wallet = await db.wallet.findUnique({ where: { marketerId: order.marketerId } })
      if (wallet) {
        await db.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'EARNING',
            amount: profit,
            status: 'PENDING',
            description: `Pending earnings from commission order ${order.orderNumber}`,
            orderId: order.id,
          },
        })
        await db.wallet.update({
          where: { id: wallet.id },
          data: {
            totalEarnings: { increment: profit },
            pendingEarnings: { increment: profit },
          },
        })
      }
    }
  }

  const updated = await db.order.update({
    where: { id },
    data: updates,
    include: { product: true },
  })

  await db.notification.create({
    data: {
      userId: order.marketerId,
      title: 'Order Approved!',
      message: `Your order ${order.orderNumber} has been approved and is now being prepared.`,
      type: 'ORDER_STATUS',
      relatedEntityType: 'ORDER',
      relatedEntityId: id,
    },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'APPROVE_ORDER',
      entity: 'Order',
      entityId: id,
      oldValue: 'PENDING',
      newValue: order.type === 'COMMISSION' ? `APPROVED (Cost: ${actualCost}, Profit: ${updated.marketerProfit})` : 'APPROVED',
    },
  })

  return NextResponse.json({ order: updated })
}
