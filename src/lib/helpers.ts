// Server-side helpers
import { db } from '@/lib/db'

// Generate a human-readable order number: BA-10001, BA-10002...
export async function generateOrderNumber(): Promise<string> {
  const count = await db.order.count()
  return `BA-${(10001 + count).toString()}`
}

export { formatEGP, formatNumber, formatDate, formatDateTime, GOVERNORATES, parseJSON } from './status-config'
