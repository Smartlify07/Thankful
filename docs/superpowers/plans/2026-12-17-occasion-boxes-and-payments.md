# Occasion Boxes + Payments Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Execution note: those two sub-skills are not installed in this workspace, so this plan is executed inline in the planning session, one task at a time, with the gates run at the end of every task.

**Goal:** A sender picks an occasion box (Birthday, Wedding, Graduation or New baby), pays ₦500 through Paystack, seals the note, and the recipient opens a themed box from the share link or the offline `.html` file. A premium note can also stay shut until a chosen time.

**Architecture:** Occasion kits are a pure design concern of the gift runtime (`data-occasion` on the scene root switches a CSS variable palette). Payment is a per-note credit: `startPremiumCheckout` creates a `pending` order and redirects to Paystack's hosted page; on return the desk calls `confirmOrder`, which verifies the reference with Paystack and marks the order `paid`; `createMessage` then consumes the order and inserts the note in one atomic statement. Until a real key exists, `PAYSTACK_MOCK=1` swaps in a simulated Paystack client behind the same interface.

**Tech Stack:** TanStack Start server functions, Drizzle + Neon (HTTP driver), Paystack Transactions API (`/transaction/initialize`, `/transaction/verify/:reference`), vanilla TS/CSS/SVG gift runtime, zod v4, Vitest, Playwright.

## Global Constraints

- Price is **₦500 per premium note** = **50,000 kobo**, currency **NGN**. Paystack's local fee on that is 1.5% (₦7.50); the ₦100 flat fee is waived under ₦2,500.
- **Only the sender ever pays.** The recipient never sees a price.
- **The server refuses a premium note without a verified, unused order** that belongs to the same device key. The client-side check is convenience only.
- Paystack's `/transaction/initialize` **requires an email**. It is collected on the payment sheet only, never on the paper, and remembered on the device.
- Paystack references may contain only `-`, `.`, `=` and alphanumerics. Our format is `tk-` + 32 hex chars (`ORDER_REFERENCE_PATTERN`).
- Paystack `amount` is in **kobo** (subunit). The transaction status is `response.data.status`, not the top-level `status`.
- Gift runtime (`src/gift-runtime/`) stays **dependency-free vanilla TS/CSS/SVG**: no external URLs, no network requests, all user text escaped, strict CSP, `prefers-reduced-motion` honoured.
- Gift document stays within the **250,000 byte** budget (`GIFT_MAX_BYTES`).
- Component files stay **under 100 lines**; no business logic in JSX; semantic tokens only in TSX (`bg-coral`, `text-ink`, …).
- Never push to GitHub or deploy to production without explicit founder approval. Dev server on port **4310**.
- Copy follows `DESIGN.md`: plain, warm, specific, sentence case. Errors name the next action.

## Definition of done (agreed 2026-12-17)

| # | Item | Proof |
|---|---|---|
| 1 | Paid flow end to end; draft survives the trip | e2e `premium.spec.ts` passes on desktop + Pixel 7 |
| 2 | Four kits from a sticker tray, live sheet preview, ₦500 label from the start, free notes unchanged | e2e + 1440/390 screenshots |
| 3 | Server refuses premium without a verified, unused payment; payment not lost if the tab closes | unit tests (`premium-guard`, `paystack-client`) + resume path in e2e |
| 4 | Time lock with countdown | e2e lock test + `gift-lock` unit tests |
| 5 | Gates | typecheck, lint, unit, build exit 0; clean console |
| 6 | One real ₦500 test-mode payment on a deployed preview | **Open** until the founder adds `PAYSTACK_SECRET_KEY` |

---

## File map

**Create**

| File | Responsibility |
|---|---|
| `src/lib/occasions.ts` | Occasion ids, kit metadata (label, accent token, stickers), price constants, `isPremiumNote` |
| `src/lib/lock-time.ts` | Time-lock validation and formatting shared by client and server |
| `src/lib/checkout-state.ts` | Pending-checkout record and saved email in `localStorage` |
| `src/gift-runtime/occasions.ts` | Runtime kit table: stickers, badge, confetti colours (dependency-free) |
| `src/gift-runtime/lock.ts` | Runtime lock state + countdown text (dependency-free) |
| `src/server/paystack/client.ts` | `PaystackClient` interface + real HTTP client |
| `src/server/paystack/mock.ts` | Simulated client used when `PAYSTACK_MOCK=1` |
| `src/server/paystack/index.ts` | `paystackFromEnv()` factory |
| `src/server/request-origin.ts` | Resolve the public origin of the current request |
| `src/server/premium.ts` | Premium guard errors, order rejection reasons |
| `src/server/repositories/orders.ts` | Order queries |
| `src/server/premium-seal.ts` | Consume an order and insert the premium note atomically |
| `src/server/functions/payments.ts` | `startPremiumCheckout`, `confirmOrder` |
| `src/hooks/use-send-note.ts` | Send/seal mutation + share state (extracted from `use-desk.ts`) |
| `src/hooks/use-premium-checkout.ts` | Payment sheet state, redirect, resume-on-return |
| `src/components/desk/sheet-options.tsx` | Tray + lock control + notice under the sheet |
| `src/components/desk/occasion-tray.tsx` | Sticker row for choosing the box |
| `src/components/desk/occasion-tray-item.tsx` | One die-cut tray button |
| `src/components/desk/lock-until-control.tsx` | "Opens right away" chip and date-time picker |
| `src/components/desk/checkout-sheet.tsx` | Payment sheet with the single email field |
| `src/components/studio/sheet-dressing.tsx` | Kit stickers around the composer sheet |
| `src/components/studio/sticker-marks-occasions.tsx` | React SVG marks for the new stickers (48-grid) |
| `src/components/studio/occasion-tag.tsx` | "Birthday box" pill used on shelf and share dialog |
| `src/components/ui/input.tsx` | shadcn input (added by CLI) |

**Modify**

| File | Change |
|---|---|
| `src/lib/contracts.ts` | New sticker ids, `occasion`, `opensAt`, `orderReference`, checkout schemas |
| `src/lib/draft-schema.ts` | `occasion` in design normalisation, optional `opensAt` |
| `src/db/schema.ts` + `drizzle/0002_*.sql` | `orders` table, `messages.opens_at` |
| `src/server/mappers/messages.ts` | Map `opensAt` |
| `src/server/functions/messages.ts` | Premium branch in `createMessage` |
| `src/gift-runtime/{types,design,template,stickers,scene}.ts`, `scene.css`, `index.ts` | Kits, badge, lock, palette variables |
| `src/gift-runtime/generated/runtime-bundle.ts` | Regenerated by `pnpm gift:build` |
| `src/lib/gift-download.ts`, `src/routes/g/$token.tsx`, `src/hooks/use-mark-gift-opened.ts` | Pass `opensAt`, gate "opened" on locked gifts |
| `src/hooks/use-desk.ts`, `use-composer.ts` | Compose the new hooks; `occasion`/`opensAt` fields |
| `src/components/desk/{composer-panel,composer-actions,desk-page,share-dialog,share-dialog-body,shelf-entry-card}.tsx` | Tray slot, price on the seal button, kit/lock copy |
| `src/components/studio/{paper-sheet,stickers,status-pill}.tsx` | Tape/dressing props, new marks, `locked` status |
| `playwright.config.ts`, `.env.example`, `DESIGN.md`, `AGENTS.md` | Mock env for e2e, new env docs, decisions |

---

### Task 0: Baseline — commit stray deploy-prep work and confirm gates

The working tree has uncommitted deploy-prep changes from an earlier session (`.gitignore`, `package.json`, `scripts/sync-vercel-static.mjs`). They belong together: `package.json`'s build script calls the sync script. `scripts/.verify-prod.mjs` is a scratch check and stays untracked.

- [ ] **Step 1: Confirm the gates pass before any change**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: all exit 0; vitest reports the current suite green (77 tests per the plan doc).

- [ ] **Step 2: Commit the existing deploy-prep files on their own**

```bash
git add .gitignore package.json scripts/sync-vercel-static.mjs
git commit -m "chore: copy PWA output into Vercel static dir during build"
```

---

### Task 1: Contracts, kits metadata and data model

**Files:**
- Create: `src/lib/occasions.ts`, `src/lib/lock-time.ts`
- Modify: `src/lib/contracts.ts`, `src/lib/draft-schema.ts`, `src/db/schema.ts`, `src/server/mappers/messages.ts`
- Create (generated): `drizzle/0002_*.sql`, `drizzle/meta/0002_snapshot.json`
- Test: `tests/unit/occasions.test.ts`, `tests/unit/lock-time.test.ts`, existing `backend-schemas`, `backend-mappers`, `drafts-validation`

**Interfaces:**
- Produces: `OCCASION_IDS`, `OccasionId`, `OCCASIONS`, `occasionSchema`, `PREMIUM_PRICE_NAIRA`, `PREMIUM_PRICE_KOBO`, `PREMIUM_CURRENCY`, `ORDER_REFERENCE_PATTERN`, `isPremiumNote(input)`, `formatNaira(naira)`, `lockTimeProblem(iso, now?)`, `isLockedUntil(iso, now?)`, `formatLockTime(iso)`, `giftDesignSchema` with optional `occasion`, `createMessageInputSchema` with optional `opensAt`/`orderReference`, `giftViewSchema`/`shelfMessageSchema` with `opensAt: string | null`.

- [ ] **Step 1: Write the failing tests**

`tests/unit/occasions.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { GIFT_OCCASION_IDS, giftOccasionKit } from '@/gift-runtime/occasions'
import { OCCASIONS, formatNaira, isPremiumNote, ORDER_REFERENCE_PATTERN } from '@/lib/occasions'
import { STICKER_IDS } from '@/lib/contracts'

describe('occasion kits', () => {
  it('declares four distinct kits whose stickers are all known ids', () => {
    expect(OCCASIONS.map((kit) => kit.id)).toEqual([
      'birthday',
      'wedding',
      'graduation',
      'newbaby',
    ])
    for (const kit of OCCASIONS) {
      expect(kit.stickers.length).toBeGreaterThanOrEqual(5)
      expect(kit.stickers.length).toBeLessThanOrEqual(8)
      for (const id of [...kit.stickers, ...kit.dressing, kit.icon]) {
        expect(STICKER_IDS).toContain(id)
      }
      for (const id of kit.dressing) expect(kit.stickers).toContain(id)
      expect(kit.tapeClass).toMatch(/^bg-(coral|cobalt|mint|sky)$/)
    }
  })

  it('keeps the app and runtime kit tables in sync', () => {
    expect([...GIFT_OCCASION_IDS]).toEqual(OCCASIONS.map((kit) => kit.id))
    for (const kit of OCCASIONS) {
      expect([...giftOccasionKit(kit.id).stickers]).toEqual([...kit.stickers])
    }
  })

  it('treats an occasion box or a time lock as premium', () => {
    expect(isPremiumNote({ design: { sheet: 'classic', stickers: [] } })).toBe(false)
    expect(isPremiumNote({ design: { occasion: 'birthday' } })).toBe(true)
    expect(isPremiumNote({ design: {}, opensAt: '2026-12-25T07:00:00.000Z' })).toBe(true)
    expect(isPremiumNote({ design: { occasion: null }, opensAt: null })).toBe(false)
  })

  it('formats the price and validates order references', () => {
    expect(formatNaira(500)).toBe('₦500')
    expect(ORDER_REFERENCE_PATTERN.test(`tk-${'a'.repeat(32)}`)).toBe(true)
    expect(ORDER_REFERENCE_PATTERN.test('tk_short')).toBe(false)
  })
})
```

`tests/unit/lock-time.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { formatLockTime, isLockedUntil, lockTimeProblem } from '@/lib/lock-time'

const NOW = Date.parse('2026-12-17T10:00:00.000Z')

describe('lockTimeProblem', () => {
  it('accepts times between 5 minutes and a year ahead', () => {
    expect(lockTimeProblem(undefined, NOW)).toBeNull()
    expect(lockTimeProblem('2026-12-17T10:06:00.000Z', NOW)).toBeNull()
    expect(lockTimeProblem('2027-12-10T10:00:00.000Z', NOW)).toBeNull()
  })

  it('rejects past, too-soon, too-far and unreadable times', () => {
    expect(lockTimeProblem('2026-12-17T10:03:00.000Z', NOW)).toMatch(/5 minutes/)
    expect(lockTimeProblem('2026-12-01T10:00:00.000Z', NOW)).toMatch(/5 minutes/)
    expect(lockTimeProblem('2028-01-01T10:00:00.000Z', NOW)).toMatch(/year/)
    expect(lockTimeProblem('soon', NOW)).toMatch(/could not be read/)
  })
})

describe('isLockedUntil and formatLockTime', () => {
  it('knows whether a lock is still shut', () => {
    expect(isLockedUntil('2026-12-18T10:00:00.000Z', NOW)).toBe(true)
    expect(isLockedUntil('2026-12-17T09:00:00.000Z', NOW)).toBe(false)
    expect(isLockedUntil(null, NOW)).toBe(false)
  })

  it('formats a lock as weekday, day, month and time', () => {
    expect(formatLockTime('2026-12-18T07:00:00.000Z')).toMatch(/Dec/)
    expect(formatLockTime('2026-12-18T07:00:00.000Z')).toMatch(/\d\d?:\d\d/)
  })
})
```

- [ ] **Step 2: Run them to verify they fail**

Run: `pnpm vitest run tests/unit/occasions.test.ts tests/unit/lock-time.test.ts`
Expected: FAIL — cannot resolve `@/lib/occasions`, `@/lib/lock-time`, `@/gift-runtime/occasions`.

- [ ] **Step 3: Create `src/lib/occasions.ts`**

```ts
import { z } from 'zod'
import type { StickerId } from './contracts'

export const OCCASION_IDS = ['birthday', 'wedding', 'graduation', 'newbaby'] as const

export type OccasionId = (typeof OCCASION_IDS)[number]

export const occasionSchema = z.enum(OCCASION_IDS)

/** One premium seal costs ₦500. Paystack charges in kobo, so ₦500 is 50,000. */
export const PREMIUM_PRICE_NAIRA = 500
export const PREMIUM_PRICE_KOBO = PREMIUM_PRICE_NAIRA * 100
export const PREMIUM_CURRENCY = 'NGN'

/** Paystack references allow only `-`, `.` and alphanumerics. */
export const ORDER_REFERENCE_PATTERN = /^tk-[0-9a-f]{32}$/

export type OccasionKit = {
  id: OccasionId
  label: string
  /** Tailwind class for the washi tape and tags (a semantic token, never a hex). */
  tapeClass: string
  blurb: string
  /** Stickers on the recipient's box, in scene-slot order. */
  stickers: ReadonlyArray<StickerId>
  /** Stickers that dress the composer sheet. */
  dressing: ReadonlyArray<StickerId>
  /** The sticker that badges the box and the tray button. */
  icon: StickerId
}

export const OCCASIONS: ReadonlyArray<OccasionKit> = [
  {
    id: 'birthday',
    label: 'Birthday',
    tapeClass: 'bg-coral',
    blurb: 'A coral box with cake, balloons and a bigger burst of confetti.',
    stickers: ['cake', 'balloon', 'candle', 'star', 'smiley', 'bolt'],
    dressing: ['cake', 'balloon', 'star'],
    icon: 'cake',
  },
  {
    id: 'wedding',
    label: 'Wedding',
    tapeClass: 'bg-cobalt',
    blurb: 'A cream box tied with a cobalt ribbon and rings.',
    stickers: ['rings', 'heart', 'flower', 'moon', 'star', 'leaf'],
    dressing: ['rings', 'heart', 'flower'],
    icon: 'rings',
  },
  {
    id: 'graduation',
    label: 'Graduation',
    tapeClass: 'bg-mint',
    blurb: 'A mint box with a cap and a scroll on top.',
    stickers: ['cap', 'scroll', 'star', 'bolt', 'flower', 'smiley'],
    dressing: ['cap', 'scroll', 'bolt'],
    icon: 'cap',
  },
  {
    id: 'newbaby',
    label: 'New baby',
    tapeClass: 'bg-sky',
    blurb: 'A sky box with a pram, clouds and a moon.',
    stickers: ['pram', 'cloud', 'moon', 'heart', 'star', 'leaf'],
    dressing: ['pram', 'moon', 'heart'],
    icon: 'pram',
  },
]

export function isOccasionId(value: unknown): value is OccasionId {
  return occasionSchema.safeParse(value).success
}

export function getOccasion(id: OccasionId | null | undefined): OccasionKit | null {
  return OCCASIONS.find((kit) => kit.id === id) ?? null
}

/** A note is premium when it wears an occasion box or is locked in time. */
export function isPremiumNote(input: {
  design?: { occasion?: string | null } | null
  opensAt?: string | null
}): boolean {
  return Boolean(input.design?.occasion) || input.opensAt != null
}

export function formatNaira(naira: number): string {
  return `₦${naira.toLocaleString('en-NG')}`
}
```

- [ ] **Step 4: Create `src/lib/lock-time.ts`**

```ts
export const LOCK_MIN_AHEAD_MS = 5 * 60 * 1000
export const LOCK_MAX_AHEAD_MS = 365 * 24 * 60 * 60 * 1000

/** Returns why a lock time cannot be used, or null when it is fine. */
export function lockTimeProblem(iso: string | null | undefined, now = Date.now()): string | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  if (!Number.isFinite(ms)) return 'That opening time could not be read. Pick it again.'
  if (ms < now + LOCK_MIN_AHEAD_MS) {
    return 'Pick an opening time at least 5 minutes from now.'
  }
  if (ms > now + LOCK_MAX_AHEAD_MS) return 'Pick an opening time within the next year.'
  return null
}

export function isLockedUntil(iso: string | null | undefined, now = Date.now()): boolean {
  if (!iso) return false
  const ms = Date.parse(iso)
  return Number.isFinite(ms) && ms > now
}

/** "Fri 18 Dec · 7:00 am" in the viewer's own timezone. */
export function formatLockTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const day = date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
  const time = date.toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
  })
  return `${day} · ${time}`
}

/** Tomorrow at 07:00 local time: the first value offered by the lock picker. */
export function defaultLockTime(now = new Date()): Date {
  const next = new Date(now)
  next.setDate(next.getDate() + 1)
  next.setHours(7, 0, 0, 0)
  return next
}

/** Value for an `<input type="datetime-local">` (local wall time, no zone). */
export function toDateTimeLocalValue(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}
```

- [ ] **Step 5: Create `src/gift-runtime/occasions.ts` (needed by the sync test)**

```ts
import type { OccasionId, StickerId } from './types'

export interface OccasionKit {
  stickers: ReadonlyArray<StickerId>
  /** Sticker badged on the front face of the box. */
  badge: StickerId
  confetti: ReadonlyArray<string>
}

/** Confetti pieces for a premium open. The classic box bursts 18. */
export const PREMIUM_CONFETTI_COUNT = 34

const KITS: Record<OccasionId, OccasionKit> = {
  birthday: {
    stickers: ['cake', 'balloon', 'candle', 'star', 'smiley', 'bolt'],
    badge: 'cake',
    confetti: ['#FF5A4A', '#FFD34E', '#FFF7E8', '#74E0B5', '#FFE16B'],
  },
  wedding: {
    stickers: ['rings', 'heart', 'flower', 'moon', 'star', 'leaf'],
    badge: 'rings',
    confetti: ['#FFFDF6', '#2F55E8', '#FFD34E', '#62C8FF', '#FFE16B'],
  },
  graduation: {
    stickers: ['cap', 'scroll', 'star', 'bolt', 'flower', 'smiley'],
    badge: 'cap',
    confetti: ['#74E0B5', '#17141C', '#FFD34E', '#FFF7E8', '#62C8FF'],
  },
  newbaby: {
    stickers: ['pram', 'cloud', 'moon', 'heart', 'star', 'leaf'],
    badge: 'pram',
    confetti: ['#62C8FF', '#FF5A4A', '#FFD34E', '#FFFDF6', '#74E0B5'],
  },
}

export const GIFT_OCCASION_IDS = ['birthday', 'wedding', 'graduation', 'newbaby'] as const

export type GiftOccasionId = (typeof GIFT_OCCASION_IDS)[number]

const OCCASION_SET: ReadonlySet<string> = new Set<string>(GIFT_OCCASION_IDS)

export function isGiftOccasionId(value: unknown): value is GiftOccasionId {
  return typeof value === 'string' && OCCASION_SET.has(value)
}

export function giftOccasionKit(id: GiftOccasionId): OccasionKit {
  return KITS[id]
}
```

- [ ] **Step 6: Update `src/lib/contracts.ts`**

Add eight sticker ids and the new fields. Only the changed lines are shown.

```ts
// new import
import { occasionSchema, ORDER_REFERENCE_PATTERN } from './occasions'

export const STICKER_IDS = [
  'smiley', 'bolt', 'heart', 'flower', 'star', 'leaf', 'moon', 'gift',
  'cake', 'balloon', 'candle', 'rings', 'cap', 'scroll', 'pram', 'cloud',
] as const

export const giftDesignSchema = z.object({
  sheet: sheetStyleSchema.default('classic'),
  stickers: z.array(stickerIdSchema).max(MAX_STICKERS).prefault([]),
  occasion: occasionSchema.optional(),
})

export const createMessageInputSchema = z.object({
  ownerKey: ownerKeySchema,
  recipientName: recipientNameSchema,
  senderName: senderNameSchema.default(''),
  body: bodySchema,
  design: giftDesignSchema.prefault({}),
  opensAt: z.iso.datetime().optional(),
  orderReference: z.string().regex(ORDER_REFERENCE_PATTERN).optional(),
})

// add to giftViewSchema and shelfMessageSchema, after firstOpenedAt / openCount:
  opensAt: z.iso.datetime().nullable(),

export const startCheckoutInputSchema = z.object({
  ownerKey: ownerKeySchema,
  email: z.email().max(254),
})

export const confirmOrderInputSchema = z.object({
  reference: z.string().regex(ORDER_REFERENCE_PATTERN),
})
```

Add to `FIELD_LABELS`: `occasion: 'Box'`, `opensAt: 'Opening time'`, `orderReference: 'Payment'`, `email: 'Email'`, `reference: 'Payment'`.

- [ ] **Step 7: Update `src/lib/draft-schema.ts`**

```ts
// imports
import { occasionSchema } from './occasions'

// draftSchema gains:
  opensAt: isoField.optional(),

// normalizeDesign, before the return:
  const occasion = occasionSchema.safeParse(input.occasion)

// its return becomes:
  return {
    sheet: sheet.success ? sheet.data : DEFAULT_GIFT_DESIGN.sheet,
    stickers,
    ...(occasion.success ? { occasion: occasion.data } : {}),
  }

// normalizeDraft, before the return:
  const opensAt = isoField.safeParse(record.opensAt)

// its return gains, after design:
    ...(opensAt.success ? { opensAt: opensAt.data } : {}),
```

- [ ] **Step 8: Update the schema and mapper**

`src/db/schema.ts` — add to `messages` after `openCount`:

```ts
    opensAt: timestamp('opens_at', { withTimezone: true, mode: 'date' }),
```

Append:

```ts
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    reference: text('reference').notNull().unique(),
    ownerKeyHash: text('owner_key_hash').notNull(),
    status: text('status').notNull(),
    amountKobo: integer('amount_kobo').notNull(),
    currency: text('currency').notNull(),
    provider: text('provider').notNull(),
    email: text('email').notNull(),
    messageId: uuid('message_id').references(() => messages.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    paidAt: timestamp('paid_at', { withTimezone: true, mode: 'date' }),
    consumedAt: timestamp('consumed_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [index('orders_owner_key_hash_idx').on(table.ownerKeyHash)],
)

export type Order = typeof orders.$inferSelect
```

`src/server/mappers/messages.ts` — add `opensAt: toIso(row.opensAt),` to both `toGiftView` and `toShelfMessage`.

- [ ] **Step 9: Generate and apply the migration**

Run: `pnpm db:generate` then `pnpm db:migrate`
Expected: a new `drizzle/0002_*.sql` containing:

```sql
ALTER TABLE "messages" ADD COLUMN "opens_at" timestamp with time zone;--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference" text NOT NULL,
	"owner_key_hash" text NOT NULL,
	"status" text NOT NULL,
	"amount_kobo" integer NOT NULL,
	"currency" text NOT NULL,
	"provider" text NOT NULL,
	"email" text NOT NULL,
	"message_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "orders_reference_unique" UNIQUE("reference")
);--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orders_owner_key_hash_idx" ON "orders" USING btree ("owner_key_hash");
```

The change is additive (a nullable column and a new table), so the live deployment keeps working on the same database.

- [ ] **Step 10: Run all unit tests and fix fixtures**

Run: `pnpm test`
Expected: the two new files pass. Existing suites that build full gift views or message rows need `opensAt: null` added to their fixtures (`backend-schemas.test.ts` `view` and `row`, `backend-mappers.test.ts` rows). Design objects are unchanged because `occasion` is optional and absent by default.

- [ ] **Step 11: Commit**

```bash
git add src/lib src/db src/gift-runtime/occasions.ts src/server/mappers drizzle tests/unit
git commit -m "feat: occasion kits metadata, premium contracts and orders schema"
```

---

### Task 2: Gift runtime — occasion kits

**Files:**
- Modify: `src/gift-runtime/types.ts`, `design.ts`, `stickers.ts`, `template.ts`, `scene.ts`, `scene.css`, `index.ts`, `generated/runtime-bundle.ts`
- Test: `tests/unit/gift-runtime.test.ts`

**Interfaces:**
- Produces: `GiftDesign.occasion?: GiftOccasionId`, `ResolvedGiftDesign.occasion?: GiftOccasionId`, root markup `<div class="gift" … data-occasion="birthday">`, `.face-badge` on the front face, kit stickers when the sender chose none.

- [ ] **Step 1: Write the failing tests** (append to `tests/unit/gift-runtime.test.ts`)

```ts
describe('gift runtime — occasion kits', () => {
  const base = { recipientName: 'Ada', senderName: 'Obi', body: 'Thank you' }

  it('themes the scene and badges the box for each kit', () => {
    for (const id of ['birthday', 'wedding', 'graduation', 'newbaby'] as const) {
      const html = renderGiftHtml({ ...base, design: { occasion: id } })
      expect(html).toContain(`data-occasion="${id}"`)
      expect(html).toContain('class="face-badge"')
      expect(html.match(/class="sticker s\d"/g)).toHaveLength(6)
    }
  })

  it('leaves classic notes untouched and keeps the badge out', () => {
    const html = renderGiftHtml(base)
    expect(html).not.toContain('data-occasion')
    expect(html).not.toContain('face-badge')
  })

  it('rejects unknown occasions and keeps explicit stickers', () => {
    const html = renderGiftHtml({
      ...base,
      design: { occasion: 'neon', stickers: ['moon'] } as never,
    })
    expect(html).not.toContain('data-occasion')
    expect(html.match(/class="sticker s\d"/g)).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm vitest run tests/unit/gift-runtime.test.ts`
Expected: FAIL on `data-occasion`.

- [ ] **Step 3: Update `types.ts`**

```ts
import type { GiftOccasionId } from './occasions'

export const STICKER_IDS = [
  'smiley', 'bolt', 'heart', 'flower', 'star', 'leaf', 'moon', 'gift',
  'cake', 'balloon', 'candle', 'rings', 'cap', 'scroll', 'pram', 'cloud',
] as const

export interface GiftDesign {
  sheet?: SheetStyle
  stickers?: Array<StickerId>
  occasion?: GiftOccasionId
}

export interface ResolvedGiftDesign {
  sheet: SheetStyle
  stickers: Array<StickerId>
  occasion?: GiftOccasionId
}
```

- [ ] **Step 4: Update `design.ts` `resolveDesign`**

```ts
import { giftOccasionKit, isGiftOccasionId } from './occasions'

// after the sheet line:
  const occasion = isGiftOccasionId(source.occasion) ? source.occasion : null

// the source cast becomes { sheet?: unknown; stickers?: unknown; occasion?: unknown }
// the empty-sticker fallback becomes:
  if (stickers.length === 0) {
    for (const id of occasion ? giftOccasionKit(occasion).stickers : DEFAULT_STICKERS) {
      if (!seen.has(id)) {
        seen.add(id)
        stickers.push(id)
      }
    }
  }

  return occasion ? { sheet, stickers, occasion } : { sheet, stickers }
```

- [ ] **Step 5: Add the eight stickers to `stickers.ts`**

```ts
  // butter circle + cream cake with coral icing and three candles
  cake:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<rect class="cream" x="13" y="23" width="18" height="10" rx="2"/>' +
    '<path class="coral" d="M13 23h18v3.2c-1.5 0-1.5 2-3 2s-1.5-2-3-2-1.5 2-3 2-1.5-2-3-2-1.5 2-3 2-1.5-2-3-2z"/>' +
    '<path class="mark" d="M17 17.5v5M22 16.5v6M27 17.5v5"/>' +
    '<circle class="coral" cx="17" cy="14.8" r="1.5"/><circle class="coral" cx="22" cy="13.6" r="1.5"/>' +
    '<circle class="coral" cx="27" cy="14.8" r="1.5"/>',
  // coral circle + cream balloon on a string
  balloon:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FF5A4A"/>' +
    '<path class="cream" d="M22 9c5.2 0 8.6 3.8 8.6 8.6 0 5.2-4.4 9.6-8.6 9.6s-8.6-4.4-8.6-9.6C13.4 12.8 16.8 9 22 9z"/>' +
    '<path class="ink" d="M20.4 27h3.2L22 29.8z"/>' +
    '<path class="mark mark-thin" d="M22 30c-1.6 2.4 1.6 3.6 0 6.2M18.6 14.2c-1.2.8-2 1.9-2.3 3.2"/>',
  // butter circle + striped candle with a coral flame
  candle:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="coral" d="M22 6.4c1.7 2.1 2.5 3.3 2.5 4.5a2.5 2.5 0 0 1-5 0c0-1.2.8-2.4 2.5-4.5z"/>' +
    '<path class="mark" d="M22 13.2v2.6"/>' +
    '<rect class="cream" x="18" y="15.8" width="8" height="18.2" rx="1.6"/>' +
    '<path class="mark mark-thin" d="M18 22.4h8M18 27.6h8"/>',
  // sky circle + two interlocked rings and a sparkle
  rings:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<circle class="mark" cx="18.4" cy="23.4" r="6.4"/><circle class="mark" cx="25.6" cy="23.4" r="6.4"/>' +
    '<path class="ink" d="M22 9.2l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  // butter circle + ink mortarboard with a tassel
  cap:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="ink" d="M22 13.4 36 19.8l-14 6.4L8 19.8z"/>' +
    '<path class="mark" d="M14.8 22.4v4.2c0 1.9 3.2 3.4 7.2 3.4s7.2-1.5 7.2-3.4v-4.2M32.6 21.2v5.8"/>' +
    '<circle class="ink" cx="32.6" cy="28.6" r="1.6"/>',
  // mint circle + rolled certificate with a coral ribbon
  scroll:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#74E0B5"/>' +
    '<rect class="cream" x="11.4" y="14.6" width="21.2" height="14" rx="2"/>' +
    '<rect class="cream" x="9.4" y="13" width="4.4" height="17.2" rx="2.2"/>' +
    '<rect class="cream" x="30.2" y="13" width="4.4" height="17.2" rx="2.2"/>' +
    '<path class="mark mark-thin" d="M16.2 19.2h11.6M16.2 22.6h7.6"/>' +
    '<path class="coral" d="M22 28.4v5.4l2.4-1.7 2.4 1.7v-5.4z"/>',
  // butter circle + cream pram with a sky hood
  pram:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#FFD34E"/>' +
    '<path class="sky" d="M14.8 20.4c0-4 3.3-7.2 7.3-7.2h5.1v7.2z"/>' +
    '<path class="cream" d="M10.6 20.4h16.4c4 0 7.2 3 7.6 7H14.8c-2.6 0-4.2-3.3-4.2-7z"/>' +
    '<circle class="mark" cx="19.2" cy="32.4" r="3.2"/>' +
    '<path class="mark" d="M31.6 21.4l3-5h2.2"/>',
  // sky circle + cream cloud with three drops
  cloud:
    '<circle class="bg" cx="22" cy="22" r="20" fill="#62C8FF"/>' +
    '<path class="cream" d="M14 29.2a4.6 4.6 0 0 1-.6-9.2 6.4 6.4 0 0 1 12.5-2 5.2 5.2 0 0 1 4.3 11.2z"/>' +
    '<path class="mark mark-thin" d="M16.6 32.6v2M22 32.6v2M27.4 32.6v2"/>',
```

- [ ] **Step 6: Update `template.ts`** — the bow follows the ribbon colour and the front face carries the kit badge.

```ts
import { giftOccasionKit } from './occasions'

// renderBoxHtml gains a parameter and a badge:
function renderBoxHtml(design: ResolvedGiftDesign): string {
  const badge = design.occasion
    ? `<span class="face-badge">${renderStickerSvg(giftOccasionKit(design.occasion).badge)}</span>`
    : ''
  return (
    … unchanged until the front face …
    `<span class="face face-front">${badge}<span class="ribbon-v"></span></span>` +
    …
  )
}
```

Replace the three `fill="#FF5A4A"` on the bow paths with `fill="currentColor"`.

- [ ] **Step 7: Update `scene.css`** — palette variables and kit blocks.

In `.gift { … }` add:

```css
  --box-front: #ffd34e;
  --box-top: #ffe16b;
  --box-right: #f0a91f;
  --box-left: #e8b02c;
  --box-bottom: #c98912;
  --box-inside-a: #a06d16;
  --box-inside-b: #7d5410;
  --ribbon: #ff5a4a;
  --stage-a: #3a63f5;
  --stage-b: #2f55e8;
  --stage-c: #2143c9;
  --hint: rgba(255, 247, 232, 0.82);
  --to-name: var(--cream);
```

Then swap the literals: `.stage` gradient uses `var(--stage-a/b/c)`; `.face-front/top/right/left/bottom` use `var(--box-*)`; `.face-inside` uses `var(--box-inside-a/b)`; `.ribbon-v, .ribbon-h { background: var(--ribbon) }`; `.bow-svg { color: var(--ribbon) }`; `.hint { color: var(--hint) }`; `.to-name-text { color: var(--to-name) }`.

Append:

```css
.gift[data-occasion='birthday'] {
  --box-front: #ff5a4a;
  --box-top: #ff8a7d;
  --box-right: #d8412f;
  --box-left: #e64c3a;
  --box-bottom: #b93425;
  --box-inside-a: #8a2a1e;
  --box-inside-b: #661d14;
  --ribbon: #ffd34e;
  --stage-a: #ff7a6c;
  --stage-b: #f0564a;
  --stage-c: #cf3b2e;
}

.gift[data-occasion='wedding'] {
  --box-front: #fffdf6;
  --box-top: #ffffff;
  --box-right: #e9dfc8;
  --box-left: #f1e8d4;
  --box-bottom: #cfc3a6;
  --box-inside-a: #a89c80;
  --box-inside-b: #857a60;
  --ribbon: #2f55e8;
}

.gift[data-occasion='graduation'] {
  --box-front: #74e0b5;
  --box-top: #a6f0d1;
  --box-right: #4fbf92;
  --box-left: #5fcf9f;
  --box-bottom: #3d9c74;
  --box-inside-a: #2a7a59;
  --box-inside-b: #1c5c42;
  --ribbon: #17141c;
  --stage-a: #3fb68c;
  --stage-b: #2a9a72;
  --stage-c: #1a7354;
}

.gift[data-occasion='newbaby'] {
  --box-front: #62c8ff;
  --box-top: #9adcff;
  --box-right: #3fa9e6;
  --box-left: #4db8f2;
  --box-bottom: #2d86bd;
  --box-inside-a: #1f6a96;
  --box-inside-b: #154f73;
  --ribbon: #ff5a4a;
  --stage-a: #a5e0ff;
  --stage-b: #7fd0ff;
  --stage-c: #55b6f0;
  --hint: rgba(23, 20, 28, 0.8);
  --to-name: #17141c;
}

/* Kit badge on the front face: a die-cut sticker, slightly rotated. */
.face-badge {
  position: absolute;
  left: 10%;
  bottom: 12%;
  z-index: 2;
  display: block;
  width: 34%;
  aspect-ratio: 1;
  transform: rotate(-10deg);
  filter: drop-shadow(2px 2.5px 0 var(--ink));
  pointer-events: none;
}

.face-badge .sticker-svg {
  width: 100%;
  height: 100%;
}

.sticker-svg .cream,
.sticker-svg .sky {
  stroke: var(--ink);
  stroke-width: 2.4;
  stroke-linejoin: round;
}

.sticker-svg .cream {
  fill: var(--cream);
}

.sticker-svg .sky {
  fill: var(--sky);
}
```

- [ ] **Step 8: Update `index.ts`** — stamp the occasion on the root and export the occasion helpers.

```ts
const occasionAttr = design.occasion ? ` data-occasion="${design.occasion}"` : ''
// in the array:
    `<div class="gift" id="gift" data-state="closed"${occasionAttr}>`,
```

`design` is already computed in `renderGiftHtml`. Add to the exports:

```ts
export { GIFT_OCCASION_IDS, giftOccasionKit, isGiftOccasionId } from './occasions'
```

- [ ] **Step 9: Rebuild the bundle and run the tests**

Run: `pnpm gift:build && pnpm vitest run tests/unit/gift-runtime.test.ts`
Expected: script prints an estimated HTML under 250 KB; all gift-runtime tests pass, including the 250 KB budget test.

- [ ] **Step 10: Commit**

```bash
git add src/gift-runtime tests/unit/gift-runtime.test.ts
git commit -m "feat: occasion kits in the gift runtime — palettes, stickers, box badge"
```

---

### Task 3: Paystack client (real + simulated) and request origin

**Files:**
- Create: `src/server/paystack/client.ts`, `src/server/paystack/mock.ts`, `src/server/paystack/index.ts`, `src/server/request-origin.ts`
- Test: `tests/unit/paystack-client.test.ts`, `tests/unit/request-origin.test.ts`

**Interfaces:**
- Produces:
  - `type PaystackClient = { initialize(input): Promise<{ authorizationUrl: string; reference: string }>; verify(reference): Promise<PaystackVerification> }`
  - `type PaystackVerification = { status: 'success' | 'failed' | 'ongoing'; reference: string; amountKobo: number; currency: string; domain: 'test' | 'live' | null; paidAt: string | null }`
  - `type PaystackInitializeInput = { email: string; amountKobo: number; reference: string; callbackUrl: string; cancelUrl: string }`
  - `class PaystackApiError` (code `PAYSTACK_UNAVAILABLE`), `class PaystackNotConfiguredError`
  - `paystackFromEnv(): { client: PaystackClient; mode: 'mock' | 'test' | 'live' }`
  - `resolveAppOrigin(input: { headers: Headers; url: string }, fallback?): string`, `requestOrigin(): string`

- [ ] **Step 1: Write the failing tests**

`tests/unit/paystack-client.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest'
import { PREMIUM_PRICE_KOBO } from '@/lib/occasions'
import { createMockPaystackClient } from '@/server/paystack/mock'
import { createPaystackClient, PaystackApiError } from '@/server/paystack/client'

const input = {
  email: 'ada@example.com',
  amountKobo: PREMIUM_PRICE_KOBO,
  reference: `tk-${'a'.repeat(32)}`,
  callbackUrl: 'http://localhost:4310/',
  cancelUrl: 'http://localhost:4310/',
}

function respondWith(body: unknown, ok = true) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 500 })) as never
}

describe('createPaystackClient', () => {
  it('initializes with the kobo amount and returns the hosted checkout url', async () => {
    const fetchImpl = respondWith({
      status: true,
      data: { authorization_url: 'https://checkout.paystack.com/abc', access_code: 'abc', reference: input.reference },
    })
    const client = createPaystackClient({ secretKey: 'sk_test_x', fetchImpl })
    const result = await client.initialize(input)
    expect(result).toEqual({ authorizationUrl: 'https://checkout.paystack.com/abc', reference: input.reference })
    const [url, init] = (fetchImpl as unknown as { mock: { calls: unknown[][] } }).mock.calls[0] as [string, RequestInit]
    expect(url).toBe('https://api.paystack.co/transaction/initialize')
    expect(JSON.parse(String(init.body))).toEqual({
      email: input.email,
      amount: PREMIUM_PRICE_KOBO,
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: 'NGN',
      metadata: { cancel_action: input.cancelUrl },
    })
  })

  it('reads the transaction status from data, not the envelope', async () => {
    const fetchImpl = respondWith({
      status: true,
      data: { status: 'success', reference: input.reference, amount: PREMIUM_PRICE_KOBO, currency: 'NGN', domain: 'test', paid_at: '2026-12-17T10:00:00.000Z' },
    })
    const client = createPaystackClient({ secretKey: 'sk_test_x', fetchImpl })
    expect(await client.verify(input.reference)).toEqual({
      status: 'success',
      reference: input.reference,
      amountKobo: PREMIUM_PRICE_KOBO,
      currency: 'NGN',
      domain: 'test',
      paidAt: '2026-12-17T10:00:00.000Z',
    })
  })

  it('maps abandoned to failed and anything unfinished to ongoing', async () => {
    const mk = (status: string) =>
      createPaystackClient({
        secretKey: 'sk_test_x',
        fetchImpl: respondWith({ status: true, data: { status, amount: 0, currency: 'NGN' } }),
      }).verify(input.reference)
    expect((await mk('abandoned')).status).toBe('failed')
    expect((await mk('ongoing')).status).toBe('ongoing')
  })

  it('turns network failures and API errors into PaystackApiError', async () => {
    const offline = createPaystackClient({ secretKey: 'sk_test_x', fetchImpl: vi.fn(async () => { throw new Error('ECONNREFUSED') }) as never })
    await expect(offline.verify(input.reference)).rejects.toBeInstanceOf(PaystackApiError)
    const rejected = createPaystackClient({ secretKey: 'sk_test_x', fetchImpl: respondWith({ status: false, message: 'invalid key' }, false) })
    await expect(rejected.initialize(input)).rejects.toThrow(/invalid key/)
  })
})

describe('createMockPaystackClient', () => {
  it('sends the payer straight to the callback with Paystack-style params', async () => {
    const client = createMockPaystackClient()
    const result = await client.initialize(input)
    expect(result.authorizationUrl).toBe(
      `http://localhost:4310/?trxref=${input.reference}&reference=${input.reference}`,
    )
    expect((await client.verify(input.reference)).status).toBe('success')
  })
})
```

`tests/unit/request-origin.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { resolveAppOrigin } from '@/server/request-origin'

const url = 'http://127.0.0.1:3000/_serverFn/abc'

describe('resolveAppOrigin', () => {
  it('prefers the proxy headers on an allowed host', () => {
    const headers = new Headers({ 'x-forwarded-proto': 'https', 'x-forwarded-host': 'thankful-pi.vercel.app' })
    expect(resolveAppOrigin({ headers, url })).toBe('https://thankful-pi.vercel.app')
  })

  it('accepts local origins and ignores unknown forwarded hosts', () => {
    expect(
      resolveAppOrigin({ headers: new Headers({ 'x-forwarded-proto': 'http', 'x-forwarded-host': 'localhost:4310' }), url }),
    ).toBe('http://localhost:4310')
    expect(
      resolveAppOrigin(
        { headers: new Headers({ 'x-forwarded-proto': 'https', 'x-forwarded-host': 'evil.example' }), url },
        'https://thankful-pi.vercel.app',
      ),
    ).toBe('https://thankful-pi.vercel.app')
  })

  it('falls back to the request url and then to the configured default', () => {
    expect(resolveAppOrigin({ headers: new Headers(), url: 'http://localhost:4310/x' })).toBe('http://localhost:4310')
    expect(resolveAppOrigin({ headers: new Headers(), url: 'nonsense' }, 'https://fallback.example')).toBe('https://fallback.example')
  })
})
```

- [ ] **Step 2: Run to verify they fail**

Run: `pnpm vitest run tests/unit/paystack-client.test.ts tests/unit/request-origin.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create `src/server/paystack/client.ts`**

```ts
export type PaystackInitializeInput = {
  email: string
  amountKobo: number
  reference: string
  callbackUrl: string
  cancelUrl: string
}

export type PaystackVerification = {
  status: 'success' | 'failed' | 'ongoing'
  reference: string
  amountKobo: number
  currency: string
  domain: 'test' | 'live' | null
  paidAt: string | null
}

export interface PaystackClient {
  initialize(input: PaystackInitializeInput): Promise<{ authorizationUrl: string; reference: string }>
  verify(reference: string): Promise<PaystackVerification>
}

/** Paystack could not be reached or answered with an error. */
export class PaystackApiError extends Error {
  readonly code = 'PAYSTACK_UNAVAILABLE'
  constructor(message = 'The payment service did not respond. Try again in a moment.') {
    super(message)
    this.name = 'PaystackApiError'
  }
}

type Dependencies = {
  secretKey: string
  baseUrl?: string
  fetchImpl?: typeof fetch
}

type Envelope<T> = { status?: boolean; message?: string; data?: T }

type InitializeData = { authorization_url: string; reference: string }
type VerifyData = {
  status: string
  reference: string
  amount: number | string
  currency: string
  domain?: string | null
  paid_at?: string | null
  paidAt?: string | null
}

function normalizeStatus(status: string): PaystackVerification['status'] {
  if (status === 'success') return 'success'
  if (status === 'failed' || status === 'abandoned' || status === 'reversed') return 'failed'
  return 'ongoing'
}

async function call<T>(
  fetchImpl: typeof fetch,
  secretKey: string,
  url: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetchImpl(url, {
      ...init,
      headers: {
        authorization: `Bearer ${secretKey}`,
        'content-type': 'application/json',
      },
      signal: AbortSignal.timeout(15_000),
    })
  } catch {
    throw new PaystackApiError()
  }
  const payload = (await response.json().catch(() => null)) as Envelope<T> | null
  if (!response.ok || !payload?.status || !payload.data) {
    throw new PaystackApiError(payload?.message)
  }
  return payload.data
}

/** Real client for Paystack's Transactions API. Amounts are always in kobo. */
export function createPaystackClient({
  secretKey,
  baseUrl = 'https://api.paystack.co',
  fetchImpl = fetch,
}: Dependencies): PaystackClient {
  return {
    async initialize(input) {
      const data = await call<InitializeData>(fetchImpl, secretKey, `${baseUrl}/transaction/initialize`, {
        method: 'POST',
        body: JSON.stringify({
          email: input.email,
          amount: input.amountKobo,
          reference: input.reference,
          callback_url: input.callbackUrl,
          currency: 'NGN',
          metadata: { cancel_action: input.cancelUrl },
        }),
      })
      if (!data.authorization_url) throw new PaystackApiError()
      return { authorizationUrl: data.authorization_url, reference: data.reference || input.reference }
    },
    async verify(reference) {
      const data = await call<VerifyData>(fetchImpl, secretKey, `${baseUrl}/transaction/verify/${encodeURIComponent(reference)}`)
      const paidAt = data.paid_at ?? data.paidAt ?? null
      return {
        status: normalizeStatus(data.status),
        reference: data.reference,
        amountKobo: Number(data.amount),
        currency: data.currency,
        domain: data.domain === 'test' || data.domain === 'live' ? data.domain : null,
        paidAt,
      }
    },
  }
}
```

- [ ] **Step 4: Create `src/server/paystack/mock.ts`**

```ts
import { PREMIUM_CURRENCY, PREMIUM_PRICE_KOBO } from '@/lib/occasions'
import type { PaystackClient } from './client'

/**
 * Simulated Paystack behind the real interface. Enabled only by
 * PAYSTACK_MOCK=1 (local development and the e2e run). It "redirects" the
 * payer straight back to the callback with Paystack's query parameters and
 * confirms every reference as a successful ₦500 payment.
 */
export function createMockPaystackClient(): PaystackClient {
  return {
    async initialize(input) {
      const joiner = input.callbackUrl.includes('?') ? '&' : '?'
      return {
        authorizationUrl:
          `${input.callbackUrl}${joiner}trxref=${input.reference}&reference=${input.reference}`,
        reference: input.reference,
      }
    },
    async verify(reference) {
      return {
        status: 'success',
        reference,
        amountKobo: PREMIUM_PRICE_KOBO,
        currency: PREMIUM_CURRENCY,
        domain: 'test',
        paidAt: new Date().toISOString(),
      }
    },
  }
}
```

- [ ] **Step 5: Create `src/server/paystack/index.ts`**

```ts
import { createPaystackClient } from './client'
import type { PaystackClient } from './client'
import { createMockPaystackClient } from './mock'

export type PaystackMode = 'mock' | 'test' | 'live'

/** Payments are not available on this deployment until a key is configured. */
export class PaystackNotConfiguredError extends Error {
  readonly code = 'PAYSTACK_NOT_CONFIGURED'
  constructor() {
    super('Payments are not set up yet. Try again later.')
    this.name = 'PaystackNotConfiguredError'
  }
}

export function paystackFromEnv(env: NodeJS.ProcessEnv = process.env): {
  client: PaystackClient
  mode: PaystackMode
} {
  if (env.PAYSTACK_MOCK === '1') return { client: createMockPaystackClient(), mode: 'mock' }
  const secretKey = env.PAYSTACK_SECRET_KEY
  if (!secretKey) throw new PaystackNotConfiguredError()
  return {
    client: createPaystackClient({ secretKey }),
    mode: secretKey.startsWith('sk_live_') ? 'live' : 'test',
  }
}
```

- [ ] **Step 6: Create `src/server/request-origin.ts`**

```ts
import { getRequest } from '@tanstack/react-start/server'

const LOCAL_HOSTS = ['localhost:4310', 'localhost:4311', '127.0.0.1:4310', '127.0.0.1:4311']

function first(value: string | null): string | null {
  return value?.split(',')[0]?.trim() || null
}

function isAllowedHost(host: string): boolean {
  if (LOCAL_HOSTS.includes(host) || host.endsWith('.vercel.app')) return true
  try {
    return process.env.APP_URL ? new URL(process.env.APP_URL).host === host : false
  } catch {
    return false
  }
}

/**
 * Public origin of the current request: proxy headers first, then the
 * request URL, then the fallback. Unknown hosts are never trusted so a
 * payment can only be sent back to a Thankful origin.
 */
export function resolveAppOrigin(
  input: { headers: Headers; url: string },
  fallback = 'http://localhost:4310',
): string {
  const proto = first(input.headers.get('x-forwarded-proto'))
  const host = first(input.headers.get('x-forwarded-host'))
  if ((proto === 'https' || proto === 'http') && host && isAllowedHost(host)) {
    return `${proto}://${host}`
  }
  try {
    const url = new URL(input.url)
    if ((url.protocol === 'https:' || url.protocol === 'http:') && isAllowedHost(url.host)) {
      return url.origin
    }
  } catch {
    // Not a parseable URL: use the fallback.
  }
  return fallback
}

export function requestOrigin(): string {
  const fallback = process.env.APP_URL || 'http://localhost:4310'
  try {
    const request = getRequest()
    return resolveAppOrigin({ headers: request.headers, url: request.url }, fallback)
  } catch {
    return fallback
  }
}
```

- [ ] **Step 7: Run the tests**

Run: `pnpm vitest run tests/unit/paystack-client.test.ts tests/unit/request-origin.test.ts`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add src/server/paystack src/server/request-origin.ts tests/unit/paystack-client.test.ts tests/unit/request-origin.test.ts
git commit -m "feat: Paystack client with a simulated client behind the same interface"
```

---

### Task 4: Orders, premium guard and server functions

**Files:**
- Create: `src/server/premium.ts`, `src/server/repositories/orders.ts`, `src/server/premium-seal.ts`, `src/server/functions/payments.ts`
- Modify: `src/server/functions/messages.ts`
- Test: `tests/unit/premium-guard.test.ts`

**Interfaces:**
- Consumes: `PaystackClient` (Task 3), `isPremiumNote` (Task 1)
- Produces:
  - `class PremiumRequiredError extends Error` (code `PREMIUM_REQUIRED`)
  - `orderRejection(order: { status; ownerKeyHash; amountKobo; currency } | null, ownerKeyHash: string): string | null`
  - `newOrderReference(): string`
  - server fns `startPremiumCheckout({ ownerKey, email }) → { reference, authorizationUrl: string | null }`, `confirmOrder({ reference }) → { status: 'paid' | 'consumed' | 'pending' | 'failed' | 'missing' }`
  - `createMessage` accepts `orderReference` and `opensAt`; a premium note without a usable order is rejected.

- [ ] **Step 1: Write the failing test**

`tests/unit/premium-guard.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { ORDER_REFERENCE_PATTERN } from '@/lib/occasions'
import { orderRejection, PremiumRequiredError } from '@/server/premium'
import { newOrderReference } from '@/server/repositories/orders'

const hash = 'owner-hash'
const paid = { status: 'paid', ownerKeyHash: hash, amountKobo: 50_000, currency: 'NGN' }

describe('orderRejection', () => {
  it('accepts a paid ₦500 order that belongs to this device', () => {
    expect(orderRejection(paid, hash)).toBeNull()
    expect(orderRejection({ ...paid, amountKobo: 60_000 }, hash)).toBeNull()
  })

  it('explains every reason an order cannot seal a premium note', () => {
    expect(orderRejection(null, hash)).toMatch(/could not be found/)
    expect(orderRejection({ ...paid, ownerKeyHash: 'someone-else' }, hash)).toMatch(/another device/)
    expect(orderRejection({ ...paid, amountKobo: 100 }, hash)).toMatch(/₦500/)
    expect(orderRejection({ ...paid, currency: 'USD' }, hash)).toMatch(/₦500/)
    expect(orderRejection({ ...paid, status: 'consumed' }, hash)).toMatch(/already been used/)
    expect(orderRejection({ ...paid, status: 'pending' }, hash)).toMatch(/not confirmed yet/)
  })

  it('exposes a stable code for the client', () => {
    expect(new PremiumRequiredError().code).toBe('PREMIUM_REQUIRED')
  })
})

describe('newOrderReference', () => {
  it('makes an unguessable reference in the Paystack-safe format', () => {
    for (let i = 0; i < 20; i += 1) expect(newOrderReference()).toMatch(ORDER_REFERENCE_PATTERN)
    expect(new Set(Array.from({ length: 50 }, () => newOrderReference())).size).toBe(50)
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm vitest run tests/unit/premium-guard.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create `src/server/premium.ts`**

```ts
import { PREMIUM_CURRENCY, PREMIUM_PRICE_KOBO } from '@/lib/occasions'

/** The client tried to seal a premium note without a usable payment. */
export class PremiumRequiredError extends Error {
  readonly code = 'PREMIUM_REQUIRED'
  constructor(message = 'That box needs a ₦500 payment first.') {
    super(message)
    this.name = 'PremiumRequiredError'
  }
}

export type UsableOrder = {
  status: string
  ownerKeyHash: string
  amountKobo: number
  currency: string
}

/** Why an order cannot pay for this device's premium note, or null when it can. */
export function orderRejection(order: UsableOrder | null, ownerKeyHash: string): string | null {
  if (!order) return 'That payment could not be found. Pay again to seal this box.'
  if (order.ownerKeyHash !== ownerKeyHash) return 'That payment was made on another device.'
  if (order.amountKobo < PREMIUM_PRICE_KOBO || order.currency !== PREMIUM_CURRENCY) {
    return 'That payment was not for ₦500.'
  }
  if (order.status === 'consumed') return 'That payment has already been used on another note.'
  if (order.status !== 'paid') return 'Payment is not confirmed yet. Give it a moment, then seal again.'
  return null
}
```

- [ ] **Step 4: Create `src/server/repositories/orders.ts`**

```ts
import { randomBytes } from 'node:crypto'
import { and, count, eq, gt, inArray, asc } from 'drizzle-orm'
import { orders } from '@/db/schema'
import type { Order } from '@/db/schema'
import type { getDb } from '@/server/db'

export type Db = ReturnType<typeof getDb>

export type OrderStatus = 'pending' | 'paid' | 'consumed' | 'failed'

/** `tk-` + 32 hex chars: unguessable and valid for Paystack. */
export function newOrderReference(): string {
  return `tk-${randomBytes(16).toString('hex')}`
}

export async function insertOrder(
  db: Db,
  values: {
    reference: string
    ownerKeyHash: string
    amountKobo: number
    currency: string
    provider: string
    email: string
  },
): Promise<Order> {
  const [row] = await db.insert(orders).values(values).returning()
  if (!row) throw new Error('Order insert returned no row')
  return row
}

export async function findOrderByReference(db: Db, reference: string): Promise<Order | null> {
  const rows = await db.select().from(orders).where(eq(orders.reference, reference)).limit(1)
  return rows.at(0) ?? null
}

/** The oldest paid, unconsumed order on this device, if any. */
export async function findUsableOrder(db: Db, ownerKeyHash: string): Promise<Order | null> {
  const rows = await db
    .select()
    .from(orders)
    .where(and(eq(orders.ownerKeyHash, ownerKeyHash), eq(orders.status, 'paid')))
    .orderBy(asc(orders.createdAt))
    .limit(1)
  return rows.at(0) ?? null
}

export async function markOrderPaid(db: Db, reference: string, paidAt: Date): Promise<boolean> {
  const rows = await db
    .update(orders)
    .set({ status: 'paid', paidAt })
    .where(and(eq(orders.reference, reference), inArray(orders.status, ['pending', 'failed'])))
    .returning({ id: orders.id })
  return rows.length > 0
}

export async function markOrderFailed(db: Db, reference: string): Promise<void> {
  await db
    .update(orders)
    .set({ status: 'failed' })
    .where(and(eq(orders.reference, reference), eq(orders.status, 'pending')))
}

export async function countOrdersCreatedSince(
  db: Db,
  ownerKeyHash: string,
  since: Date,
): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(orders)
    .where(and(eq(orders.ownerKeyHash, ownerKeyHash), gt(orders.createdAt, since)))
  return Number(rows.at(0)?.value ?? 0)
}
```

- [ ] **Step 5: Create `src/server/premium-seal.ts`**

The consume and the insert are one statement, so an order can never pay for two notes and a note can never exist without a consumed order.

```ts
import { eq, sql } from 'drizzle-orm'
import { messages } from '@/db/schema'
import type { GiftDesign } from '@/lib/contracts'
import { generateGiftToken } from '@/lib/gift-token'
import { lockTimeProblem } from '@/lib/lock-time'
import type { Db } from '@/server/db'
import { findOrderByReference } from '@/server/repositories/orders'
import type { InsertMessageValues } from '@/server/repositories/messages'
import { orderRejection, PremiumRequiredError } from '@/server/premium'

export type PremiumSealInput = InsertMessageValues & {
  opensAt: Date | null
  orderReference: string
}

export async function sealPremiumNote(
  db: Db,
  input: PremiumSealInput,
  ownerKeyHash: string,
): Promise<{ id: string; token: string }> {
  if (input.opensAt) {
    const problem = lockTimeProblem(input.opensAt.toISOString())
    if (problem) throw new PremiumRequiredError(problem)
  }

  const order = await findOrderByReference(db, input.orderReference)
  if (!order) throw new PremiumRequiredError('That payment could not be found. Pay again to seal this box.')
  const rejection = orderRejection(order, ownerKeyHash)
  if (rejection) throw new PremiumRequiredError(rejection)

  const id = randomUUID()
  const opensAtSql = input.opensAt ? sql`${input.opensAt.toISOString()}::timestamptz` : sql`null`
  // One statement: the UPDATE inside the CTE marks the order consumed only
  // when it is still `paid` and belongs to this device, and the INSERT only
  // happens when that UPDATE matched a row.
  await db.execute(sql`
    WITH consumed AS (
      UPDATE "orders"
      SET "status" = 'consumed', "message_id" = ${id}::uuid, "consumed_at" = now()
      WHERE "reference" = ${input.orderReference}
        AND "status" = 'paid'
        AND "owner_key_hash" = ${ownerKeyHash}
      RETURNING "id"
    )
    INSERT INTO "messages" (
      "id", "token", "recipient_name", "sender_name", "body",
      "design", "owner_key_hash", "opens_at", "created_at"
    )
    SELECT
      ${id}::uuid, ${input.token}, ${input.recipientName}, ${input.senderName},
      ${input.body}, ${JSON.stringify(input.design)}::jsonb, ${ownerKeyHash},
      ${opensAtSql}, now()
    WHERE EXISTS (SELECT 1 FROM consumed)
  `)

  const rows = await db
    .select({ id: messages.id, token: messages.token })
    .from(messages)
    .where(eq(messages.id, id))
    .limit(1)
  const row = rows.at(0)
  if (!row) throw new PremiumRequiredError('That payment has already been used on another note.')
  return row
}
```

`randomUUID` is imported from `node:crypto`.

- [ ] **Step 6: Create `src/server/functions/payments.ts`**

```ts
import { createServerFn } from '@tanstack/react-start'
import {
  confirmOrderInputSchema,
  startCheckoutInputSchema,
} from '@/lib/contracts'
import { PREMIUM_CURRENCY, PREMIUM_PRICE_KOBO } from '@/lib/occasions'
import { hashOwnerKey } from '@/lib/owner-key'
import { getDb } from '@/server/db'
import { paystackFromEnv } from '@/server/paystack'
import { RateLimitError, rateLimitWindowStart } from '@/server/rate-limit'
import {
  countOrdersCreatedSince,
  findOrderByReference,
  findUsableOrder,
  insertOrder,
  markOrderFailed,
  markOrderPaid,
  newOrderReference,
} from '@/server/repositories/orders'
import { requestOrigin } from '@/server/request-origin'

/** Payment attempts allowed per device per hour. */
export const CHECKOUT_RATE_LIMIT_MAX = 12

export type OrderConfirmation = 'paid' | 'consumed' | 'pending' | 'failed' | 'missing'

/**
 * Starts a ₦500 payment for one premium seal. Returns an authorization URL
 * to redirect to, or null when this device already holds a paid, unused seal.
 */
export const startPremiumCheckout = createServerFn({ method: 'POST' })
  .validator(startCheckoutInputSchema)
  .handler(async ({ data }): Promise<{ reference: string; authorizationUrl: string | null }> => {
    const db = getDb()
    const ownerKeyHash = await hashOwnerKey(data.ownerKey)
    const existing = await findUsableOrder(db, ownerKeyHash)
    if (existing) return { reference: existing.reference, authorizationUrl: null }

    const recent = await countOrdersCreatedSince(db, ownerKeyHash, rateLimitWindowStart())
    if (recent >= CHECKOUT_RATE_LIMIT_MAX) {
      throw new RateLimitError('Too many payment attempts from this device this hour. Try again soon.')
    }

    const { client } = paystackFromEnv()
    const origin = requestOrigin()
    const reference = newOrderReference()
    const session = await client.initialize({
      email: data.email,
      amountKobo: PREMIUM_PRICE_KOBO,
      reference,
      callbackUrl: `${origin}/`,
      cancelUrl: `${origin}/`,
    })
    await insertOrder(db, {
      reference,
      ownerKeyHash,
      amountKobo: PREMIUM_PRICE_KOBO,
      currency: PREMIUM_CURRENCY,
      provider: 'paystack',
      email: data.email,
    })
    return { reference, authorizationUrl: session.authorizationUrl }
  })

/** Asks Paystack what happened to a payment and records the answer. */
export const confirmOrder = createServerFn({ method: 'POST' })
  .validator(confirmOrderInputSchema)
  .handler(async ({ data }): Promise<{ status: OrderConfirmation }> => {
    const db = getDb()
    const order = await findOrderByReference(db, data.reference)
    if (!order) return { status: 'missing' }
    if (order.status === 'consumed' || order.status === 'paid') {
      return { status: order.status }
    }

    const { client, mode } = paystackFromEnv()
    const result = await client.verify(order.reference)
    const genuine =
      result.status === 'success' &&
      result.reference === order.reference &&
      result.amountKobo >= order.amountKobo &&
      result.currency === order.currency &&
      !(mode === 'live' && result.domain === 'test')
    if (genuine) {
      await markOrderPaid(db, order.reference, result.paidAt ? new Date(result.paidAt) : new Date())
      return { status: 'paid' }
    }
    if (result.status === 'failed') {
      await markOrderFailed(db, order.reference)
      return { status: 'failed' }
    }
    return { status: 'pending' }
  })
```

- [ ] **Step 7: Route premium notes through the seal in `createMessage`**

In `src/server/functions/messages.ts`, after the rate-limit check and before `insertMessage`:

```ts
    if (isPremiumNote(data)) {
      const sealed = await sealPremiumNote(
        db,
        {
          token: generateGiftToken(),
          recipientName: data.recipientName,
          senderName: data.senderName,
          body: data.body,
          design: data.design,
          ownerKeyHash,
          opensAt: data.opensAt ? new Date(data.opensAt) : null,
          orderReference: data.orderReference ?? '',
        },
        ownerKeyHash,
      )
      await insertMessageEvent(db, sealed.id, 'created').catch(() => undefined)
      return { id: sealed.id, token: sealed.token, path: `/g/${sealed.token}` }
    }
```

`isPremiumNote(data)` is true when `data.orderReference` is missing too; `sealPremiumNote` then fails the lookup with "could not be found". `insertMessageEvent` is extracted from `insertMessage` in `repositories/messages.ts`:

```ts
export async function insertMessageEvent(
  db: Db,
  messageId: string,
  type: string,
): Promise<void> {
  await db.insert(messageEvents).values({ messageId, type })
}
```

- [ ] **Step 8: Run unit tests, typecheck and lint**

Run: `pnpm test && pnpm typecheck && pnpm lint`
Expected: all pass.

- [ ] **Step 9: Commit**

```bash
git add src/server tests/unit/premium-guard.test.ts
git commit -m "feat: premium orders — checkout start, Paystack verification, atomic seal"
```

---

### Task 5: Composer — occasion tray, sheet dressing, kit copy

**Files:**
- Create: `src/components/studio/sticker-marks.tsx` (classic marks moved here), `src/components/studio/sticker-marks-occasions.tsx`, `src/components/studio/sheet-dressing.tsx`, `src/components/studio/occasion-tag.tsx`, `src/components/desk/sheet-options.tsx`, `src/components/desk/occasion-tray.tsx`, `src/components/desk/occasion-tray-item.tsx`, `src/components/desk/share-link-field.tsx`
- Modify: `src/components/studio/stickers.tsx`, `sticker.tsx`, `paper-sheet.tsx`, `src/components/desk/composer-panel.tsx`, `share-dialog.tsx`, `share-dialog-body.tsx`, `shelf-entry-card.tsx`, `src/hooks/use-composer.ts`, `src/hooks/use-desk.ts`, `src/components/desk/desk-page.tsx`

**Interfaces:**
- Produces: `useComposer().setOccasion(id | null)`, `useDesk().occasion` / `.setOccasion`, `OccasionTray`, `SheetOptions`, `OccasionTag`, `SheetDressing`, `Sticker` supports the eight new sticker ids.

- [ ] **Step 1: Split the React sticker marks and add the occasion marks**

`src/components/studio/stickers.tsx` keeps names, colours and the stroke constants; the classic marks move to `sticker-marks.tsx` unchanged. Final `stickers.tsx`:

```tsx
import type { ReactNode } from 'react'
import { OCCASION_STICKER_MARKS } from '@/components/studio/sticker-marks-occasions'
import { STICKER_MARKS } from '@/components/studio/sticker-marks'

export const STICKER_NAMES = [
  'smiley', 'bolt', 'heart', 'flower', 'star', 'leaf', 'moon', 'gift',
  'cake', 'balloon', 'candle', 'rings', 'cap', 'scroll', 'pram', 'cloud',
] as const

export type StickerName = (typeof STICKER_NAMES)[number]

export const STICKER_COLORS = {
  coral: 'var(--coral)',
  butter: 'var(--butter)',
  mint: 'var(--mint)',
  sky: 'var(--sky)',
  cobalt: 'var(--cobalt)',
  paper: 'var(--paper)',
} as const

export type StickerColor = keyof typeof STICKER_COLORS

export const STICKER_DEFAULT_COLORS: Record<StickerName, StickerColor> = {
  smiley: 'coral',
  bolt: 'butter',
  heart: 'sky',
  flower: 'mint',
  star: 'butter',
  leaf: 'mint',
  moon: 'sky',
  gift: 'coral',
  cake: 'butter',
  balloon: 'coral',
  candle: 'butter',
  rings: 'paper',
  cap: 'mint',
  scroll: 'mint',
  pram: 'sky',
  cloud: 'sky',
}

export const INK = 'var(--ink)'
export const STICK_PAPER = 'var(--paper)'

export const STROKE = {
  fill: 'none',
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export const STICK_OUTLINE = {
  stroke: INK,
  strokeWidth: 2.6,
  strokeLinejoin: 'round' as const,
}

/** Draws one sticker's ink mark (classic or occasion) inside a 48×48 viewBox. */
export function StickerMark({ name }: { name: StickerName }) {
  return <>{STICKER_MARKS[name] ?? OCCASION_STICKER_MARKS[name]}</>
}
```

`sticker-marks.tsx` holds the former `STICKER_MARKS` object (the eight classic entries, verbatim) with the type changed to `Partial<Record<StickerName, ReactNode>>` and imports `INK`, `STROKE` from `./stickers`.

`sticker-marks-occasions.tsx`:

```tsx
import type { ReactNode } from 'react'
import { INK, STICK_OUTLINE, STICK_PAPER, STROKE } from '@/components/studio/stickers'

/** 48-grid marks for the occasion stickers. The gift runtime keeps its own 44-grid set. */
export const OCCASION_STICKER_MARKS: Partial<Record<string, ReactNode>> = {
  cake: (
    <>
      <path {...STROKE} d="M19 17.6v5.2M24 16.2v6.6M29 17.6v5.2" />
      <circle cx="19" cy="14.8" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <circle cx="24" cy="13.2" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <circle cx="29" cy="14.8" r="1.7" fill="var(--coral)" stroke={INK} strokeWidth="2" />
      <rect x="14" y="24.6" width="20" height="11.4" rx="2.2" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path
        d="M14 24.6h20v3.4c-1.7 0-1.7 2.2-3.3 2.2s-1.7-2.2-3.3-2.2-1.7 2.2-3.4 2.2-1.7-2.2-3.3-2.2-1.7 2.2-3.4 2.2-1.6-2.2-3.3-2.2z"
        fill="var(--coral)"
        {...STICK_OUTLINE}
      />
    </>
  ),
  balloon: (
    <>
      <path
        d="M24 9.5c5.6 0 9.2 4 9.2 9.2 0 5.6-4.7 10.3-9.2 10.3s-9.2-4.7-9.2-10.3c0-5.2 3.6-9.2 9.2-9.2z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <path d="M22.3 28.6h3.4L24 31.4z" fill={INK} />
      <path {...STROKE} d="M24 31.6c-1.7 2.6 1.7 3.9 0 6.6" />
      <path {...STROKE} strokeWidth="2.2" d="M20.3 14.8c-1.3.9-2.2 2-2.5 3.4" />
    </>
  ),
  candle: (
    <>
      <path
        d="M24 7.2c1.8 2.3 2.7 3.6 2.7 4.9a2.7 2.7 0 0 1-5.4 0c0-1.3.9-2.6 2.7-4.9z"
        fill="var(--coral)"
        {...STICK_OUTLINE}
      />
      <path {...STROKE} d="M24 14.4v2.8" />
      <rect x="19.6" y="17.2" width="8.8" height="19.8" rx="1.8" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path {...STROKE} strokeWidth="2.2" d="M19.6 24.4h8.8M19.6 30h8.8" />
    </>
  ),
  rings: (
    <>
      <g {...STROKE}>
        <circle cx="19.7" cy="24.6" r="6.9" />
        <circle cx="28.3" cy="24.6" r="6.9" />
      </g>
      <path d="M24 9.6l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z" fill={INK} />
    </>
  ),
  cap: (
    <>
      <path d="M24 14.6 39 21.5l-15 6.9-15-6.9z" fill={INK} />
      <path
        {...STROKE}
        d="M15.7 24v4.8c0 2 3.7 3.8 8.3 3.8s8.3-1.8 8.3-3.8V24M35.6 23v6.6"
      />
      <circle cx="35.6" cy="31.6" r="1.8" fill={INK} />
    </>
  ),
  scroll: (
    <>
      <rect x="12.6" y="16.4" width="22.8" height="14.8" rx="2.2" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <rect x="10.4" y="14.6" width="4.8" height="18.4" rx="2.4" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <rect x="32.8" y="14.6" width="4.8" height="18.4" rx="2.4" fill={STICK_PAPER} {...STICK_OUTLINE} />
      <path {...STROKE} strokeWidth="2.2" d="M18 21h12M18 24.6h8" />
      <path d="M24 31v5.6l2.6-1.8 2.6 1.8V31z" fill="var(--coral)" {...STICK_OUTLINE} />
    </>
  ),
  pram: (
    <>
      <path d="M15.8 22.4c0-4.3 3.5-7.8 7.8-7.8h5.4v7.8z" fill="var(--sky)" {...STICK_OUTLINE} />
      <path
        d="M11.2 22.4h17.6c4.3 0 7.8 3.3 8.2 7.6H16c-2.8 0-4.8-3.7-4.8-7.6z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <circle {...STROKE} cx="20.6" cy="35.4" r="3.4" />
      <path {...STROKE} d="M34.2 23.2l3-5.4h2.6" />
    </>
  ),
  cloud: (
    <>
      <path
        d="M15.2 31.8a5 5 0 0 1-.6-10 7 7 0 0 1 13.6-2.2 5.7 5.7 0 0 1 4.7 12.2z"
        fill={STICK_PAPER}
        {...STICK_OUTLINE}
      />
      <path {...STROKE} strokeWidth="2.2" d="M18 35.4v2.2M24 35.4v2.2M30 35.4v2.2" />
    </>
  ),
}
```

`sticker.tsx` needs no change: it already imports `StickerMark` from `@/components/studio/stickers`.

- [ ] **Step 2: Create `src/components/studio/sheet-dressing.tsx`**

```tsx
import { Sticker } from '@/components/studio/sticker'
import type { StickerColor } from '@/components/studio/stickers'
import type { OccasionId } from '@/lib/occasions'
import { getOccasion } from '@/lib/occasions'

const SPOTS = [
  'absolute -right-5 -top-6',
  'absolute -left-6 bottom-14',
  'absolute -right-7 top-[38%]',
]
const ROTATION = [12, -10, 8]
const COLORS: Record<OccasionId, ReadonlyArray<StickerColor>> = {
  birthday: ['coral', 'sky', 'butter'],
  wedding: ['paper', 'sky', 'mint'],
  graduation: ['mint', 'butter', 'sky'],
  newbaby: ['sky', 'butter', 'coral'],
}

/** Kit stickers tucked around the composer sheet while an occasion box is picked. */
export function SheetDressing({ occasion }: { occasion: OccasionId | null }) {
  const kit = getOccasion(occasion)
  if (!kit) return null
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10">
      {kit.dressing.map((name, index) => (
        <span key={name} className={SPOTS[index]}>
          <Sticker
            name={name}
            color={COLORS[kit.id][index]}
            size={46}
            rotation={ROTATION[index]}
          />
        </span>
      ))}
    </span>
  )
}
```

- [ ] **Step 3: Create `src/components/studio/occasion-tag.tsx`**

```tsx
import { cn } from '@/lib/utils'
import type { OccasionId } from '@/lib/occasions'
import { getOccasion } from '@/lib/occasions'

const TAG_CLASS: Record<OccasionId, string> = {
  birthday: 'bg-coral text-ink',
  wedding: 'bg-cobalt text-paper',
  graduation: 'bg-mint text-ink',
  newbaby: 'bg-sky text-ink',
}

/** "Birthday box" pill: one component wherever a kit is named. */
export function OccasionTag({ occasion }: { occasion: OccasionId | null | undefined }) {
  const kit = getOccasion(occasion ?? null)
  if (!kit) return null
  return (
    <span
      className={cn(
        'inline-flex h-7 items-center rounded-full border-2 border-ink px-3 font-sans text-xs font-semibold leading-none',
        TAG_CLASS[kit.id],
      )}
    >
      {kit.label} box
    </span>
  )
}
```

- [ ] **Step 4: Let the paper sheet take a tape colour and dressing**

In `paper-sheet.tsx` add two optional props `tapeClassName?: string` and `dressing?: ReactNode`. The tape `<span>` className starts `cn('pointer-events-none absolute … bg-butter …', tapeClassName)` and `{dressing}` is rendered as the last child of the `data-slot="paper-sheet"` wrapper.

- [ ] **Step 5: Create the tray**

`src/components/desk/occasion-tray-item.tsx`:

```tsx
import { Sticker } from '@/components/studio/sticker'
import type { StickerColor, StickerName } from '@/components/studio/stickers'
import { cn } from '@/lib/utils'

export type OccasionTrayItemProps = {
  selected: boolean
  label: string
  icon: StickerName
  color: StickerColor
  price: string
  disabled?: boolean
  onPick: () => void
}

const TILE =
  'flex w-[84px] flex-col items-center gap-1.5 rounded-[12px] border-2 border-ink bg-paper px-2 pb-2 pt-2.5 text-ink shadow-hard-sm transition-[translate,box-shadow,background-color] duration-150 ease-out hover:-translate-x-px hover:-translate-y-px hover:shadow-hard focus-visible:ring-3 focus-visible:ring-cobalt/70 active:translate-x-[2px]! active:translate-y-[2px]! active:shadow-[2px_2px_0_0_var(--ink)]! disabled:pointer-events-none disabled:opacity-45 disabled:shadow-none'

/** One die-cut sticker button in the box tray. */
export function OccasionTrayItem({
  selected,
  label,
  icon,
  color,
  price,
  disabled = false,
  onPick,
}: OccasionTrayItemProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${label} box, ${price}`}
      disabled={disabled}
      onClick={onPick}
      className={cn(TILE, selected && 'bg-butter')}
    >
      <Sticker name={icon} color={color} size={40} rotation={selected ? 0 : -8} />
      <span className="font-sans text-sm font-semibold leading-none">{label}</span>
      <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {price}
      </span>
    </button>
  )
}
```

`src/components/desk/occasion-tray.tsx`:

```tsx
import type { StickerColor } from '@/components/studio/stickers'
import { formatNaira, OCCASIONS, PREMIUM_PRICE_NAIRA } from '@/lib/occasions'
import type { OccasionId } from '@/lib/occasions'
import { OccasionTrayItem } from './occasion-tray-item'

export type OccasionTrayProps = {
  value: OccasionId | null
  onChange: (id: OccasionId | null) => void
  disabled?: boolean
}

const TRAY_COLORS: Record<OccasionId, StickerColor> = {
  birthday: 'coral',
  wedding: 'paper',
  graduation: 'mint',
  newbaby: 'sky',
}

/** Sticker row that picks the box: Classic (free) or an occasion kit (₦500). */
export function OccasionTray({ value, onChange, disabled = false }: OccasionTrayProps) {
  const kit = OCCASIONS.find((item) => item.id === value)
  const caption = kit
    ? `${kit.label} box · ${formatNaira(PREMIUM_PRICE_NAIRA)}. ${kit.blurb}`
    : 'Classic box · free. A butter-yellow box with stickers.'

  return (
    <div className="mt-7">
      <div role="group" aria-label="Box for this note" className="flex flex-wrap gap-3">
        <OccasionTrayItem
          selected={value === null}
          label="Classic"
          icon="gift"
          color="butter"
          price="Free"
          disabled={disabled}
          onPick={() => onChange(null)}
        />
        {OCCASIONS.map((item) => (
          <OccasionTrayItem
            key={item.id}
            selected={value === item.id}
            label={item.label}
            icon={item.icon}
            color={TRAY_COLORS[item.id]}
            price={formatNaira(PREMIUM_PRICE_NAIRA)}
            disabled={disabled}
            onPick={() => onChange(item.id)}
          />
        ))}
      </div>
      <p
        aria-live="polite"
        className="mt-3 font-sans text-sm font-medium leading-relaxed text-paper/85"
      >
        {caption}
      </p>
    </div>
  )
}
```

- [ ] **Step 6: Create `src/components/desk/sheet-options.tsx`**

```tsx
import { OccasionTray } from '@/components/desk/occasion-tray'
import type { OccasionId } from '@/lib/occasions'

export type SheetOptionsProps = {
  occasion: OccasionId | null
  onOccasionChange: (id: OccasionId | null) => void
  disabled?: boolean
  /** Status line for payment progress (confirming, seal ready, not paid). */
  notice?: string | null
}

/** Everything under the sheet that is not the note itself: box choice and payment status. */
export function SheetOptions({
  occasion,
  onOccasionChange,
  disabled = false,
  notice = null,
}: SheetOptionsProps) {
  return (
    <div>
      <OccasionTray value={occasion} onChange={onOccasionChange} disabled={disabled} />
      {notice ? (
        <p
          role="status"
          className="mt-3 inline-block rounded-[10px] border-2 border-ink bg-paper px-3 py-2 font-sans text-sm font-semibold text-ink shadow-hard-xs"
        >
          {notice}
        </p>
      ) : null}
    </div>
  )
}
```

- [ ] **Step 7: Add `occasion` to the composer state**

In `use-composer.ts` add:

```ts
const setOccasion = useCallback((occasion: OccasionId | null) => {
  setDraft((previous) => {
    const design: GiftDesign = { ...previous.design }
    if (occasion) design.occasion = occasion
    else delete design.occasion
    return { ...previous, design }
  })
}, [])
```

and return it. In `composer-panel.tsx` add the props `occasion: OccasionId | null` and `options?: ReactNode`; compute `const kit = getOccasion(occasion)` and render:

```tsx
        <PaperSheet
          …existing props…
          tapeClassName={kit?.tapeClass}
          dressing={<SheetDressing occasion={occasion} />}
        />
      </div>
      {options}
```

- [ ] **Step 8: Wire the desk**

`use-desk.ts`: expose `occasion: composer.draft.design.occasion ?? null`, `setOccasion: composer.setOccasion`. `desk-page.tsx` passes `occasion`, `onOccasionChange={desk.setOccasion}` and:

```tsx
            options={
              <SheetOptions
                occasion={desk.occasion}
                onOccasionChange={desk.setOccasion}
                disabled={desk.isSending}
              />
            }
```

- [ ] **Step 9: Name the kit on the shelf and in the share dialog**

`shelf-entry-card.tsx`: inside the header row, after `<StatusPill>`, wrap the date in a flex column with `<OccasionTag occasion={isDraft ? null : entry.message.design.occasion} />` for sent notes.

`share-dialog-body.tsx`: move the "Gift link" `<div>` (label + input) into `share-link-field.tsx` (`ShareLinkField({ url })`) to keep the file under 100 lines, and change the description:

```tsx
const kit = getOccasion(note.design.occasion ?? null)
…
          {kit
            ? `They’ll open a ${kit.label.toLowerCase()} box packed with stickers.`
            : 'They get a box to tap open.'}{' '}
          Send the link, or hand over the gift file.
```

- [ ] **Step 10: Gates and commit**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: all pass.

```bash
git add src/components src/hooks
git commit -m "feat: occasion tray and sheet dressing in the composer, kit tags on shelf and share"
```

---

### Task 6: Payment sheet, checkout state and resume-on-return

**Files:**
- Create: `src/lib/checkout-state.ts`, `src/hooks/use-send-note.ts`, `src/hooks/use-premium-checkout.ts`, `src/components/desk/checkout-sheet.tsx`, `src/components/ui/input.tsx` (CLI)
- Modify: `src/hooks/use-desk.ts`, `src/components/desk/desk-page.tsx`, `src/components/desk/composer-actions.tsx`, `share-dialog.tsx`
- Test: `tests/unit/checkout-state.test.ts`

**Interfaces:**
- Consumes: `startPremiumCheckout`, `confirmOrder` (Task 4)
- Produces:
  - `readPendingCheckout(storage)`, `writePendingCheckout(storage, pending)`, `clearPendingCheckout(storage)`, `readCheckoutEmail(storage)`, `writeCheckoutEmail(storage, email)`, `browserStorage()`
  - `useSendNote({ ownerKey, draft, resetSheet, onRemoveDraft }) → { send, sealWithOrder(reference, draftId): boolean, shareNote, closeShare, isSending, sendError }`
  - `usePremiumCheckout({ ownerKey, onPaid }) → { sheetOpen, email, setEmail, requestPayment(draftId), pay, closeSheet, starting, resuming, error, notice, notify, clearNotice }`
  - `useDesk().premiumPrice: string | null`

- [ ] **Step 1: Write the failing test**

`tests/unit/checkout-state.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import {
  clearPendingCheckout,
  PENDING_CHECKOUT_KEY,
  readCheckoutEmail,
  readPendingCheckout,
  writeCheckoutEmail,
  writePendingCheckout,
} from '@/lib/checkout-state'

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(initial))
  return {
    get length() {
      return data.size
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => void data.delete(key),
    setItem: (key, value) => void data.set(key, value),
  }
}

const reference = `tk-${'b'.repeat(32)}`

describe('pending checkout record', () => {
  it('round-trips a valid record and survives when storage is missing', () => {
    const storage = fakeStorage()
    writePendingCheckout(storage, { reference, draftId: 'draft-1', createdAt: Date.now() })
    expect(readPendingCheckout(storage)).toEqual({ reference, draftId: 'draft-1', createdAt: expect.any(Number) })
    expect(() => writePendingCheckout(null, { reference, draftId: 'draft-1', createdAt: 0 })).not.toThrow()
    expect(readPendingCheckout(null)).toBeNull()
  })

  it('ignores corrupt, foreign and expired records', () => {
    const old = JSON.stringify({ reference, draftId: 'draft-1', createdAt: Date.now() - 25 * 60 * 60 * 1000 })
    const storage = fakeStorage({
      [PENDING_CHECKOUT_KEY]: 'not json',
      other: JSON.stringify({ reference: 'nope', draftId: 'draft-1', createdAt: Date.now() }),
      expired: old,
    })
    expect(readPendingCheckout(storage)).toBeNull()
    storage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify({ reference: 'nope', draftId: 'd', createdAt: Date.now() }))
    expect(readPendingCheckout(storage)).toBeNull()
    storage.setItem(PENDING_CHECKOUT_KEY, old)
    expect(readPendingCheckout(storage)).toBeNull()
    clearPendingCheckout(storage)
    expect(storage.getItem(PENDING_CHECKOUT_KEY)).toBeNull()
  })
})

describe('saved checkout email', () => {
  it('remembers the last email on the device', () => {
    const storage = fakeStorage()
    expect(readCheckoutEmail(storage)).toBe('')
    writeCheckoutEmail(storage, 'ada@example.com')
    expect(readCheckoutEmail(storage)).toBe('ada@example.com')
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm vitest run tests/unit/checkout-state.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create `src/lib/checkout-state.ts`**

```ts
import { ORDER_REFERENCE_PATTERN } from './occasions'

export const PENDING_CHECKOUT_KEY = 'thankful:pending-checkout:v1'
export const CHECKOUT_EMAIL_KEY = 'thankful:checkout-email:v1'
/** A payment that was never confirmed is forgotten after a day. */
export const PENDING_CHECKOUT_TTL_MS = 24 * 60 * 60 * 1000

export type PendingCheckout = { reference: string; draftId: string; createdAt: number }

/** The few Storage methods we use, so tests can pass a plain object. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** localStorage when it exists (never during SSR, never in locked-down modes). */
export function browserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readPendingCheckout(
  storage: StorageLike | null,
  now = Date.now(),
): PendingCheckout | null {
  const raw = storage?.getItem(PENDING_CHECKOUT_KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PendingCheckout>
    if (
      typeof parsed.reference !== 'string' ||
      !ORDER_REFERENCE_PATTERN.test(parsed.reference) ||
      typeof parsed.draftId !== 'string' ||
      typeof parsed.createdAt !== 'number' ||
      now - parsed.createdAt > PENDING_CHECKOUT_TTL_MS
    ) {
      return null
    }
    return { reference: parsed.reference, draftId: parsed.draftId, createdAt: parsed.createdAt }
  } catch {
    return null
  }
}

export function writePendingCheckout(storage: StorageLike | null, pending: PendingCheckout): void {
  storage?.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pending))
}

export function clearPendingCheckout(storage: StorageLike | null): void {
  storage?.removeItem(PENDING_CHECKOUT_KEY)
}

export function readCheckoutEmail(storage: StorageLike | null): string {
  return storage?.getItem(CHECKOUT_EMAIL_KEY) ?? ''
}

export function writeCheckoutEmail(storage: StorageLike | null, email: string): void {
  storage?.setItem(CHECKOUT_EMAIL_KEY, email)
}
```

- [ ] **Step 4: Add the shadcn input**

Run: `pnpm dlx shadcn@latest add input`
Then open `src/components/ui/input.tsx` and confirm its import reads `from "@/lib/utils"`. If the CLI wrote `from "cn"`, fix it to `@/lib/utils`.

- [ ] **Step 5: Create `src/hooks/use-send-note.ts`**

```ts
import { useCallback, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { GiftView } from '@/lib/contracts'
import type { Draft } from '@/lib/draft-schema'
import { isPremiumNote } from '@/lib/occasions'
import { createMessage } from '@/server/functions/messages'

export type ShareNote = {
  recipientName: string
  senderName: string
  body: string
  design: GiftView['design']
  opensAt: string | null
  createdAt: string
  token: string
  path: string
}

export type SendInput = ReturnType<typeof toSendInput>

/** The draft as the server expects it: only the design fields we support travel. */
export function toSendInput(draft: Draft, orderReference?: string) {
  const { occasion } = draft.design
  return {
    recipientName: draft.recipientName,
    senderName: draft.senderName,
    body: draft.body,
    design: {
      sheet: draft.design.sheet,
      stickers: [...draft.design.stickers],
      ...(occasion ? { occasion } : {}),
    },
    ...(draft.opensAt ? { opensAt: draft.opensAt } : {}),
    ...(orderReference ? { orderReference } : {}),
  }
}

function friendlySendError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  if (/too many notes/i.test(message)) {
    return 'That is 30 notes this hour — take a breather, then try again.'
  }
  if (/payment|₦500/i.test(message)) return message
  return 'Couldn’t seal that sheet. Check your connection and try again.'
}

type Args = {
  ownerKey: string | null
  draft: Draft
  resetSheet: () => void
  onRemoveDraft: (id: string) => Promise<void>
}

/** Sealing: free notes go straight to the server; premium notes arrive with an order. */
export function useSendNote({ ownerKey, draft, resetSheet, onRemoveDraft }: Args) {
  const queryClient = useQueryClient()
  const [shareNote, setShareNote] = useState<ShareNote | null>(null)
  const draftRef = useRef(draft)
  draftRef.current = draft

  const mutation = useMutation({
    mutationFn: async (input: { snapshot: Draft; orderReference?: string }) => {
      if (!ownerKey) throw new Error('This device is not ready yet.')
      return createMessage({
        data: { ownerKey, ...toSendInput(input.snapshot, input.orderReference) },
      })
    },
    onSuccess: async (created, input) => {
      const snapshot = input.snapshot
      await onRemoveDraft(snapshot.id).catch(() => undefined)
      setShareNote({
        recipientName: snapshot.recipientName.trim(),
        senderName: snapshot.senderName.trim(),
        body: snapshot.body,
        design: toSendInput(snapshot).design,
        opensAt: snapshot.opensAt ?? null,
        createdAt: new Date().toISOString(),
        token: created.token,
        path: created.path,
      })
      resetSheet()
      if (ownerKey) await queryClient.invalidateQueries({ queryKey: ['shelf', ownerKey] })
    },
  })

  const seal = useCallback(
    (orderReference?: string): boolean => {
      const snapshot = draftRef.current
      if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return false
      mutation.mutate({
        snapshot: {
          ...snapshot,
          design: { ...snapshot.design, stickers: [...snapshot.design.stickers] },
        },
        orderReference,
      })
      return true
    },
    [mutation],
  )

  const send = useCallback(() => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return
    if (isPremiumNote(snapshot)) return
    seal()
  }, [seal])

  /** Seals the draft a payment was started for. False when that draft is gone. */
  const sealWithOrder = useCallback(
    (orderReference: string, draftId: string): boolean =>
      draftRef.current.id === draftId && seal(orderReference),
    [seal],
  )

  return {
    send,
    seal,
    sealWithOrder,
    shareNote,
    closeShare: () => setShareNote(null),
    isSending: mutation.isPending,
    sendError: mutation.error ? friendlySendError(mutation.error) : null,
  }
}
```

The premium branch lives in `use-desk.ts` because it needs the drafts store and the checkout hook (Step 7).

- [ ] **Step 6: Create `src/hooks/use-premium-checkout.ts` and `src/components/desk/checkout-sheet.tsx`**

```ts
import { useCallback, useEffect, useRef, useState } from 'react'
import { startCheckoutInputSchema } from '@/lib/contracts'
import {
  browserStorage,
  clearPendingCheckout,
  readCheckoutEmail,
  readPendingCheckout,
  writeCheckoutEmail,
  writePendingCheckout,
} from '@/lib/checkout-state'
import { confirmOrder, startPremiumCheckout } from '@/server/functions/payments'

export type PaidOrder = { reference: string; draftId: string }

export const NO_PAYMENT_NOTICE =
  'That payment didn’t go through. Your note is still here as a draft.'
export const CONFIRM_ERROR_NOTICE =
  'Couldn’t confirm your payment. Check your connection and reload — your note is still here.'

type Phase = 'idle' | 'starting' | 'resuming'

/** Starts a ₦500 payment and picks it up again when the sender comes back. */
export function usePremiumCheckout(args: { ownerKey: string | null; onPaid: (order: PaidOrder) => void }) {
  const { ownerKey } = args
  const onPaidRef = useRef(args.onPaid)
  onPaidRef.current = args.onPaid

  const [sheetFor, setSheetFor] = useState<string | null>(null)
  const [email, setEmail] = useState(() => readCheckoutEmail(browserStorage()))
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const start = useCallback(
    async (draftId: string, payerEmail: string) => {
      if (!ownerKey) return
      setPhase('starting')
      setError(null)
      try {
        const result = await startPremiumCheckout({ data: { ownerKey, email: payerEmail } })
        writeCheckoutEmail(browserStorage(), payerEmail)
        setSheetFor(null)
        if (result.authorizationUrl) {
          writePendingCheckout(browserStorage(), {
            reference: result.reference,
            draftId,
            createdAt: Date.now(),
          })
          window.location.assign(result.authorizationUrl)
          return
        }
        clearPendingCheckout(browserStorage())
        onPaidRef.current({ reference: result.reference, draftId })
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Couldn’t start the payment. Try again.')
      } finally {
        setPhase('idle')
      }
    },
    [ownerKey],
  )

  const requestPayment = useCallback(
    (draftId: string) => {
      setError(null)
      if (email) {
        void start(draftId, email)
      } else {
        setSheetFor(draftId)
      }
    },
    [email, start],
  )

  const pay = useCallback(() => {
    if (!sheetFor) return
    const parsed = startCheckoutInputSchema.shape.email.safeParse(email.trim())
    if (!parsed.success) {
      setError('Add an email so Paystack can send your receipt.')
      return
    }
    void start(sheetFor, parsed.data)
  }, [email, sheetFor, start])

  // A payment started earlier (back from Paystack, or the app reopened) is
  // confirmed once on mount; a paid seal is handed to the desk.
  useEffect(() => {
    const pending = readPendingCheckout(browserStorage())
    if (!pending) return
    let cancelled = false
    setPhase('resuming')
    confirmOrder({ data: { reference: pending.reference } })
      .then((result) => {
        if (cancelled) return
        if (result.status === 'paid') onPaidRef.current(pending)
        else if (result.status !== 'pending') setNotice(NO_PAYMENT_NOTICE)
        if (result.status !== 'pending') clearPendingCheckout(browserStorage())
      })
      .catch(() => {
        if (!cancelled) setNotice(CONFIRM_ERROR_NOTICE)
      })
      .finally(() => {
        if (!cancelled) setPhase('idle')
      })
    return () => {
      cancelled = true
    }
  }, [])

  return {
    sheetOpen: sheetFor !== null,
    email,
    setEmail,
    requestPayment,
    pay,
    closeSheet: () => setSheetFor(null),
    starting: phase === 'starting',
    resuming: phase === 'resuming',
    error,
    notice,
    notify: setNotice,
    clearNotice: () => setNotice(null),
  }
}
```

`src/components/desk/checkout-sheet.tsx`:

```tsx
import { CreditCard, LoaderCircle } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

const SHEET_CLASS =
  'gap-0 overflow-y-auto rounded-[18px] border-2 border-ink bg-paper p-0 text-ink shadow-hard'

export type CheckoutSheetProps = {
  occasionLabel: string
  email: string
  onEmailChange: (value: string) => void
  onPay: () => void
  onClose: () => void
  busy: boolean
  error: string | null
}

/** The one place a sender gives an email: paying ₦500 for an occasion box. */
export function CheckoutSheet({
  occasionLabel,
  email,
  onEmailChange,
  onPay,
  onClose,
  busy,
  error,
}: CheckoutSheetProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose()
      }}
    >
      <DialogContent
        showCloseButton={false}
        className={SHEET_CLASS}
      >
        <div className="border-b-2 border-ink bg-butter px-6 py-5">
          <DialogTitle className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em] text-ink">
            Pay ₦500 for the {occasionLabel} box
          </DialogTitle>
          <DialogDescription className="mt-1 font-sans text-sm font-medium leading-relaxed text-ink/80">
            Paystack takes it from here — card, bank transfer or USSD. Your note
            is saved on this device and will be waiting when you get back.
          </DialogDescription>
        </div>
        <div className="space-y-4 px-6 py-5">
          <div>
            <label
              htmlFor="checkout-email"
              className="mb-1.5 block font-sans text-xs font-semibold text-muted-foreground"
            >
              Email for your receipt
            </label>
            <Input
              id="checkout-email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  onPay()
                }
              }}
            />
          </div>
          <ArcadeButton variant="primary" className="w-full" onClick={onPay} disabled={busy}>
            {busy ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <CreditCard aria-hidden="true" />
            )}
            Continue to payment
          </ArcadeButton>
          {error ? (
            <p
              role="alert"
              className="rounded-[8px] border-2 border-coral px-2.5 py-1.5 font-sans text-sm font-semibold text-ink"
            >
              {error}
            </p>
          ) : null}
          <ArcadeButton variant="outline" className="w-full" onClick={onClose} disabled={busy}>
            Not now
          </ArcadeButton>
        </div>
      </DialogContent>
    </Dialog>
  )
}
```

- [ ] **Step 7: Compose everything in `use-desk.ts`**

The hook shrinks: sealing moves to `useSendNote`, payment to `usePremiumCheckout`. Target outline:

```ts
export function useDesk() {
  const ownerKey = useOwnerKey()
  const drafts = useDrafts()
  const composer = useComposer(drafts)
  const shelf = useShelf(ownerKey)
  const toss = usePendingToss()
  const [paidOrder, setPaidOrder] = useState<PaidOrder | null>(null)

  const send = useSendNote({
    ownerKey,
    draft: composer.draft,
    resetSheet: composer.resetSheet,
    onRemoveDraft: drafts.removeDraft,
  })
  const checkout = usePremiumCheckout({ ownerKey, onPaid: setPaidOrder })
  const { sealWithOrder } = send
  const { notify } = checkout

  // A paid seal is used as soon as the draft it was started for is on the desk.
  useEffect(() => {
    if (!paidOrder || !drafts.ready || !ownerKey) return
    setPaidOrder(null)
    if (!sealWithOrder(paidOrder.reference, paidOrder.draftId)) {
      notify(SEAL_READY_NOTICE)
    }
  }, [paidOrder, drafts.ready, ownerKey, sealWithOrder, notify])

  // Seal & send: premium notes ask for ₦500 first, and the draft is saved
  // to IndexedDB before the browser leaves for Paystack.
  const handleSend = useCallback(async () => {
    const snapshot = draftRef.current
    if (!snapshot.recipientName.trim() || !snapshot.body.trim()) return
    if (!isPremiumNote(snapshot)) {
      send.seal()
      return
    }
    await drafts.saveDraft(snapshot)
    checkout.requestPayment(snapshot.id)
  }, [drafts.saveDraft, checkout.requestPayment, send.seal])

  const premiumPrice = isPremiumNote(composer.draft) ? formatNaira(PREMIUM_PRICE_NAIRA) : null
  const notice = checkout.notice ?? (checkout.resuming ? 'Confirming your payment…' : null)

  return {
    …existing fields…,
    occasion: composer.draft.design.occasion ?? null,
    setOccasion: composer.setOccasion,
    premiumPrice,
    notice,
    clearNotice: checkout.clearNotice,
    isSending: send.isSending || checkout.starting,
    sendError: send.sendError,
    send: () => void handleSend(),
  }
}
```

`SEAL_READY_NOTICE` is exported from `use-premium-checkout.ts`:

```ts
export const SEAL_READY_NOTICE =
  'Your ₦500 seal is ready. Pick an occasion box and it will be used when you seal.'
```

`checkout.requestPayment` must be a stable identity (it is a `useCallback`), and `draftRef` is kept in `use-desk.ts` as today.

The desk's `send` now returns nothing (`() => void handleSend()`); `ComposerActions.onSend: () => void` stays.

- [ ] **Step 8: Surface price, sheet and status on the page**

`composer-actions.tsx` gains `premiumPrice?: string | null` and labels the button:

```tsx
            {isSending ? 'Sealing…' : premiumPrice ? `Seal & send · ${premiumPrice}` : 'Seal & send'}
```

`desk-page.tsx` adds `premiumPrice={desk.premiumPrice}`, `notice={desk.notice}` on `SheetOptions`, and renders:

```tsx
      {desk.checkoutOpen ? (
        <CheckoutSheet
          occasionLabel={desk.occasionLabel}
          email={desk.checkoutEmail}
          onEmailChange={desk.setCheckoutEmail}
          onPay={desk.pay}
          onClose={desk.closeCheckout}
          busy={desk.checkoutBusy}
          error={desk.checkoutError}
        />
      ) : null}
```

so `useDesk` also returns `checkoutOpen`, `checkoutEmail`, `setCheckoutEmail`, `pay`, `closeCheckout`, `checkoutBusy: checkout.starting`, `checkoutError: checkout.error`, and `occasionLabel: getOccasion(composer.draft.design.occasion)?.label ?? 'occasion'`.

- [ ] **Step 9: Gates and commit**

Run: `pnpm typecheck && pnpm lint && pnpm test`
Expected: all pass; `checkout-state` tests green.

```bash
git add src/lib/checkout-state.ts src/hooks src/components/desk src/components/ui/input.tsx tests/unit/checkout-state.test.ts
git commit -m "feat: ₦500 checkout sheet, Paystack redirect and resume-on-return"
```

---

### Task 7: End-to-end test for the paid flow (simulated Paystack)

**Files:**
- Create: `tests/e2e/premium.spec.ts`
- Modify: `playwright.config.ts`

**Interfaces:**
- Consumes: the whole paid flow.

- [ ] **Step 1: Turn the simulated Paystack on for the e2e server only**

In `playwright.config.ts`:

```ts
  webServer: {
    command: 'node scripts/e2e-server.mjs',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 240_000,
    // The e2e run pays with the simulated Paystack; no key is needed.
    env: { ...process.env, PAYSTACK_MOCK: '1' },
  },
```

- [ ] **Step 2: Write `tests/e2e/premium.spec.ts`**

```ts
import { expect, test } from '@playwright/test'

const stamp = () => Math.random().toString(36).slice(2, 8)

function trackErrors(page: import('@playwright/test').Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

/** Writes a note and picks an occasion box from the sticker tray. */
async function writeOccasionNote(page: import('@playwright/test').Page, kit: string) {
  const name = `${kit} fan ${stamp()}`
  await page.goto('/')
  await page.getByLabel('Recipient name').fill(name)
  await page.getByLabel('Your note').fill('Thank you for standing by me all year.')
  await page.getByRole('button', { name: new RegExp(`^${kit} box`) }).click()
  await expect(page.getByText(new RegExp(`${kit} box · ₦500`))).toBeVisible()
  return name
}

test('an occasion box is paid for before it seals, and opens as a birthday box', async ({
  page,
  browser,
}) => {
  const errors = trackErrors(page)
  const name = await writeOccasionNote(page, 'Birthday')

  const seal = page.getByRole('button', { name: 'Seal & send · ₦500' })
  await expect(seal).toBeEnabled()
  await seal.click()

  // One email field, only because Paystack requires one.
  const sheet = page.getByRole('dialog', { name: 'Pay ₦500 for the Birthday box' })
  await sheet.getByLabel('Email for your receipt').fill(`tunde-${stamp()}@example.com`)
  await sheet.getByRole('button', { name: 'Continue to payment' }).click()

  // The simulated Paystack returns the payer straight to the desk, which
  // confirms the payment and seals the note by itself.
  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await expect(dialog.getByText(/birthday box packed with stickers/)).toBeVisible()
  const url = await dialog.getByLabel('Gift link').inputValue()
  await dialog.getByRole('button', { name: 'Done' }).click()

  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await expect(frame.locator('#gift')).toHaveAttribute('data-occasion', 'birthday')
  await frame.locator('#gift-box').evaluate((element) => (element as HTMLElement).click())
  await expect(frame.locator('#gift-sheet')).toBeVisible({ timeout: 5_000 })
  await expect(frame.locator('#gift-sheet')).toContainText('standing by me')
  await recipientContext.close()

  // The shelf names the kit. Clean up the server row.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Birthday box')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})

test('a payment started in a tab that closed is picked up when the desk reopens', async ({
  page,
  context,
}) => {
  const name = await writeOccasionNote(page, 'Wedding')
  await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Email for your receipt').fill('ngozi@example.com')
  // The payer leaves instead of coming back from Paystack.
  await page.route(/\/\?trxref=/, (route) => route.abort())
  await sheet.getByRole('button', { name: 'Continue to payment' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 10_000 })
  await page.close()

  const reopened = await context.newPage()
  const errors = trackErrors(reopened)
  await reopened.goto('/')
  const dialog = reopened.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await dialog.getByRole('button', { name: 'Done' }).click()
  await reopened.reload()
  const card = reopened.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Wedding box')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await reopened.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await reopened.waitForTimeout(800)
  expect(errors).toEqual([])
})
```

- [ ] **Step 3: Run the paid flow end to end**

Run: `pnpm test:e2e -- premium`
Expected: both tests pass on `desktop` and `mobile` (4 passing). Then the full suite `pnpm test:e2e` stays green (the existing free flow is untouched).

- [ ] **Step 4: Commit**

```bash
git add playwright.config.ts tests/e2e/premium.spec.ts
git commit -m "test: paid occasion flow end to end with the simulated Paystack"
```

---

### Task 8: Time lock

**Files:**
- Create: `src/gift-runtime/lock.ts`, `src/components/desk/lock-until-control.tsx`
- Modify: `src/gift-runtime/types.ts`, `design.ts`, `template.ts`, `scene.ts`, `scene.css`, `generated/runtime-bundle.ts`, `src/lib/gift-download.ts`, `src/routes/g/$token.tsx`, `src/hooks/use-mark-gift-opened.ts`, `use-composer.ts`, `use-desk.ts`, `src/components/desk/sheet-options.tsx`, `composer-panel.tsx`, `share-dialog-body.tsx`, `shelf-entry-card.tsx`, `src/components/studio/status-pill.tsx`
- Test: `tests/unit/gift-lock.test.ts`, `tests/e2e/premium.spec.ts` (third test)

**Interfaces:**
- Produces: `GiftPayload.opensAt?: string`; `isLockedAt(opensAtMs, nowMs)`, `formatLockEta(opensAtMs, nowMs)`, `formatLockWhen(opensAtMs)` in `@/gift-runtime/lock`; scene root carries `data-locked="true"` while shut; the runtime posts `{ type: 'thankful:gift-opened' }` to the parent when a box that was locked finally opens; `useComposer().setOpensAt(iso | undefined)`; `useMarkGiftOpened(token, { locked, iframeRef })`; `NoteStatus` gains `'locked'`.

A lock is a delight feature, not security: the offline `.html` carries the note and uses the reader's own clock. The link version also keeps the note in the payload so both formats behave identically.

- [ ] **Step 1: Write the failing unit test**

`tests/unit/gift-lock.test.ts`:

```ts
import { describe, expect, it } from 'vitest'
import { renderGiftHtml } from '@/gift-runtime'
import { formatLockEta, isLockedAt } from '@/gift-runtime/lock'

const HOUR = 60 * 60 * 1000
const NOW = Date.parse('2026-12-17T10:00:00.000Z')

describe('gift runtime lock', () => {
  it('is locked only while the opening time is in the future', () => {
    expect(isLockedAt(NOW + HOUR, NOW)).toBe(true)
    expect(isLockedAt(NOW - HOUR, NOW)).toBe(false)
    // An unreadable time never locks a gift.
    expect(isLockedAt(Number.NaN, NOW)).toBe(false)
  })

  it('counts down in days, hours and seconds', () => {
    expect(formatLockEta(NOW + 2 * HOUR + 5 * 60 * 1000, NOW)).toBe('Opens in 2h 05m')
    expect(formatLockEta(NOW + 50 * HOUR, NOW)).toBe('Opens in 2 days 2h')
    expect(formatLockEta(NOW + 3 * 60 * 1000 + 2 * 1000, NOW)).toBe('Opens in 03m 02s')
    expect(formatLockEta(NOW + 24 * HOUR, NOW)).toBe('Opens in 1 day')
    expect(formatLockEta(NOW - 1000, NOW)).toBe('Open now')
  })

  it('carries the opening time in the payload and leaves classic notes untouched', () => {
    const locked = renderGiftHtml({
      recipientName: 'Ada',
      senderName: '',
      body: 'Hi',
      opensAt: '2026-12-25T07:00:00.000Z',
    })
    expect(locked).toContain('"opensAt":"2026-12-25T07:00:00.000Z"')
    const free = renderGiftHtml({ recipientName: 'Ada', senderName: '', body: 'Hi' })
    expect(free).not.toContain('"opensAt"')
    expect(free).toContain('id="gift-lock"')
  })
})
```

- [ ] **Step 2: Run to verify it fails**

Run: `pnpm vitest run tests/unit/gift-lock.test.ts`
Expected: FAIL — `@/gift-runtime/lock` cannot be resolved.

- [ ] **Step 3: Create `src/gift-runtime/lock.ts`**

```ts
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** A gift is shut only while its opening time is in the future. */
export function isLockedAt(opensAtMs: number, nowMs: number): boolean {
  return Number.isFinite(opensAtMs) && opensAtMs > nowMs
}

/** "Opens in 2 days 2h", "Opens in 2h 05m" or "Opens in 03m 02s". */
export function formatLockEta(opensAtMs: number, nowMs: number): string {
  const remaining = opensAtMs - nowMs
  if (remaining <= 0) return 'Open now'
  const days = Math.floor(remaining / DAY)
  const hours = Math.floor((remaining % DAY) / HOUR)
  const minutes = Math.floor((remaining % HOUR) / MINUTE)
  const seconds = Math.floor((remaining % MINUTE) / 1000)
  const pad = (value: number) => String(value).padStart(2, '0')
  if (days > 0) {
    const dayWord = days === 1 ? 'day' : 'days'
    return `Opens in ${days} ${dayWord}${hours > 0 ? ` ${hours}h` : ''}`
  }
  if (hours > 0) return `Opens in ${hours}h ${pad(minutes)}m`
  return `Opens in ${pad(minutes)}m ${pad(seconds)}s`
}

/** "25 Dec · 12:00 am" in the reader's own timezone and language. */
export function formatLockWhen(opensAtMs: number): string {
  const date = new Date(opensAtMs)
  try {
    const day = date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
    const time = date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    return `${day} · ${time}`
  } catch {
    return ''
  }
}
```

- [ ] **Step 4: Carry `opensAt` and add the lock line to the scene markup**

`src/gift-runtime/types.ts` — `GiftPayload` gains `opensAt?: string`.

`src/gift-runtime/design.ts` — in `normalizeGiftPayload`, after the `createdAt` block:

```ts
  if (typeof source.opensAt === 'string' && Number.isFinite(Date.parse(source.opensAt))) {
    payload.opensAt = source.opensAt
  }
```

`src/gift-runtime/template.ts` — in `renderStageHtml`, add this line after the hint `<p>` so every gift ships with the (hidden) lock line:

```ts
    '  <p class="lock" id="gift-lock" aria-hidden="true">' +
    '<svg class="lock-svg" viewBox="0 0 24 24">' +
    '<path d="M7 10.5V8a5 5 0 0 1 10 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>' +
    '<rect x="4.6" y="10.5" width="14.8" height="10.2" rx="2.4" fill="currentColor"/>' +
    '</svg>' +
    '<span class="lock-eta" id="gift-lock-eta"></span>' +
    '<span class="lock-when" id="gift-lock-when"></span>' +
    '</p>\n'
```

- [ ] **Step 5: Add lock behaviour to `src/gift-runtime/scene.ts`**

Module level (above `boot()`):

```ts
import { formatLockEta, formatLockWhen, isLockedAt } from './lock'

const OPEN_LABEL_FALLBACK = 'Open your gift'
const LOCK_TICK_MS = 1000

/** Standalone files have no parent; the app's gift page listens for this. */
function notifyParent(type: string): void {
  if (window.parent === window) return
  window.parent.postMessage({ type }, '*')
}

function readOpensAtMs(element: HTMLElement | null): number {
  if (!element?.textContent) return Number.NaN
  try {
    const parsed = JSON.parse(element.textContent) as { opensAt?: unknown }
    return typeof parsed.opensAt === 'string' ? Date.parse(parsed.opensAt) : Number.NaN
  } catch {
    return Number.NaN
  }
}
```

Inside `boot()`, after the element aliases:

```ts
  const lockEtaEl = document.getElementById('gift-lock-eta')
  const lockWhenEl = document.getElementById('gift-lock-when')
  const openLabel = boxEl.getAttribute('aria-label') ?? OPEN_LABEL_FALLBACK
  const opensAtMs = readOpensAtMs(document.getElementById('gift-payload'))
  let locked = isLockedAt(opensAtMs, Date.now())
  const wasLocked = locked
  let lockTimer = 0

  function stopLockTimer(): void {
    if (lockTimer) window.clearInterval(lockTimer)
    lockTimer = 0
  }

  function tickLock(): void {
    const now = Date.now()
    if (!isLockedAt(opensAtMs, now)) {
      locked = false
      giftRoot.removeAttribute('data-locked')
      boxEl.removeAttribute('aria-disabled')
      boxEl.setAttribute('aria-label', openLabel)
      stopLockTimer()
      notifyParent('thankful:gift-unlocked')
      return
    }
    if (lockEtaEl) lockEtaEl.textContent = formatLockEta(opensAtMs, now)
  }

  if (locked) {
    giftRoot.setAttribute('data-locked', 'true')
    boxEl.setAttribute('aria-disabled', 'true')
    boxEl.setAttribute(
      'aria-label',
      `This gift opens on ${formatLockWhen(opensAtMs)}. It is still sealed.`,
    )
    if (lockWhenEl) lockWhenEl.textContent = formatLockWhen(opensAtMs)
    tickLock()
    lockTimer = window.setInterval(tickLock, LOCK_TICK_MS)
  }
```

In `openGift()`, the first two lines become:

```ts
    if (locked) {
      // Not yet: a small shake says "wait" without opening anything.
      if (!reducedMotion()) {
        giftRoot.classList.add('is-nudging')
        later(() => giftRoot.classList.remove('is-nudging'), 460)
      }
      return
    }
    if (state !== 'closed') return
```

and both branches that call `revealSheet()` add `if (wasLocked) notifyParent('thankful:gift-opened')` right after it.

- [ ] **Step 6: Add lock styles to `src/gift-runtime/scene.css`**

```css
/* Locked until a time: a countdown replaces "Tap the box". */
.lock {
  position: absolute;
  left: 0;
  right: 0;
  bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  z-index: 6;
  display: none;
  grid-template-rows: auto auto auto;
  justify-items: center;
  gap: 3px;
  padding: 0 16px;
  font-family: var(--font-sans);
  color: var(--hint);
  pointer-events: none;
}

.gift[data-locked] .lock {
  display: grid;
}

.gift[data-locked] .hint {
  display: none;
}

.lock-svg {
  width: 18px;
  height: 18px;
}

.lock-eta {
  font-size: clamp(15px, 4.2vw, 18px);
  font-weight: 600;
}

.lock-when {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  opacity: 0.85;
}

/* "Not yet": the closed box shakes its head when tapped while locked. */
.gift.is-nudging .box {
  animation: box-nudge 0.44s ease both;
}

@keyframes box-nudge {
  0%,
  100% {
    transform: rotateX(-24deg) rotateY(-34deg) rotateZ(-3deg);
  }
  20% {
    transform: rotateX(-24deg) rotateY(-34deg) rotateZ(-8deg) translateX(-5%);
  }
  50% {
    transform: rotateX(-24deg) rotateY(-34deg) rotateZ(4deg) translateX(5%);
  }
  80% {
    transform: rotateX(-24deg) rotateY(-34deg) rotateZ(-7deg) translateX(-3%);
  }
}
```

- [ ] **Step 7: Rebuild the runtime bundle**

Run: `pnpm gift:build && pnpm vitest run tests/unit/gift-lock.test.ts tests/unit/gift-runtime.test.ts`
Expected: estimated HTML under 250 KB; all tests pass.

- [ ] **Step 8: Carry `opensAt` to the recipient and gate "Opened"**

`src/lib/gift-download.ts` — `GiftDownloadPayload` picks `'opensAt'` too, and the call gains `opensAt: payload.opensAt ?? undefined`.

`src/routes/g/$token.tsx`:

```tsx
import { useRef } from 'react'
import { isLockedUntil } from '@/lib/lock-time'

function GiftRoute() {
  const { gift } = Route.useLoaderData()
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const locked = isLockedUntil(gift?.opensAt ?? null)
  useMarkGiftOpened(gift?.token ?? null, { locked, iframeRef })
  const html = useMemo(
    () =>
      gift
        ? renderGiftHtml({
            recipientName: gift.recipientName,
            senderName: gift.senderName,
            body: gift.body,
            design: gift.design,
            createdAt: gift.createdAt,
            opensAt: gift.opensAt ?? undefined,
          })
        : '',
    [gift],
  )
  …
      <iframe ref={iframeRef} …
```

`src/hooks/use-mark-gift-opened.ts` — full new file:

```ts
import { useEffect } from 'react'
import type { RefObject } from 'react'
import { markGiftOpened } from '@/server/functions/messages'

const inFlight = new Set<string>()

/** Marks a gift opened once per browser session. */
function markOnce(token: string): void {
  const storageKey = `thankful:opened:${token}`
  try {
    if (window.sessionStorage.getItem(storageKey)) return
  } catch {
    // Private mode: fall through to the in-memory guard.
  }
  if (inFlight.has(token)) return
  inFlight.add(token)
  void markGiftOpened({
    data: { token, meta: { ua: navigator.userAgent.slice(0, 200) } },
  })
    .then(() => {
      try {
        window.sessionStorage.setItem(storageKey, '1')
      } catch {
        // Ignore storage failures; the server already coalesced the open.
      }
    })
    .catch(() => {
      inFlight.delete(token)
    })
}

/**
 * Records the first open of a gift. A locked gift only counts as opened once
 * its box really opens: the runtime inside the iframe posts
 * `thankful:gift-opened` at that moment.
 */
export function useMarkGiftOpened(
  token: string | null,
  options: { locked?: boolean; iframeRef?: RefObject<HTMLIFrameElement | null> } = {},
): void {
  const { locked = false, iframeRef } = options

  useEffect(() => {
    if (!token || locked) return
    markOnce(token)
  }, [token, locked])

  useEffect(() => {
    if (!token || !locked) return
    const onMessage = (event: MessageEvent<unknown>) => {
      const frameWindow = iframeRef?.current?.contentWindow
      const type = (event.data as { type?: unknown } | null)?.type
      if (frameWindow && event.source === frameWindow && type === 'thankful:gift-opened') {
        markOnce(token)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [token, locked, iframeRef])
}
```

- [ ] **Step 9: Composer control and validation**

`src/components/desk/lock-until-control.tsx`:

```tsx
import { useState } from 'react'
import { Lock } from 'lucide-react'
import { ArcadeButton } from '@/components/studio/arcade-button'
import {
  defaultLockTime,
  formatLockTime,
  lockTimeProblem,
  toDateTimeLocalValue,
} from '@/lib/lock-time'

export type LockUntilControlProps = {
  opensAt?: string
  onChange: (opensAt: string | undefined) => void
  disabled?: boolean
}

const PICKER_CLASS =
  'h-11 rounded-[10px] border-2 border-ink bg-background px-3 font-sans text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2'

/** "Opens right away" chip; opting in opens a small date-time picker. */
export function LockUntilControl({ opensAt, onChange, disabled = false }: LockUntilControlProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(() => toDateTimeLocalValue(defaultLockTime()))
  const [problem, setProblem] = useState<string | null>(null)

  const apply = () => {
    const ms = Date.parse(draft)
    if (!Number.isFinite(ms)) {
      setProblem('Pick a date and time for the box to open.')
      return
    }
    const iso = new Date(ms).toISOString()
    const issue = lockTimeProblem(iso)
    if (issue) {
      setProblem(issue)
      return
    }
    onChange(iso)
    setProblem(null)
    setEditing(false)
  }

  if (editing) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-[12px] border-2 border-ink bg-paper p-2 shadow-hard-xs">
        <label htmlFor="lock-until" className="sr-only">
          Opens on
        </label>
        <input
          id="lock-until"
          type="datetime-local"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className={PICKER_CLASS}
        />
        <ArcadeButton size="sm" variant="secondary" onClick={apply}>
          Set
        </ArcadeButton>
        <ArcadeButton size="sm" variant="outline" onClick={() => setEditing(false)}>
          Cancel
        </ArcadeButton>
        {problem ? (
          <p role="alert" className="w-full font-sans text-sm font-semibold text-ink">
            {problem}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <ArcadeButton
        size="sm"
        variant={opensAt ? 'secondary' : 'outline'}
        disabled={disabled}
        onClick={() => setEditing(true)}
      >
        <Lock aria-hidden="true" />
        {opensAt ? `Opens ${formatLockTime(opensAt)}` : 'Opens right away'}
      </ArcadeButton>
      {opensAt ? (
        <ArcadeButton
          size="sm"
          variant="outline"
          disabled={disabled}
          onClick={() => onChange(undefined)}
        >
          Open right away
        </ArcadeButton>
      ) : null}
    </div>
  )
}
```

`src/components/desk/sheet-options.tsx` gains `opensAt?: string` and `onOpensAtChange: (opensAt: string | undefined) => void`, and renders under the tray:

```tsx
      {occasion ? (
        <LockUntilControl opensAt={opensAt} onChange={onOpensAtChange} disabled={disabled} />
      ) : null}
```

`src/hooks/use-composer.ts`:

```ts
const setOpensAt = useCallback((opensAt: string | undefined) => {
  setDraft((previous) => {
    const next: Draft = { ...previous }
    if (opensAt) next.opensAt = opensAt
    else delete next.opensAt
    return next
  })
}, [])
```

and `setOccasion` clears a lock when the sender goes back to Classic:

```ts
const setOccasion = useCallback((occasion: OccasionId | null) => {
  setDraft((previous) => {
    const design: GiftDesign = { ...previous.design }
    if (occasion) design.occasion = occasion
    else delete design.occasion
    const next: Draft = { ...previous, design }
    if (!occasion) delete next.opensAt
    return next
  })
}, [])
```

`src/hooks/use-desk.ts` exposes `opensAt: composer.draft.opensAt`, `setOpensAt: composer.setOpensAt`, and `handleSend` validates the lock before any money moves:

```ts
    const lockProblem = lockTimeProblem(snapshot.opensAt)
    if (lockProblem) {
      notify(lockProblem)
      return
    }
```

placed after the blank-note check and before the premium branch.

`composer-panel.tsx` forwards `opensAt` / `onOpensAtChange` are not needed: `SheetOptions` is passed in through the `options` slot from `desk-page.tsx`:

```tsx
              <SheetOptions
                occasion={desk.occasion}
                onOccasionChange={desk.setOccasion}
                opensAt={desk.opensAt}
                onOpensAtChange={desk.setOpensAt}
                disabled={desk.isSending}
                notice={desk.notice}
              />
```

- [ ] **Step 10: Shelf status and share copy**

`src/components/studio/status-pill.tsx`: `NoteStatus` gains `'locked'` and `STATUS_STYLES` gains `locked: { label: 'Locked', pill: 'bg-sky text-ink', dot: 'bg-paper' }`.

`shelf-entry-card.tsx` status:

```ts
  const status: NoteStatus = isDraft
    ? 'draft'
    : entry.message.firstOpenedAt
      ? 'opened'
      : isLockedUntil(entry.message.opensAt)
        ? 'locked'
        : 'sealed'
```

`share-dialog-body.tsx`, after the kit sentence:

```tsx
          {note.opensAt && isLockedUntil(note.opensAt)
            ? ` It stays shut until ${formatLockTime(note.opensAt)} — they’ll see a countdown until then.`
            : ''}
```

- [ ] **Step 11: Add the lock e2e test**

Append to `tests/e2e/premium.spec.ts`:

```ts
/** `YYYY-MM-DDTHH:mm` in the browser's local time, for a datetime-local input. */
function toDateTimeLocal(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  )
}

test('a locked occasion box stays shut until its time', async ({ page, browser }) => {
  const errors = trackErrors(page)
  const name = await writeOccasionNote(page, 'Graduation')

  await page.getByRole('button', { name: 'Opens right away' }).click()
  await page.getByLabel('Opens on').fill(toDateTimeLocal(new Date(Date.now() + 26 * 60 * 60 * 1000)))
  await page.getByRole('button', { name: 'Set' }).click()
  await expect(page.getByRole('button', { name: /^Opens .+·/ })).toBeVisible()

  await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Email for your receipt').fill(`graduate-${stamp()}@example.com`)
  await sheet.getByRole('button', { name: 'Continue to payment' }).click()

  const dialog = page.getByRole('dialog', { name: `Sealed for ${name}` })
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await expect(dialog.getByText(/stays shut until/)).toBeVisible()
  const url = await dialog.getByLabel('Gift link').inputValue()
  await dialog.getByRole('button', { name: 'Done' }).click()

  // The recipient sees a countdown, and tapping does nothing yet.
  const recipientContext = await browser.newContext()
  const recipient = await recipientContext.newPage()
  await recipient.goto(url)
  const frame = recipient.frameLocator('iframe')
  await expect(frame.locator('#gift')).toHaveAttribute('data-locked', 'true')
  await expect(frame.locator('#gift-lock-eta')).toHaveText(/^Opens in/)
  await frame.locator('#gift-box').evaluate((element) => (element as HTMLElement).click())
  await page.waitForTimeout(800)
  await expect(frame.locator('#gift-sheet')).toBeHidden()
  await recipientContext.close()

  // A locked note is not "Opened" on the shelf.
  await page.reload()
  const card = page.locator('article', { hasText: `To ${name}` }).first()
  await expect(card.getByText('Locked')).toBeVisible({ timeout: 10_000 })
  await card.getByRole('button', { name: 'Toss' }).click()
  await page.getByRole('button', { name: 'Dismiss and delete now' }).click()
  await page.waitForTimeout(800)
  expect(errors).toEqual([])
})
```

- [ ] **Step 12: Run everything and commit**

Run: `pnpm typecheck && pnpm lint && pnpm test && pnpm test:e2e`
Expected: all exit 0; `premium.spec.ts` shows 6 passing (3 tests × 2 projects).

```bash
git add -A src tests/unit/gift-lock.test.ts tests/e2e/premium.spec.ts
git commit -m "feat: time lock — premium notes can stay shut until a chosen time"
```

---

### Task 9: Ship — evidence, docs and preview

**Files:**
- Create: `scripts/shots-occasion.mjs`
- Modify: `.env.example`, `AGENTS.md`, `DESIGN.md`, `../REBUILD-PLAN.md`

- [ ] **Step 1: Document the new environment variables**

`.env.example`:

```bash
# Neon Postgres connection string (pooled or direct; server-only, never prefix with VITE_)
DATABASE_URL=

# Public origin used for share links and OG metadata (no trailing slash)
APP_URL=http://localhost:4310

# Paystack secret key for the ₦500 occasion boxes (sk_test_… or sk_live_…).
# Leave unset until you have one: starting a payment then shows a clear error.
PAYSTACK_SECRET_KEY=

# "1" replaces Paystack with a simulation for local runs and e2e tests.
# Never set this on a real deployment: every payment would count as paid.
PAYSTACK_MOCK=
```

- [ ] **Step 2: Record the guardrails**

`AGENTS.md` → Non-negotiables:

```markdown
- **Only the sender pays.** Occasion boxes and time locks cost ₦500 per note; the recipient never sees a price. The server refuses a premium note without a verified, unused order for the same device key.
- **`PAYSTACK_MOCK=1` is for local runs and e2e only.** Never set it on a real deployment.
```

`DESIGN.md` → append a section and a decision-log entry:

```markdown
## Occasion boxes (premium, ₦500)

Four kits recolour the gift box through CSS variables on the scene root (`data-occasion`). Ink outlines, hard shadows and the 3D box are unchanged.

| Kit | Box | Ribbon | Badge | Stage |
|---|---|---|---|---|
| Birthday | coral | butter | cake | coral |
| Wedding | cream | cobalt | rings | cobalt (default) |
| Graduation | mint | ink | cap | green |
| New baby | sky | coral | pram | light sky (ink hint text) |

- **Box tray:** five die-cut sticker tiles under the sheet (Classic · free, then the four kits at ₦500). Selected tile is butter. Mono price stamps are the one place mono type is allowed.
- **Sheet preview:** the kit's washi tape colour plus three kit stickers around the sheet while it is picked.
- **Seal button:** `Seal & send` becomes `Seal & send · ₦500`.
- **Payment sheet:** the only place a sender types an email (Paystack requires one). Butter header, one input, `Continue to payment`.
- **Time lock:** an `Opens right away` outline chip; opting in reveals a native date-time picker inside a paper tile.
```

Decision log entry: `**2026-12-17 · Occasion boxes ship at ₦500 per note** — Paid per note, not by subscription. Paystack hosted checkout (redirect + server-side verify). Simulated Paystack (`PAYSTACK_MOCK=1`) stands in until a real key exists. Time lock is a delight feature, not security.`

- [ ] **Step 3: Capture 1440 and 390 screenshots**

`scripts/shots-occasion.mjs` runs against a server that has `PAYSTACK_MOCK=1`:

```js
import { mkdir } from 'node:fs/promises'
import { devices } from '@playwright/test'

const BASE = process.argv[2] || 'http://localhost:4311'
const OUT = process.argv[3] || '../design/shots/batch-4'
const stamp = () => Math.random().toString(36).slice(2, 8)
const KITS = ['Birthday', 'Wedding', 'Graduation', 'New baby']
await mkdir(OUT, { recursive: true })

const { chromium } = await import('@playwright/test')
const browser = await chromium.launch({ channel: 'chromium' })

async function capture(label, options, width) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.getByLabel('Recipient name').fill(`Ada ${stamp()}`)
  await page.getByLabel('Your note').fill('Thank you for the soup on the greyest Tuesday. You made the week lighter.')
  await page.getByRole('button', { name: /^Birthday box/ }).click()
  await page.screenshot({ path: `${OUT}/desk-birthday-${width}.png`, fullPage: true })
  await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
  await page.getByRole('dialog').waitFor()
  await page.screenshot({ path: `${OUT}/checkout-sheet-${width}.png` })
  await page.getByRole('button', { name: 'Not now' }).click()

  for (const kit of KITS) {
    await page.getByRole('button', { name: new RegExp(`^${kit} box`) }).click()
    await page.getByRole('button', { name: 'Seal & send · ₦500' }).click()
    await page.getByLabel('Email for your receipt').fill(`shots-${stamp()}@example.com`)
    await page.getByRole('button', { name: 'Continue to payment' }).click()
    const dialog = page.getByRole('dialog', { name: /^Sealed for/ })
    await dialog.waitFor({ timeout: 20000 })
    const url = await dialog.getByLabel('Gift link').inputValue()
    await dialog.getByRole('button', { name: 'Done' }).click()

    const reader = await context.newPage()
    await reader.setViewportSize(width === 390 ? { width: 390, height: 844 } : { width: 1440, height: 900 })
    await reader.goto(url, { waitUntil: 'networkidle' })
    const frame = reader.frameLocator('iframe')
    await frame.locator('#gift-box').waitFor()
    await reader.screenshot({ path: `${OUT}/gift-${kit.toLowerCase().replace(' ', '-')}-${width}-closed.png` })
    await frame.locator('#gift-box').evaluate((element) => element.click())
    await frame.locator('#gift-sheet').waitFor({ state: 'visible' })
    await page.waitForTimeout(700)
    await reader.screenshot({ path: `${OUT}/gift-${kit.toLowerCase().replace(' ', '-')}-${width}-open.png` })
    await reader.close()
  }
  await context.close()
}

await capture('desktop', { viewport: { width: 1440, height: 900 } }, 1440)
await capture('mobile', { ...devices['Pixel 7'] }, 390)
await browser.close()
console.log(`shots written to ${OUT}`)
```

Run, from the repo root:

```bash
$env:PAYSTACK_MOCK='1'; node scripts/e2e-server.mjs   # in one terminal
node scripts/shots-occasion.mjs http://localhost:4311 ../design/shots/batch-4   # in another
```

Expected: `desk-birthday-{1440,390}.png`, `checkout-sheet-{1440,390}.png` and 16 `gift-*.png` files. The 390 desk shot has no horizontal overflow.

- [ ] **Step 4: Update the batch plan**

In `../REBUILD-PLAN.md`, under "Batches & parallel lanes", add:

```markdown
- [ ] **Batch 4 — Occasion boxes + ₦500 payments:** detailed plan in `thankful/docs/superpowers/plans/2026-12-17-occasion-boxes-and-payments.md`. Slice order: paid Birthday box end to end → three more kits → time lock → preview. Real Paystack test payment waits on a key from the founder.
- [ ] **Checkpoint 4 — Founder review:** send a paid occasion box to yourself on a phone (simulated Paystack), review the four kits and the payment sheet in one batched round.
- [ ] **Batch 5 — Voice notes:** plan in `thankful/docs/superpowers/plans/2026-12-17-voice-notes.md`; starts with a recording-format spike on real phones.
```

Also correct the stale status line above it: the app is deployed at `thankful-pi.vercel.app` (production URL used by `scripts/.verify-prod.mjs`).

- [ ] **Step 5: Deploy a preview and run the real-flow check**

A preview is not a production deploy. Preview deployments do not touch `thankful-pi.vercel.app`.

```bash
vercel deploy
```

Expected: a `*.vercel.app` preview URL. Open it, write a note, pick a kit, confirm the payment sheet appears. Without `PAYSTACK_SECRET_KEY` on the preview, `Continue to payment` shows "Payments are not set up yet. Try again later." — that is the expected state until the founder adds a test key. Record the URL in the evidence table.

- [ ] **Step 6: Commit**

```bash
git add .env.example AGENTS.md DESIGN.md scripts/shots-occasion.mjs
git commit -m "docs: occasion boxes — env, guardrails, design decisions, screenshot script"
```

---

## Evidence checklist (fill in at the end)

| DoD item | Proof | Status |
|---|---|---|
| 1. Paid flow end to end | `premium.spec.ts` passing on desktop + Pixel 7 | |
| 2. Four kits, tray, preview, price label | screenshots in `../design/shots/batch-4/` | |
| 3. Server refuses unpaid premium; payment survives a closed tab | `premium-guard`, `paystack-client` tests; second e2e test | |
| 4. Time lock with countdown | `gift-lock` tests; third e2e test | |
| 5. Gates | typecheck / lint / unit / build exit codes; e2e counts | |
| 6. Real ₦500 test-mode payment on a preview | needs `PAYSTACK_SECRET_KEY` from the founder | Open |
