# Admin dashboard plan

**Status: parked.** Decided by grilling on 2026-12-20. Do not build until
Milestone 1 ships (sender writes → recipient opens). No code exists yet.

> Done when an admin can open `/admin` with the admin secret and see lifetime
> totals for messages sent, unique gifts opened, gross payments, senders,
> active senders per day, and a 30-day line chart of messages sent per day.

## Decisions

| Question | Decision |
|---|---|
| Timing | After Milestone 1, not now |
| Access | `ADMIN_SECRET` in server env; no accounts |
| "Users" | Distinct senders (`owner_key_hash` with ≥1 note) |
| "DAU" | Active senders per day (see definition) |
| Chart | Messages sent per day |
| Payments | Gross, real provider only |
| Gifts opened | Unique gifts opened |
| Day boundary | Africa/Lagos (WAT) |
| Window | Last 30 days, zero-filled |

## Metric definitions

- **Messages sent** — `count(messages)`. Default: include later-deleted notes
  (they were sent). Easy to flip if we decide otherwise.
- **Gifts opened** — `count(messages where first_opened_at is not null)`.
  A gift opened five times counts once.
- **Gross payments** — `sum(amount_kobo) where paid_at is not null`, mock
  orders excluded. Display in naira. Not net of Paystack fees.
- **Senders** — `count(distinct owner_key_hash)` over `messages`.
- **Active senders/day** — distinct `owner_key_hash` per WAT day with any
  activity: note created (`messages.created_at`), gift opened
  (`messages.first_opened_at`), or order paid (`orders.paid_at`). Label it
  "Active senders" in the UI, not "DAU": it measures senders, not visitors.
- **Chart** — messages per WAT day, last 30 days, zero-filled so gaps read as
  zero rather than missing data.

## Access

- `ADMIN_SECRET` lives in `.env` / Vercel env vars, server-only. Never
  `VITE_`-prefixed.
- `/admin` asks for the secret once, keeps it in `sessionStorage`, sends it to
  each server function. Every server function verifies it (constant-time
  compare) before touching the database. Rate-limit failed attempts.
- No secret, no data: the page renders an unlock prompt only.

## Implementation shape (when built)

- `src/routes/admin.tsx` (thin route) → `src/components/admin/*` (<100 lines
  each) → `src/server/functions/admin-stats.ts` → `src/server/repositories/stats.ts`
  with SQL aggregates (no fetching whole tables).
- WAT bucketing: `date_trunc('day', created_at at time zone 'Africa/Lagos')`.
- Zero-fill 30 days in the server function (SQL `generate_series` or JS).
- Chart: shadcn `chart` component (recharts), added via
  `pnpm dlx shadcn@latest add chart`.
- Empty database today means every number is 0: the zero state must render as
  zeros and an empty-but-drawn chart, not a blank page.

## Open items at build time

1. **Mock orders are indistinguishable from real ones.** `PAYSTACK_MOCK=1`
   orders are written with `provider: 'paystack'`, so "real provider only"
   cannot be filtered today. Fix at build time by recording the mode on insert
   (e.g. provider `paystack-mock`) or adding a column. Until then the revenue
   number would include fake payments.
2. Secret entry UX (single field, no form wizard).
3. Whether totals include deleted notes (default above).
4. Whether expired notes (`expires_at`) count differently from live ones.

## Non-goals

Accounts, page-view analytics, net revenue or refunds, real-time updates,
CSV export, per-note drill-downs, a separate admin app.
