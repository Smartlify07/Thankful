# Bachs go-live checklist (paid note extras)

Runbook for taking payments live through Bachs. Nothing here touches production without **[founder approval]**. Sandbox and production share no data: products, webhook endpoints and keys are separate.

## How Thankful uses Bachs

- Checkout is created server-side with a raw `pricing` amount (no product catalog): the total comes from `quoteNote` for the note's extras.
- `/api/bachs/webhook` is the only thing that marks an order paid. It verifies `X-Bachs-Signature-V2` on the raw body, stores the event id, retrieves the checkout, matches amount and currency to the order, then marks the order paid and the event finished in one statement.
- The return page (`orderStatus`) only reads stored order state. Opening a success URL can never seal a note.
- `sealPremiumNote` consumes a paid order atomically when the note is created.

## Current state (2026-12-20)

- Local `.env` has `DATABASE_URL` and `APP_URL`; no `BACHS_API_KEY` or `BACHS_WEBHOOK_SECRET` yet.
- Migration `drizzle/0004_wandering_rockslide.sql` adds `orders.provider_checkout_id` and the `payment_events` table.
- `BACHS_MOCK=1` is used by the e2e run only. Never set it on a deployment.

## 0. Before you start

- [ ] You have a Bachs sandbox key (`sk_sandbox_…`) first, and a live key (`sk_live_…`) only when going live.
- [ ] You can open the Bachs developer portal for the same account as the key.
- [ ] You have the current production deployment URL saved for rollback.

## 1. Environment variables

| Variable | Production | Preview | Local `.env` |
|---|---|---|---|
| `DATABASE_URL` | Neon prod database | Neon (same or branch) | dev database |
| `APP_URL` | `https://thankful-pi.vercel.app` | preview URL (or leave) | `http://localhost:4310` |
| `BACHS_API_KEY` | `sk_live_…` **[founder approval]** | `sk_sandbox_…` (optional) | `sk_sandbox_…` |
| `BACHS_WEBHOOK_SECRET` | production endpoint's `whsec_…` | sandbox endpoint's secret | `bachs listen` secret |
| `BACHS_MOCK` | **never set** | **never set** | `1` only for e2e |

- [ ] Add keys through the Vercel dashboard (preferred) or:

  ```bash
  vercel env add BACHS_API_KEY production --sensitive
  vercel env add BACHS_WEBHOOK_SECRET production --sensitive
  ```

- [ ] Confirm `BACHS_MOCK` is absent from every Vercel environment.
- [ ] Env changes only take effect after a **new deployment**.

## 2. Webhook endpoint

- [ ] In the Bachs developer portal → Webhooks, add `https://thankful-pi.vercel.app/api/bachs/webhook`.
- [ ] Subscribe to `checkout.completed` and `collection.succeeded` (optionally `checkout.expired` for visibility).
- [ ] Copy the endpoint's signing secret into `BACHS_WEBHOOK_SECRET`. It is not the API key.
- [ ] For local work: `bachs listen --forward-to localhost:4310/api/bachs/webhook --events checkout.completed,collection.succeeded` and put the printed session secret in `.env`.

## 3. Database

- [ ] Apply the migration to each database that serves the deployment:

  ```bash
  pnpm db:migrate
  ```

- [ ] Confirm both objects exist:

  ```sql
  select column_name from information_schema.columns
  where table_name = 'orders' and column_name = 'provider_checkout_id';

  select to_regclass('public.payment_events') as payment_events_table;
  ```

## 4. Deploy **[founder approval]**

- [ ] Deploy from the worktree/branch after typecheck, lint, unit and e2e pass:

  ```bash
  vercel deploy --prod
  ```

- [ ] Confirm the deployment is `Ready` and aliased to the production URL.

## 5. Real checkout test (sandbox first, then one live payment)

- [ ] Open the app, write a note, pick e.g. **Birthday**, click **Seal & send · ₦500**.
- [ ] Enter an email you can check, **Continue to payment**.
- [ ] On the hosted checkout pay with a sandbox test card: `4242 4242 4242 4242` succeeds; `4000 0000 0000 0002` is declined. Bank transfer can be driven from the sandbox "Test cards" panel.
- [ ] Watch the webhook: the order turns `paid`, then the desk seals the note and the "Sealed for …" dialog opens.
- [ ] Close the tab right after paying, before returning: reopen the desk; it polls briefly and seals once the webhook has stored the payment.
- [ ] Check the database:

  ```sql
  select reference, status, amount_kobo, currency, provider_checkout_id, paid_at, consumed_at
  from orders order by created_at desc limit 3;

  select event_id, type, received_at, processed_at, note
  from payment_events order by received_at desc limit 5;
  ```

  Expect the newest order `consumed` with `amount_kobo = 50000`, `currency = 'NGN'`, and a processed event whose note names the event type.
- [ ] Only then repeat once with the live key for a real ₦500 payment **[founder approval]**.

## 6. Rollback

- Payments-only kill switch (free notes and downloads keep working):

  ```bash
  vercel env rm BACHS_API_KEY production
  vercel deploy --prod
  ```

  Without a key, premium sealing stops with "Payments are not set up yet. Try again later."

- Whole-site rollback: Vercel → Deployments → previous production deployment → **Instant Rollback**. Migration `0004` is additive, so the old build ignores the new column and table.

- Stuck or wrong orders:
  - A `pending` order is not lost: the webhook (or a replay from the Bachs events page) will finish it. Replay an event with `bachs events replay evt_…` or the dashboard's **Retry**.
  - Refunds are manual in the Bachs dashboard. If you refund an order that was never used to seal a note (`status = 'paid'`), void it so it cannot seal one afterwards:

    ```sql
    update orders set status = 'failed' where reference = '<reference>' and status = 'paid';
    ```

## 7. After launch

- [ ] Keep `BACHS_MOCK` off every Vercel environment, permanently.
- [ ] Watch `/api/bachs/webhook` responses and the `payment_events` table for the first days: a `500` means handling failed and Bachs retries; a `503` means the checkout was not completed yet.
- [ ] Price changes live in `src/lib/occasions.ts`; existing paid orders keep the amount they were created with.
