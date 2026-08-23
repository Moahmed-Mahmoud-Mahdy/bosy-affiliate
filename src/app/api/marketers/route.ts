import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// GET /api/marketers - list all marketers (admin only)
export async function GET(req: NextRequest) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status') || ''
  const search = searchParams.get('search') || ''

  const where: any = { role: 'MARKETER' }
  if (status) where.status = status
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
      { phone: { contains: search } },
    ]
  }

  const marketers = await db.user.findMany({
    where,
    include: {
      wallet: true,
      _count: { select: { orders: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  // Get order counts per status
  const marketersWithStats = await Promise.all(
    marketers.map(async (m) => {
      const stats = await db.order.groupBy({
        by: ['orderStatus'],
        where: { marketerId: m.id },
        _count: true,
      })
      const completed = stats.find((s) => s.orderStatus === 'DELIVERED')?._count || 0
      const cancelled = (stats.find((s) => s.orderStatus === 'CANCELLED')?._count || 0) +
                        (stats.find((s) => s.orderStatus === 'REJECTED')?._count || 0)
      return {
        ...m,
        totalOrders: m._count.orders,
        completedOrders: completed,
        cancelledOrders: cancelled,
      }
    })
  )

  return NextResponse.json({ marketers: marketersWithStats })
}
