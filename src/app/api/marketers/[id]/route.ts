import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET marketer details (admin)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const marketer = await db.user.findUnique({
    where: { id, role: 'MARKETER' },
    include: { wallet: true },
  })

  if (!marketer) return NextResponse.json({ error: 'Marketer not found' }, { status: 404 })

  const orders = await db.order.findMany({
    where: { marketerId: id },
    include: { product: true, shipping: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ marketer, orders })
}

// PATCH - approve/reject/activate/deactivate marketer
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const existing = await db.user.findUnique({ where: { id, role: 'MARKETER' } })
  if (!existing) return NextResponse.json({ error: 'Marketer not found' }, { status: 404 })

  const body = await req.json()
  const { status } = body

  if (!['PENDING', 'APPROVED', 'REJECTED', 'ACTIVE', 'INACTIVE'].includes(status)) {
    return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
  }

  const updated = await db.user.update({
    where: { id },
    data: { status },
  })

  // Notify the marketer
  const notificationMessages: Record<string, { title: string; message: string }> = {
    APPROVED: { title: 'Account Approved!', message: 'Your account has been approved. You can now start creating orders.' },
    REJECTED: { title: 'Account Rejected', message: 'Unfortunately, your registration has been rejected. Please contact support.' },
    ACTIVE: { title: 'Account Activated', message: 'Your account has been reactivated. Welcome back!' },
    INACTIVE: { title: 'Account Deactivated', message: 'Your account has been temporarily deactivated.' },
  }

  const msg = notificationMessages[status]
  if (msg) {
    await db.notification.create({
      data: {
        userId: id,
        title: msg.title,
        message: msg.message,
        type: status === 'APPROVED' || status === 'ACTIVE' ? 'REGISTRATION' : 'SYSTEM',
      },
    })
  }

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: `${status}_MARKETER`,
      entity: 'User',
      entityId: id,
      oldValue: existing.status,
      newValue: status,
    },
  })

  return NextResponse.json({ marketer: updated })
}
