import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'MARKETER') {
    return NextResponse.json({ error: 'Marketer access required' }, { status: 403 })
  }

  const where = { marketerId: user.id }
  const totalOrders = await db.order.count({ where })
  const pendingOrders = await db.order.count({ where: { ...where, orderStatus: 'PENDING' } })
  const completedOrders = await db.order.count({ where: { ...where, orderStatus: 'DELIVERED' } })
  const cancelledOrders = await db.order.count({
    where: { ...where, orderStatus: { in: ['CANCELLED', 'REJECTED'] } },
  })

  const wallet = await db.wallet.findUnique({ where: { marketerId: user.id } })

  // Orders over time (last 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const recentOrders = await db.order.findMany({
    where: { ...where, createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true, orderStatus: true, marketerProfit: true },
    orderBy: { createdAt: 'asc' },
  })

  const ordersByDay: { date: string; count: number; earnings: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const dayStr = date.toISOString().split('T')[0]
    const dayOrders = recentOrders.filter(
      (o) => o.createdAt.toISOString().split('T')[0] === dayStr
    )
    ordersByDay.push({
      date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      count: dayOrders.length,
      earnings: dayOrders.reduce((sum, o) => sum + o.marketerProfit, 0),
    })
  }

  // Top products for this marketer
  const topProductsAgg = await db.order.groupBy({
    by: ['productId'],
    where: { ...where, type: 'PRODUCT', productId: { not: null }, orderStatus: 'DELIVERED' },
    _count: true,
    _sum: { marketerProfit: true },
    orderBy: { _count: { productId: 'desc' } },
    take: 5,
  })
  const topProducts = await Promise.all(
    topProductsAgg.map(async (t) => {
      const product = await db.product.findUnique({ where: { id: t.productId! }, select: { name: true, images: true } })
      return { ...t, product }
    })
  )

  // Order status distribution
  const statusDistribution = await db.order.groupBy({
    by: ['orderStatus'],
    where,
    _count: true,
  })

  return NextResponse.json({
    kpis: {
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      pendingEarnings: wallet?.pendingEarnings || 0,
      availableBalance: wallet?.availableBalance || 0,
      totalEarnings: wallet?.totalEarnings || 0,
    },
    ordersByDay,
    topProducts,
    statusDistribution,
  })
}
