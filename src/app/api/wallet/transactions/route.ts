import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

export async function GET() {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  if (user.role === 'ADMIN') {
    // All transactions across all wallets
    const transactions = await db.walletTransaction.findMany({
      include: {
        wallet: { include: { marketer: { select: { name: true, email: true } } } },
        order: { select: { orderNumber: true, type: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
    return NextResponse.json({ transactions })
  }

  // Marketer
  const wallet = await db.wallet.findUnique({
    where: { marketerId: user.id },
    include: {
      transactions: {
        include: { order: { select: { orderNumber: true, type: true } } },
        orderBy: { createdAt: 'desc' },
      },
    },
  })

  return NextResponse.json({ wallet, transactions: wallet?.transactions || [] })
}
