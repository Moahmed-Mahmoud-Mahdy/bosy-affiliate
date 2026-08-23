'use client'

import { AppShell } from '@/components/shared/app-shell'
import { useAuthStore } from '@/stores/auth-store'
import { useUIStore } from '@/stores/ui-store'
import { AdminDashboard } from '@/components/admin/admin-dashboard'
import { AdminProducts } from '@/components/admin/admin-products'
import { AdminCategories } from '@/components/admin/admin-categories'
import { AdminOffers } from '@/components/admin/admin-offers'
import { AdminMarketers } from '@/components/admin/admin-marketers'
import { AdminOrders } from '@/components/admin/admin-orders'
import { AdminCommissionOrders } from '@/components/admin/admin-commission-orders'
import { AdminPayments } from '@/components/admin/admin-payments'
import { AdminShipping } from '@/components/admin/admin-shipping'
import { AdminEarnings } from '@/components/admin/admin-earnings'
import { AdminAnalytics } from '@/components/admin/admin-analytics'
import { AdminNotifications } from '@/components/admin/admin-notifications'
import { AdminAuditLogs } from '@/components/admin/admin-audit-logs'
import { AdminSettings } from '@/components/admin/admin-settings'
import { MarketerDashboard } from '@/components/marketer/marketer-dashboard'
import { Marketplace } from '@/components/marketer/marketplace'
import { ProductDetails } from '@/components/marketer/product-details'
import { CreateProductOrder } from '@/components/marketer/create-product-order'
import { CreateCommissionOrder } from '@/components/marketer/create-commission-order'
import { MyOrders } from '@/components/marketer/my-orders'
import { OrderDetails } from '@/components/marketer/order-details'
import { MarketerEarnings } from '@/components/marketer/marketer-earnings'
import { MarketerWallet } from '@/components/marketer/marketer-wallet'
import { MarketerAnalytics } from '@/components/marketer/marketer-analytics'
import { MarketerNotifications } from '@/components/marketer/marketer-notifications'
import { MarketerProfile } from '@/components/marketer/marketer-profile'

export default function Home() {
  return (
    <AppShell>
      <ViewRouter />
    </AppShell>
  )
}

function ViewRouter() {
  const { user } = useAuthStore()
  const { view } = useUIStore()

  if (!user) return null

  if (user.role === 'ADMIN') {
    switch (view) {
      case 'dashboard': return <AdminDashboard />
      case 'products': return <AdminProducts />
      case 'categories': return <AdminCategories />
      case 'offers': return <AdminOffers />
      case 'marketers': return <AdminMarketers />
      case 'orders': return <AdminOrders />
      case 'commission-orders': return <AdminCommissionOrders />
      case 'payments': return <AdminPayments />
      case 'shipping': return <AdminShipping />
      case 'earnings': return <AdminEarnings />
      case 'analytics': return <AdminAnalytics />
      case 'notifications': return <AdminNotifications />
      case 'audit-logs': return <AdminAuditLogs />
      case 'settings': return <AdminSettings />
      default: return <AdminDashboard />
    }
  }

  // Marketer
  switch (view) {
    case 'dashboard': return <MarketerDashboard />
    case 'marketplace': return <Marketplace />
    case 'product-details': return <ProductDetails />
    case 'create-product-order': return <CreateProductOrder />
    case 'create-commission-order': return <CreateCommissionOrder />
    case 'my-orders': return <MyOrders />
    case 'order-details': return <OrderDetails />
    case 'earnings': return <MarketerEarnings />
    case 'wallet': return <MarketerWallet />
    case 'analytics': return <MarketerAnalytics />
    case 'notifications': return <MarketerNotifications />
    case 'profile': return <MarketerProfile />
    default: return <MarketerDashboard />
  }
}
