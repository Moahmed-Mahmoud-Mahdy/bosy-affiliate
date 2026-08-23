import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Admin sees aggregate wallet stats, marketers see their own
  if (user.role === 'ADMIN') {
    const marketers = await db.user.findMany({
      where: { role: 'MARKETER' },
      include: { wallet: true },
    })
    const totalEarnings = marketers.reduce((sum, m) => sum + (m.wallet?.totalEarnings || 0), 0)
    const pendingEarnings = marketers.reduce((sum, m) => sum + (m.wallet?.pendingEarnings || 0), 0)
    const availableBalance = marketers.reduce((sum, m) => sum + (m.wallet?.availableBalance || 0), 0)
    const withdrawnAmount = marketers.reduce((sum, m) => sum + (m.wallet?.withdrawnAmount || 0), 0)

    return NextResponse.json({
      wallet: { totalEarnings, pendingEarnings, availableBalance, withdrawnAmount },
      isAggregate: true,
    })
  }

  // Marketer
  let wallet = await db.wallet.findUnique({
    where: { marketerId: user.id },
    include: {
      transactions: {
        include: { order: { select: { orderNumber: true, type: true } } },
        orderBy: { createdAt: 'desc' },
        take: 50,
      },
    },
  })

  if (!wallet) {
    wallet = await db.wallet.create({
      data: { marketerId: user.id },
      include: { transactions: true },
    })
  }

  return NextResponse.json({ wallet })
}
