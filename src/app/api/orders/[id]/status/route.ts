import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// PATCH /api/orders/[id]/status - update order status (admin only, except marketer can cancel pending)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { orderStatus, paymentStatus, shippingCompany, trackingNumber, shippingStatus, notes, reason } = body

  const order = await db.order.findUnique({
    where: { id },
    include: { shipping: true, walletTransaction: true },
  })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  // Marketer can only cancel their own pending orders
  if (user.role === 'MARKETER') {
    if (order.marketerId !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (orderStatus !== 'CANCELLED') {
      return NextResponse.json({ error: 'Marketers can only cancel orders' }, { status: 403 })
    }
    if (order.orderStatus !== 'PENDING') {
      return NextResponse.json({ error: 'Only pending orders can be cancelled by marketer' }, { status: 400 })
    }
  }

  const oldStatus = order.orderStatus
  const updates: any = {}
  if (orderStatus) updates.orderStatus = orderStatus
  if (paymentStatus) updates.paymentStatus = paymentStatus
  if (orderStatus === 'CANCELLED' && reason) updates.cancellationReason = reason

  // Handle shipping status
  if (shippingCompany || trackingNumber || shippingStatus || notes) {
    if (order.shipping) {
      const shippingUpdates: any = {}
      if (shippingCompany) shippingUpdates.shippingCompany = shippingCompany
      if (trackingNumber) shippingUpdates.trackingNumber = trackingNumber
      if (shippingStatus) {
        shippingUpdates.shippingStatus = shippingStatus
        if (shippingStatus === 'SHIPPED' && !order.shipping.shippedAt) shippingUpdates.shippedAt = new Date()
        if (shippingStatus === 'DELIVERED') shippingUpdates.deliveredAt = new Date()
      }
      if (notes) shippingUpdates.notes = notes
      await db.shipping.update({ where: { orderId: id }, data: shippingUpdates })
    } else {
      await db.shipping.create({
        data: {
          orderId: id,
          shippingCompany: shippingCompany || null,
          trackingNumber: trackingNumber || null,
          shippingStatus: shippingStatus || 'PENDING',
          notes: notes || null,
          shippedAt: shippingStatus === 'SHIPPED' ? new Date() : null,
          deliveredAt: shippingStatus === 'DELIVERED' ? new Date() : null,
        },
      })
    }
  }

  // BR-006: when delivered, move earnings from pending to available
  if (orderStatus === 'DELIVERED' && oldStatus !== 'DELIVERED') {
    if (order.paymentStatus === 'UNPAID' || order.paymentStatus === 'DEPOSIT_PENDING') {
      updates.paymentStatus = order.depositAmount > 0 ? 'PAID' : 'PAID'
    }

    const wt = await db.walletTransaction.findUnique({ where: { orderId: id } })
    if (wt && wt.status === 'PENDING') {
      await db.walletTransaction.update({
        where: { id: wt.id },
        data: { status: 'AVAILABLE' },
      })
      await db.wallet.update({
        where: { id: wt.walletId },
        data: {
          pendingEarnings: { decrement: wt.amount },
          availableBalance: { increment: wt.amount },
        },
      })
    }

    // Notify marketer
    await db.notification.create({
      data: {
        userId: order.marketerId,
        title: 'Order Delivered!',
        message: `Your order ${order.orderNumber} has been delivered. Earnings of ${order.marketerProfit} EGP are now available.`,
        type: 'EARNING',
        relatedEntityType: 'ORDER',
        relatedEntityId: id,
      },
    })
  }

  // BR-007: cancellation does not grant profit
  if (orderStatus === 'CANCELLED' && oldStatus !== 'CANCELLED') {
    const wt = await db.walletTransaction.findUnique({ where: { orderId: id } })
    if (wt && (wt.status === 'PENDING' || wt.status === 'AVAILABLE')) {
      await db.walletTransaction.update({
        where: { id: wt.id },
        data: { status: 'CANCELLED' },
      })
      if (wt.status === 'PENDING') {
        await db.wallet.update({
          where: { id: wt.walletId },
          data: {
            pendingEarnings: { decrement: wt.amount },
            totalEarnings: { decrement: wt.amount },
          },
        })
      } else {
        await db.wallet.update({
          where: { id: wt.walletId },
          data: {
            availableBalance: { decrement: wt.amount },
            totalEarnings: { decrement: wt.amount },
          },
        })
      }
    }
    await db.notification.create({
      data: {
        userId: order.marketerId,
        title: 'Order Cancelled',
        message: `Your order ${order.orderNumber} has been cancelled. ${reason || ''}`,
        type: 'ORDER_STATUS',
        relatedEntityType: 'ORDER',
        relatedEntityId: id,
      },
    })
  }

  // Rejection
  if (orderStatus === 'REJECTED' && reason) {
    updates.rejectionReason = reason
    const wt = await db.walletTransaction.findUnique({ where: { orderId: id } })
    if (wt) {
      await db.walletTransaction.update({
        where: { id: wt.id },
        data: { status: 'CANCELLED' },
      })
      await db.wallet.update({
        where: { id: wt.walletId },
        data: {
          pendingEarnings: { decrement: wt.amount },
          totalEarnings: { decrement: wt.amount },
        },
      })
    }
    await db.notification.create({
      data: {
        userId: order.marketerId,
        title: 'Order Rejected',
        message: `Your order ${order.orderNumber} has been rejected. Reason: ${reason}`,
        type: 'ORDER_STATUS',
        relatedEntityType: 'ORDER',
        relatedEntityId: id,
      },
    })
  }

  const updated = await db.order.update({ where: { id }, data: updates, include: { product: true, shipping: true } })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'UPDATE_ORDER_STATUS',
      entity: 'Order',
      entityId: id,
      oldValue: oldStatus,
      newValue: orderStatus || oldStatus,
    },
  })

  return NextResponse.json({ order: updated })
}
