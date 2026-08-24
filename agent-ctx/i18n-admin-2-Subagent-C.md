---
Task ID: i18n-admin-2
Agent: Subagent C (Remaining Admin Views i18n)
Task: Translate remaining admin view components (shipping, earnings, analytics, notifications, audit-logs, settings)

Work Log:
- Read worklog.md to understand prior work (foundation + i18n-admin + i18n-marketer tasks complete; i18n system already in place via `src/lib/i18n.ts`, `src/stores/i18n-store.ts`, `src/hooks/use-t.ts`; shared `OrderStatusBadge`, `PaymentStatusBadge`, `MarketerStatusBadge` already translate internally via `useT()`).
- Read all 6 target admin components to inventory the English strings needing translation:
  - admin-shipping.tsx (KPI cards, search/filter, table with shipping status badges, edit dialog with company/tracking/status/notes form, quick-action buttons: Ship/Out/Delivered/Fail)
  - admin-earnings.tsx (4 KPI cards, earnings bar chart, top-earners list, all-wallet-transactions table with type/status filters)
  - admin-analytics.tsx (4 KPI cards, revenue/orders area chart, order-status pie chart, top-products bar chart, best-selling & most-viewed tables, marketer-performance summary tiles)
  - admin-notifications.tsx (3 KPI cards, type filter, unread-only toggle, notification card list with relative time + mark-read actions, mark-all-as-read)
  - admin-audit-logs.tsx (3 KPI cards, search + action/entity filters, logs table with tone-coded action badges, old→new value change column, dynamic filter options from data)
  - admin-settings.tsx (PageHeader + unsaved-changes badge, demo-notice card, 3 tabs: Platform (general settings + feature toggles), Commission (read-only explainer cards with profit formulas), System Info (app info + DB status + live record counts))
- Audited `src/lib/i18n.ts` and identified ~190 new keys needed across namespaces: admin.shipping.*, admin.earnings.*, admin.analytics.*, admin.notifications.*, admin.auditLogs.*, admin.settings.* (commission.*, system.*), admin.kpi.* (totalEarnings, totalNotifications, read, recentActivity, entitiesTracked).
- Updated the existing subtitle keys for each of the 6 sections in BOTH en and ar blocks so they match the component text (e.g., `admin.shipping.subtitle` from "Track shipments and delivery status" → "Track shipments, manage couriers and update delivery status" — closer to the component's actual PageHeader description).
- Added new translation keys to `src/lib/i18n.ts` for BOTH en and ar blocks, organized into clearly-labeled sections: Admin Shipping (extended), Admin Earnings (extended), Admin Analytics (extended), Admin Notifications (extended), Admin Audit Logs (extended), Admin Settings (extended). Each section was inserted right after the existing `admin.settings.system.records` key, before the Marketer Dashboard section.
- Rewrote all 6 admin components, replacing every hardcoded English string with `t('key')` calls. For each component:
  - Imported `useT` from `@/hooks/use-t` and obtained `{ t, locale }`.
  - Used `formatEGP(amount, locale)`, `formatNumber(n, locale)`, `formatDate(date, locale)`, `formatDateTime(date, locale)` for locale-aware formatting.
  - Translated PageHeader titles & descriptions, KPI titles/subtitles, chart titles & series names & tooltips, table column headers, dialog titles/descriptions, form labels & placeholders, button labels & tooltips, toast success/error messages, empty-state titles & descriptions, filter labels & options, confirmation dialog text.
  - Reused existing status-badge components where applicable (`OrderStatusBadge`) without modification — they translate themselves internally.
  - Translated shipping status Select options using `t('status.shipping.' + status)` (PENDING, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, FAILED, RETURNED).
  - Translated wallet transaction types using `t('wallet.types.' + type.toLowerCase())` (earning, withdrawal, adjustment, reversal) and statuses using `t('status.transaction.' + status)`.
  - Translated order-type short badges using `t('orderType.COMMISSION.short')`.
  - Translated audit-log actions using `t('audit.' + action)` with a `prettyAction(action)` fallback (when translation key doesn't exist, falls back to "Approve Order"-style title-cased display so the dropdown & table still render correctly).
  - Translated notification type labels via `TYPE_CONFIG.labelKey` indirection (labelKey → `notification.type.{ORDER_STATUS|EARNING|REGISTRATION|SYSTEM}`).
- Refactored `relativeTime()` helper functions in admin-notifications.tsx and admin-audit-logs.tsx into `useRelativeTime()` hooks so they can access `t()` for "just now" / "Xm ago" / "Xh ago" / "Xd ago" / "Xw ago" / "Xmo ago" translations (matching the pattern Subagent B used in marketer-notifications).
- Refactored admin-notifications.tsx `TYPE_CONFIG` to use `labelKey` (translation key) instead of hardcoded `label`, so notification type badges translate via `t(config.labelKey)`.
- Refactored admin-notifications.tsx `TYPE_FILTER_OPTIONS` array → `TYPE_FILTER_VALUES` array + `useTypeFilterLabel()` hook that maps each value to its translated label.
- Renamed inner `t` (transaction) variable in admin-earnings.tsx's `filteredTxns.map((t) => ...)` callback to `txn` so it doesn't shadow the outer `t` translation function (which is called inside the map for type/status labels).
- Applied RTL physical→logical property replacements in every component:
  - `left-3` → `start-3` (search icons inside Input)
  - `pl-9` → `ps-9` (Input padding for search/field icons)
  - `ml-1` → `ms-1`, `ml-2` → `ms-2`, `mr-0.5` → `me-0.5`, `mr-2` → `me-2` (badge & icon margins, including the `/` separator in active/total marketer ratio and the brand-brown Save button icon)
  - `text-right` → `text-end` (table cells, marketer info values, profit/amount values, EGP-amount text alignment in summary tiles)
- Marked LTR-preserved content with `dir="ltr"`:
  - Order numbers (e.g., `BA-10001`), tracking numbers, customer reference codes, entity IDs (#ABC12345), audit-log value change columns (old/new values)
  - Email addresses, phone numbers
  - Currency-formatted values rendered with `formatEGP(..., locale)` — wrapped in `dir="ltr"` spans so Arabic numerals stay adjacent to "ج.م" suffix
  - Font-mono text (order #, tracking, related-entity type/ID, dates/datetimes)
  - Code-style formulas in commission explainer (e.g., `profit = sellingPrice − finalPrice`)
  - Settings input fields where LTR is natural (support email, currency code, schema path)
- Ran `bun run lint` → 0 errors, 0 warnings.
- Ran `npx tsc --noEmit` → 0 errors in the 6 modified component files + i18n.ts (all remaining tsc errors are pre-existing out-of-scope files: scripts/seed.ts, src/app/api/orders/[id]/status/route.ts, src/app/api/wallet/route.ts, examples/*, skills/*).
- Verified dev.log shows clean recompiles (`✓ Compiled in 518ms`) and 200 responses on admin API endpoints (/api/notifications, /api/wallet, /api/wallet/transactions, /api/analytics/admin, PATCH /api/notifications/{id}/read) after the file edits.

Stage Summary:
- All 6 remaining admin view components are now fully internationalized (English + Arabic).
- ~190 new translation keys added to `src/lib/i18n.ts` (en + ar), organized into 6 clearly-labeled extended sections, following the existing naming pattern.
- 6 existing subtitle keys updated in BOTH en and ar blocks to match the actual PageHeader description text used in each component.
- RTL handling: physical properties replaced with logical ones (`start/end`, `ps/pe`, `ms/me`, `text-end`); LTR-preserved content (emails, phones, order numbers, currency amounts, audit-log values, code formulas) wrapped in `dir="ltr"` spans.
- Locale-aware formatting: `formatEGP`, `formatNumber`, `formatDate`, `formatDateTime` now receive the active `locale` from `useT()` everywhere in these 6 views.
- Status badges (`OrderStatusBadge`) untouched and continue to translate themselves via their internal `useT()` call.
- Audit-log actions translated via `t('audit.' + action)` with `prettyAction()` fallback for unknown actions; notification type labels via TYPE_CONFIG.labelKey indirection; wallet transaction types via `t('wallet.types.' + type.toLowerCase())`; transaction statuses via `t('status.transaction.' + status)`.
- Settings tabs: `t('admin.settings.tab.platform')` / `commission` / `systemInfo`.
- Relative time in notifications + audit-logs now localized via `useRelativeTime()` hook using common.justNow/mAgo/hAgo/dAgo/wAgo/moAgo keys.
- All CRUD logic, API calls (fetch('/api/...')), state management (useState/useEffect/useMemo/useCallback), form handling, tab navigation, localStorage persistence, and component functionality preserved — only string rendering, locale-aware formatting, and RTL property names changed.
- `bun run lint` passes with zero errors; `npx tsc --noEmit` reports zero errors for the modified files.

Files modified (7 total):
- `/home/z/my-project/src/lib/i18n.ts` (added ~190 en + ~190 ar new keys, updated 6 subtitle keys × 2 langs)
- `/home/z/my-project/src/components/admin/admin-shipping.tsx`
- `/home/z/my-project/src/components/admin/admin-earnings.tsx`
- `/home/z/my-project/src/components/admin/admin-analytics.tsx`
- `/home/z/my-project/src/components/admin/admin-notifications.tsx`
- `/home/z/my-project/src/components/admin/admin-audit-logs.tsx`
- `/home/z/my-project/src/components/admin/admin-settings.tsx`
