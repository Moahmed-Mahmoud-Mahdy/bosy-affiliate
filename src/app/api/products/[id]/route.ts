import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const product = await db.product.findUnique({
    where: { id },
    include: { category: true, offers: { where: { active: true } } },
  })

  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  // Increment views (BR-30: track product views)
  await db.product.update({
    where: { id },
    data: { views: { increment: 1 } },
  })

  return NextResponse.json({ product })
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const existing = await db.product.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  const body = await req.json()
  const { name, description, images, basePrice, discount, categoryId, active, featured } = body

  const finalPrice = basePrice != null ? basePrice - (discount || 0) : existing.finalPrice

  const product = await db.product.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(images !== undefined && { images: JSON.stringify(images) }),
      ...(basePrice !== undefined && { basePrice: Number(basePrice) }),
      ...(discount !== undefined && { discount: Number(discount) }),
      finalPrice,
      ...(categoryId !== undefined && { categoryId: categoryId || null }),
      ...(active !== undefined && { active }),
      ...(featured !== undefined && { featured }),
    },
    include: { category: true },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'UPDATE_PRODUCT',
      entity: 'Product',
      entityId: product.id,
      oldValue: existing.name,
      newValue: product.name,
    },
  })

  return NextResponse.json({ product })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const product = await db.product.delete({ where: { id } })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'DELETE_PRODUCT',
      entity: 'Product',
      entityId: id,
      newValue: `Deleted: ${product.name}`,
    },
  })

  return NextResponse.json({ success: true })
}
