// Status configuration - safe for client and server
export const ORDER_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: 'bg-amber-100 text-amber-900 border-amber-300' },
  APPROVED: { label: 'Approved', color: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
  REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-900 border-red-300' },
  PREPARING: { label: 'Preparing', color: 'bg-blue-100 text-blue-900 border-blue-300' },
  SHIPPED: { label: 'Shipped', color: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', color: 'bg-purple-100 text-purple-900 border-purple-300' },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-600 text-white border-emerald-700' },
  CANCELLED: { label: 'Cancelled', color: 'bg-gray-200 text-gray-800 border-gray-400' },
  RETURNED: { label: 'Returned', color: 'bg-orange-100 text-orange-900 border-orange-300' },
  FAILED_DELIVERY: { label: 'Failed Delivery', color: 'bg-red-200 text-red-900 border-red-400' },
}

export const PAYMENT_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  UNPAID: { label: 'Unpaid', color: 'bg-gray-100 text-gray-800 border-gray-300' },
  DEPOSIT_PENDING: { label: 'Deposit Pending', color: 'bg-amber-100 text-amber-900 border-amber-300' },
  DEPOSIT_PAID: { label: 'Deposit Paid', color: 'bg-blue-100 text-blue-900 border-blue-300' },
  PARTIALLY_PAID: { label: 'Partially Paid', color: 'bg-purple-100 text-purple-900 border-purple-300' },
  PAID: { label: 'Paid', color: 'bg-emerald-600 text-white border-emerald-700' },
  REFUNDED: { label: 'Refunded', color: 'bg-orange-100 text-orange-900 border-orange-300' },
}

export const MARKETER_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: 'bg-amber-100 text-amber-900 border-amber-300' },
  APPROVED: { label: 'Approved', color: 'bg-emerald-600 text-white border-emerald-700' },
  REJECTED: { label: 'Rejected', color: 'bg-red-100 text-red-900 border-red-300' },
  ACTIVE: { label: 'Active', color: 'bg-emerald-600 text-white border-emerald-700' },
  INACTIVE: { label: 'Inactive', color: 'bg-gray-200 text-gray-800 border-gray-400' },
}

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_CONFIG)
export const PAYMENT_STATUSES = Object.keys(PAYMENT_STATUS_CONFIG)

// EGP currency formatter
export function formatEGP(amount: number, locale: 'en' | 'ar' = 'en'): string {
  const localeCode = locale === 'ar' ? 'ar-EG' : 'en-US'
  const num = new Intl.NumberFormat(localeCode, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
  return locale === 'ar' ? `${num} ج.م` : `${num} EGP`
}

export function formatNumber(n: number, locale: 'en' | 'ar' = 'en'): string {
  const localeCode = locale === 'ar' ? 'ar-EG' : 'en-US'
  return new Intl.NumberFormat(localeCode).format(n)
}

export function formatDate(date: Date | string, locale: 'en' | 'ar' = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const localeCode = locale === 'ar' ? 'ar-EG' : 'en-GB'
  return d.toLocaleDateString(localeCode, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(date: Date | string, locale: 'en' | 'ar' = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const localeCode = locale === 'ar' ? 'ar-EG' : 'en-GB'
  return d.toLocaleString(localeCode, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Egyptian governorates
export const GOVERNORATES = [
  'Cairo', 'Giza', 'Alexandria', 'Dakahlia', 'Red Sea', 'Beheira', 'Fayoum',
  'Gharbiya', 'Ismailia', 'Menofia', 'Minya', 'Qaliubiya', 'New Valley',
  'Suez', 'Aswan', 'Assiut', 'Beni Suef', 'Port Said', 'Damietta',
  'Sharkia', 'South Sinai', 'Kafr El Sheikh', 'Matrouh', 'Luxor',
  'Qena', 'North Sinai', 'Sohag',
]

export function parseJSON<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback
  try {
    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}
