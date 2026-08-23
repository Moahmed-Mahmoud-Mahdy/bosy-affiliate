import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/products - list products (admin sees all, marketers see active only)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const categoryId = searchParams.get('categoryId') || ''
  const featuredOnly = searchParams.get('featured') === 'true'
  const activeOnly = searchParams.get('active') === 'true'

  const where: any = {}
  if (user.role === 'MARKETER') {
    where.active = true // BR-002: marketers only see active products
  } else if (activeOnly) {
    where.active = true
  }
  if (search) {
    where.name = { contains: search }
  }
  if (categoryId) {
    where.categoryId = categoryId
  }
  if (featuredOnly) {
    where.featured = true
  }

  const products = await db.product.findMany({
    where,
    include: { category: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ products })
}

// POST /api/products - create product (admin only)
export async function POST(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const body = await req.json()
  const { name, description, images, basePrice, discount, categoryId, active, featured } = body

  if (!name || basePrice == null) {
    return NextResponse.json({ error: 'Name and basePrice are required' }, { status: 400 })
  }

  const finalPrice = basePrice - (discount || 0)
  const product = await db.product.create({
    data: {
      name,
      description: description || '',
      images: JSON.stringify(images || []),
      basePrice: Number(basePrice),
      discount: Number(discount || 0),
      finalPrice,
      categoryId: categoryId || null,
      active: active !== false,
      featured: featured === true,
      createdById: user.id,
    },
    include: { category: true },
  })

  await db.auditLog.create({
    data: {
      userId: user.id,
      action: 'CREATE_PRODUCT',
      entity: 'Product',
      entityId: product.id,
      newValue: `Created: ${product.name}`,
    },
  })

  return NextResponse.json({ product })
}
