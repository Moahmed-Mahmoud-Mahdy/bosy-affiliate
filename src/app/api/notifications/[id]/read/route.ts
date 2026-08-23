import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth'

// Mark a notification as read
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const notification = await db.notification.findUnique({ where: { id } })
  if (!notification) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (notification.userId !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const updated = await db.notification.update({
    where: { id },
    data: { read: true },
  })

  return NextResponse.json({ notification: updated })
}
