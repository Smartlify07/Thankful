# Paystack go-live checklist (occasion boxes, ₦500)

Runbook for taking the paid occasion boxes live. Nothing here has been done yet except where marked done; steps marked **[founder approval]** touch production.

## Current state (2026-12-18)

- `main` has Batch 4 (occasion boxes, ₦500 checkout, time lock), verified locally with the simulated Paystack: 107 unit tests, 14 e2e tests, screenshots in `design/shots/batch-4/`.
- Production `https://thankful-pi.vercel.app` still serves the **free flow only**.
- Preview ready (Vercel Authentication required to open):
  `https://thankful-cg2zjxy0q-obinna-anosikes-projects.vercel.app` (`target: preview`).
- Vercel env (names only, `vercel env ls`): `DATABASE_URL` and `APP_URL` exist for Development, Preview and Production. `PAYSTACK_SECRET_KEY` is **not set**. `PAYSTACK_MOCK` is **not set** (keep it that way). Older `VITE_APP_*` / `APPWRITE_API_KEY` variables from the pre-rebuild app are still there; unused by the current code, can be pruned later once confirmed.
- Local `.env` has `DATABASE_URL` and `APP_URL=http://localhost:4310`; no `PAYSTACK_SECRET_KEY`.
- Migration `drizzle/0002_flat_leo.sql` (`messages.opens_at`, `orders` table) was applied to the `.env` database on 2026-12-17.

## 0. Before you start

- [ ] Paystack account is out of test mode: you have a **live secret key** (`sk_live_…`). Starter accounts (no CAC) have collection limits; check your dashboard's limits before launch.
- [ ] You know which database production uses: `DATABASE_URL` in Vercel **Production** must point at a Neon database that has migration `0002` applied.
- [ ] You have the current production deployment URL saved for rollback (Vercel → Deployments → Production, or `vercel ls`).

## 1. Environment variables

| Variable | Production | Preview | Local `.env` |
|---|---|---|---|
| `DATABASE_URL` | Neon prod database | Neon (same or branch) | dev database |
| `APP_URL` | `https://thankful-pi.vercel.app` | preview URL (or leave) | `http://localhost:4310` |
| `PAYSTACK_SECRET_KEY` | `sk_live_…` **[founder approval]** | `sk_test_…` (optional, for preview testing) | `sk_test_…` if testing the real API locally |
| `PAYSTACK_MOCK` | **never set** | **never set** | `1` to simulate payments |

- [ ] Add the live key to Production only (CLI prompts for the value; prefer the Vercel dashboard so it is not in shell history):

  ```bash
  vercel env add PAYSTACK_SECRET_KEY production --sensitive
  ```

- [ ] Confirm with `vercel env ls` that `PAYSTACK_SECRET_KEY` appears under Production and that `PAYSTACK_MOCK` is absent everywhere.
- [ ] Remember: env changes only take effect after a **new deployment**.

## 2. Database check

- [ ] If Production uses a different database from local `.env`, run the migration against it:

  ```bash
  pnpm db:migrate
  ```

  (with `DATABASE_URL` in `.env` set to the production database). Migration `0002` is additive: one nullable column and a new table, safe on a live database.

- [ ] Confirm both objects exist in that database:

  ```sql
  select column_name from information_schema.columns
  where table_name = 'messages' and column_name = 'opens_at';

  select to_regclass('public.orders') as orders_table;
  ```

## 3. Deploy production **[founder approval]**

- [ ] Deploy the current `main` (nothing has been pushed to GitHub; deploy from local CLI):

  ```bash
  vercel deploy --prod
  ```

- [ ] Confirm the deployment is `Ready` and aliased to `https://thankful-pi.vercel.app` (`vercel inspect https://thankful-pi.vercel.app` or the dashboard).

## 4. Real ₦500 smoke test (you, on production)

Failure path first (free, no money moves):

- [ ] Locally on a production build with no key, this was verified on 2026-12-18: Continue to payment shows **"Payments are not set up yet. Try again later."** and the note stays a draft. On the deployed production after step 3 the key is set, so this check now belongs on a preview without a key, or skip it.

Happy path:

- [ ] Open `https://thankful-pi.vercel.app`, write a note, pick e.g. **Birthday**. Button reads **Seal & send · ₦500**.
- [ ] Click it, enter an email you can check, **Continue to payment**.
- [ ] On Paystack's live checkout page pay the real **₦500**. Expect Paystack's receipt email.
- [ ] You are returned to Thankful and the **"Sealed for …"** dialog opens by itself (no click needed).
- [ ] Open the gift link on your phone: the birthday box opens with cake/balloon stickers; the sheet shows your note.
- [ ] On a desktop, use **Download gift file (.html)**, disconnect/reopen it from disk: same box opens offline.
- [ ] Back on the desk (reload): the shelf shows the note with the kit tag and `Opened` (or `Sealed` if the recipient has not opened it yet).
- [ ] Paystack dashboard shows the transaction as successful, gross ₦500. Expected net: **₦492.50** on a local payment (1.5%, the ₦100 flat fee is waived under ₦2,500). An international card costs 3.9% + ₦100 = ₦119.50, leaving ₦380.50.
- [ ] Check the database:

  ```sql
  select reference, status, amount_kobo, currency, paid_at, consumed_at
  from orders order by created_at desc limit 3;

  select token, recipient_name, opens_at, first_opened_at
  from messages order by created_at desc limit 3;
  ```

  Expect the newest order: `status = 'consumed'`, `amount_kobo = 50000`, `currency = 'NGN'`, `paid_at` and `consumed_at` set. The newest message row should match the recipient name; `opens_at` is null unless you made a locked note.

Optional extras:

- [ ] Repeat with a time lock (pick a kit → **Opens right away** → set a time → pay): the recipient sees a countdown and tapping the box does nothing until the time. Costs another ₦500.
- [ ] Close the Paystack tab after paying instead of returning; reopen the desk: the pending payment is confirmed and the note seals itself.

## 5. Rollback

Whole-site rollback (fastest, no database changes needed because migration `0002` is additive and the previous build ignores the new column/table):

- [ ] Get the previous production deployment URL from the Vercel dashboard (Deployments → Production), then:

  ```bash
  vercel rollback <previous-production-deployment-url>
  ```

  or use **Instant Rollback** in the dashboard. This restores the free-flow-only production.

Payments-only kill switch (keep the new UI and free flow, stop charging):

- [ ] Remove the key from Production and redeploy:

  ```bash
  vercel env rm PAYSTACK_SECRET_KEY production
  vercel deploy --prod
  ```

  With no key, premium sealing stops with "Payments are not set up yet. Try again later." Free notes, share links and downloads keep working. Existing paid notes are unaffected.

Stuck or wrong orders:

- [ ] There is no webhook. A payment is confirmed when the payer returns to Thankful, or when the same device next opens the desk (`confirmOrder`). A `pending` order is not lost; it just stays pending until one of those happens.
- [ ] Refunds are manual in the Paystack dashboard. If you refund an order that was **never used to seal a note** (status still `paid`), void it so it cannot seal a note after the refund:

  ```sql
  update orders set status = 'failed' where reference = '<reference>' and status = 'paid';
  ```

## 6. After launch

- [ ] Optional: delete the legacy `VITE_APP_*` / `APPWRITE_API_KEY` variables from all Vercel environments once you are sure nothing old uses them.
- [ ] Keep `PAYSTACK_MOCK` off every Vercel environment, permanently (it treats every payment as successful).
- [ ] Watch the Vercel function logs and the `orders` table for the first days. Rate limits: 30 notes created per device per hour, 12 payment attempts per device per hour.
- [ ] Price changes live in `src/lib/occasions.ts` (`PREMIUM_PRICE_NAIRA` 500, `PAID_STAMP_PRICE_NAIRA` 200, `PHOTO_PRICE_NAIRA` 500; `quoteNote` adds the note's extras); changing them needs a deploy. Existing paid orders keep the amount they were created with, and an order only seals a note whose total it covers.
- [ ] Then: Checkpoint 4 founder review (four kits, payment sheet, time lock in one batch) and the voice-notes spike (real iPhone + Android).
