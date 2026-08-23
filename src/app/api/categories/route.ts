import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const categories = await db.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  })

  return NextResponse.json({ categories })
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { name, description, active } = await req.json()
  if (!name) return NextResponse.json({ error: 'Name is required' }, { status: 400 })

  const category = await db.category.create({
    data: { name, description: description || '', active: active !== false },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'CREATE_CATEGORY',
      entity: 'Category',
      entityId: category.id,
      newValue: `Created: ${category.name}`,
    },
  })

  return NextResponse.json({ category })
}
