---
Task ID: i18n-admin
Agent: Subagent A (Admin Views i18n)
Task: Translate all admin view components to use the i18n system (English + Arabic)

Work Log:
- Read worklog.md to understand prior work (foundation, schema, API, app shell already built; i18n system already in place via `src/lib/i18n.ts`, `src/stores/i18n-store.ts`, `src/hooks/use-t.ts`, shared status-badges already use `useT()` internally).
- Read all 8 target admin components to inventory the strings needing translation:
  - admin-dashboard.tsx (KPI cards, charts, best sellers, most viewed, recent marketers table, QuickStatRow helper)
  - admin-products.tsx (CRUD dialog, table, filters, toast messages, alert dialog)
  - admin-categories.tsx (CRUD dialog, table, filters, toasts)
  - admin-offers.tsx (CRUD dialog, table, status badges, percentage/fixed types)
  - admin-marketers.tsx (large component: KPI cards, status filter, table, details dialog with wallet breakdown + orders table, confirmation alert dialog with action notices, action verbs)
  - admin-orders.tsx (largest: KPIs, filters, table, detailed dialog with customer/product/financial/shipping sections, action forms for reject/ship/fail/return/cancel, payment status update)
  - admin-commission-orders.tsx (table, info banner, details dialog with approve flow, reject flow, processed status message)
  - admin-payments.tsx (KPIs, filters, table with inline payment-status Select)
- Audited the existing `src/lib/i18n.ts` keys and identified ~150 new keys needed for: dashboard extras (charts descriptions, empty states, snapshot labels), product/category/offer dialog texts & hints, marketer wallet breakdown labels & confirmation dialog structure, order financial labels, commission-orders info banner & approve-flow texts, payment column headers & success toasts, plus common keys (filter, reset, clearFilters, processing, viewDetails, openActions).
- Added new translation keys to `src/lib/i18n.ts` for BOTH `en` and `ar` blocks, following the existing namespace pattern (admin.dashboard.*, admin.products.*, admin.categories.*, admin.offers.*, admin.marketers.*, admin.orders.*, admin.commissionOrders.*, admin.payments.*, common.*).
- Rewrote all 8 admin components, replacing every hardcoded English string with `t('key')` calls. For each component:
  - Imported `useT` from `@/hooks/use-t` and obtained `{ t, locale }`.
  - Used `formatEGP(amount, locale)`, `formatNumber(n, locale)`, `formatDate(date, locale)`, `formatDateTime(date, locale)` for locale-aware formatting.
  - Translated PageHeader titles & descriptions, KPI titles/subtitles, table column headers, dialog titles/descriptions, form labels & placeholders, button labels, toast success/error messages, empty-state titles & descriptions, confirmation dialog text.
  - Reused existing status-badge components (`OrderStatusBadge`, `PaymentStatusBadge`, `MarketerStatusBadge`) without modification since they already translate internally.
  - Translated governorate names in customer data display using `t('governorate.' + governorateName)`.
  - Translated status Select options using `t('status.order.' + status)`, `t('status.payment.' + status)`, `t('orderType.' + type)`, `t('paymentMethod.' + method)`, `t('status.shipping.' + status)`.
- Refactored `admin-marketers.tsx` confirmation dialog: replaced free-form verb interpolation with status-driven translations:
  - `getActionLabel(actionType)` → maps to `admin.marketers.actions.{approve,reject,activate,deactivate,reapprove}`
  - `getSuccessToastKey(status)` → maps to `admin.marketers.{approved,rejected,activated,deactivated}`
  - Confirmation dialog title & body now use `t('admin.marketers.confirmVerb', { verb })` and `t('admin.marketers.confirmActionQuestion', { verb, name })` with proper Arabic word order.
  - Notice messages use dedicated keys (`rejectNotice`, `approveNotice`, `deactivateNotice`).
- Applied RTL physical→logical property replacements in every component:
  - `left-3` → `start-3`, `right-3` → `end-3` (search icons inside Input)
  - `pl-9` → `ps-9` (Input padding for search icon)
  - `pr-3` → `pe-3` (label container padding inside bordered toggle rows)
  - `ml-1` → `ms-1`, `ml-2` → `ms-2`, `mr-0.5` → `me-0.5`, `mr-2` → `me-2` (badge & icon margins)
  - `text-right` → `text-end` (table cells, customer info values)
- Marked LTR-preserved content with `dir="ltr"`:
  - Order numbers (e.g., `BA-10001`), tracking numbers, customer reference codes
  - Email addresses, phone numbers
  - Currency-formatted values rendered with `formatEGP(..., locale)` (Arabic numerals render correctly inside `dir="ltr"` spans so the EGP suffix stays adjacent to the number)
  - Font-mono text (order #, reference, tracking)
- Ran `bun run lint` — passed with no errors.
- Verified dev server log shows successful page reloads and 200 responses on admin API endpoints after the file edits.

Stage Summary:
- All 8 admin view components are now fully internationalized (English + Arabic).
- ~150 new translation keys added to `src/lib/i18n.ts` (en + ar), following the existing naming pattern.
- RTL handling: physical properties replaced with logical ones (`start/end`, `ps/pe`, `ms/me`, `text-end`); LTR-preserved content (emails, phones, order numbers, currency amounts) wrapped in `dir="ltr"` spans.
- Locale-aware formatting: `formatEGP`, `formatNumber`, `formatDate`, `formatDateTime` now receive the active `locale` from `useT()` everywhere.
- Status badges (OrderStatusBadge, PaymentStatusBadge, MarketerStatusBadge) untouched and continue to translate themselves via their internal `useT()` call.
- All CRUD logic, API calls, state management, and component functionality preserved — only string rendering and RTL property names changed.
- `bun run lint` passes with zero errors.

Files modified (9 total):
- `/home/z/my-project/src/lib/i18n.ts` (added ~150 en + 150 ar new keys)
- `/home/z/my-project/src/components/admin/admin-dashboard.tsx`
- `/home/z/my-project/src/components/admin/admin-products.tsx`
- `/home/z/my-project/src/components/admin/admin-categories.tsx`
- `/home/z/my-project/src/components/admin/admin-offers.tsx`
- `/home/z/my-project/src/components/admin/admin-marketers.tsx`
- `/home/z/my-project/src/components/admin/admin-orders.tsx`
- `/home/z/my-project/src/components/admin/admin-commission-orders.tsx`
- `/home/z/my-project/src/components/admin/admin-payments.tsx`
