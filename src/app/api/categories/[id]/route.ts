import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { id } = await params
  const body = await req.json()

  const category = await db.category.update({
    where: { id },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.active !== undefined && { active: body.active }),
    },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'UPDATE_CATEGORY',
      entity: 'Category',
      entityId: id,
      newValue: category.name,
    },
  })

  return NextResponse.json({ category })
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
  await db.category.delete({ where: { id } })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'DELETE_CATEGORY',
      entity: 'Category',
      entityId: id,
    },
  })

  return NextResponse.json({ success: true })
}
