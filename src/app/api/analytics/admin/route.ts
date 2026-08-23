import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
  }

  // KPIs
  const totalProducts = await db.product.count()
  const activeProducts = await db.product.count({ where: { active: true } })
  const totalMarketers = await db.user.count({ where: { role: 'MARKETER' } })
  const activeMarketers = await db.user.count({ where: { role: 'MARKETER', status: 'APPROVED' } })
  const pendingMarketers = await db.user.count({ where: { role: 'MARKETER', status: 'PENDING' } })
  const totalOrders = await db.order.count()
  const pendingOrders = await db.order.count({ where: { orderStatus: 'PENDING' } })
  const completedOrders = await db.order.count({ where: { orderStatus: 'DELIVERED' } })
  const cancelledOrders = await db.order.count({
    where: { orderStatus: { in: ['CANCELLED', 'REJECTED'] } },
  })

  // Total sales (sum of customerTotal for delivered/approved orders)
  const salesAgg = await db.order.aggregate({
    where: { orderStatus: { in: ['DELIVERED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'PREPARING', 'APPROVED'] } },
    _sum: { customerTotal: true },
  })

  // Total marketer earnings
  const earningsAgg = await db.wallet.aggregate({
    _sum: { totalEarnings: true, pendingEarnings: true, availableBalance: true },
  })

  // Orders over time (last 7 days)
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  const recentOrders = await db.order.findMany({
    where: { createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true, orderStatus: true, type: true, customerTotal: true },
    orderBy: { createdAt: 'asc' },
  })

  // Group by day
  const ordersByDay: { date: string; count: number; revenue: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
    const dayStr = date.toISOString().split('T')[0]
    const dayOrders = recentOrders.filter(
      (o) => o.createdAt.toISOString().split('T')[0] === dayStr
    )
    ordersByDay.push({
      date: date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      count: dayOrders.length,
      revenue: dayOrders.reduce((sum, o) => sum + o.customerTotal, 0),
    })
  }

  // Best selling products (by delivered orders count)
  const bestSelling = await db.order.groupBy({
    by: ['productId'],
    where: { type: 'PRODUCT', orderStatus: 'DELIVERED', productId: { not: null } },
    _count: true,
    orderBy: { _count: { productId: 'desc' } },
    take: 5,
  })
  const bestSellingProducts = await Promise.all(
    bestSelling.map(async (b) => {
      const product = await db.product.findUnique({ where: { id: b.productId! }, select: { name: true, images: true } })
      return { ...b, product }
    })
  )

  // Most viewed products
  const mostViewed = await db.product.findMany({
    orderBy: { views: 'desc' },
    take: 5,
    select: { id: true, name: true, images: true, views: true, basePrice: true },
  })
  // Get sales count for each
  const mostViewedWithSales = await Promise.all(
    mostViewed.map(async (p) => {
      const salesCount = await db.order.count({
        where: { productId: p.id, orderStatus: 'DELIVERED' },
      })
      return { ...p, salesCount, conversionRate: p.views > 0 ? (salesCount / p.views) * 100 : 0 }
    })
  )

  // Recent registrations
  const recentMarketers = await db.user.findMany({
    where: { role: 'MARKETER' },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: { id: true, name: true, email: true, status: true, createdAt: true },
  })

  return NextResponse.json({
    kpis: {
      totalProducts,
      activeProducts,
      totalMarketers,
      activeMarketers,
      pendingMarketers,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalSales: salesAgg._sum.customerTotal || 0,
      totalMarketerEarnings: earningsAgg._sum.totalEarnings || 0,
      pendingMarketerEarnings: earningsAgg._sum.pendingEarnings || 0,
    },
    ordersByDay,
    bestSellingProducts,
    mostViewedProducts: mostViewedWithSales,
    recentMarketers,
  })
}
