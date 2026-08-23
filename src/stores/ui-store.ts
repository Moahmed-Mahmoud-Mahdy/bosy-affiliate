'use client'

import { create } from 'zustand'

// SPA navigation store - controls which view is shown on the single / route
export type AdminView =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'offers'
  | 'marketers'
  | 'orders'
  | 'commission-orders'
  | 'payments'
  | 'shipping'
  | 'earnings'
  | 'analytics'
  | 'notifications'
  | 'audit-logs'
  | 'settings'

export type MarketerView =
  | 'dashboard'
  | 'marketplace'
  | 'product-details'
  | 'create-product-order'
  | 'create-commission-order'
  | 'my-orders'
  | 'order-details'
  | 'earnings'
  | 'wallet'
  | 'analytics'
  | 'notifications'
  | 'profile'

interface UIState {
  view: AdminView | MarketerView
  params: Record<string, any>
  sidebarOpen: boolean
  setView: (view: AdminView | MarketerView, params?: Record<string, any>) => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
}

export const useUIStore = create<UIState>((set) => ({
  view: 'dashboard',
  params: {},
  sidebarOpen: false,
  setView: (view, params = {}) => set({ view, params, sidebarOpen: false }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
}))
