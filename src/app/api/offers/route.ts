import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const offers = await db.offer.findMany({
    include: { product: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ offers })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const body = await req.json()
  const { name, discountType, discountValue, startDate, endDate, active, productId } = body

  if (!name || !productId || discountValue == null) {
    return NextResponse.json({ error: 'Name, productId, and discountValue are required' }, { status: 400 })
  }

  const offer = await db.offer.create({
    data: {
      name,
      discountType: discountType || 'PERCENTAGE',
      discountValue: Number(discountValue),
      startDate: new Date(startDate || Date.now()),
      endDate: new Date(endDate || Date.now() + 7 * 24 * 60 * 60 * 1000),
      active: active !== false,
      productId,
    },
    include: { product: true },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'CREATE_OFFER',
      entity: 'Offer',
      entityId: offer.id,
      newValue: `Created: ${offer.name}`,
    },
  })

  return NextResponse.json({ offer })
}
