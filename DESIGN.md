# Thankful — DESIGN.md

Source of truth for visual direction. Locked at **Checkpoint 1** on 2026-12-16.
Reference: `../design/directions.html` (Direction **B · Paper Arcade**), screenshots in `../design/shots/`.

## Contract

```
Product:      A PWA + web app where you write a thank-you note directly on paper and send it as a link or an offline HTML gift box.
Character:    joyful · bold · shareable
World:        A sunlit craft table — cobalt cutting mat, taped sketchbook page, butter-yellow toy mystery box, die-cut stickers.
Lingual:      Playful portfolio / toy-box (chosen direction B "Paper Arcade").
Rich moment:  The gift box + sticker burst on open — the one place colour and motion go loud.
Motion:       Bouncy spring (cubic-bezier(.34,1.56,.64,1)); UI 200–300ms; box hop 620ms; crumple ~700ms with two bounces; one confetti pop on send; reduced-motion = instant/fade.
Avoid:        soft blurry shadows, glassmorphism, muted pastel-only palettes, purple gradients, tiny low-contrast grey text, labelled form fields/wizards, dark-by-default.
```

**0→1 sentence:** Done when a visitor writes a thank-you note directly on the paper, seals & sends it, and the recipient — via share link or offline `.html` file — sees the butter-yellow 3D mystery box with stickers and "To [Name]" behind it, clicks it open and reads the sheet.

## Direction B evidence

- Three directions presented side-by-side at `../design/directions.html` (interactive: tap boxes, type on papers, pick buttons).
- Screenshots: `../design/shots/directions-1440-full.png` (1440), `../design/shots/directions-390-full.png` (390, no horizontal overflow: scrollWidth 390 = innerWidth 390).
- User picked **B · Paper Arcade** on 2026-12-16.

## Palette (tokens in `src/styles.css`)

| Token                                   | Hex       | Use                                            |
| --------------------------------------- | --------- | ---------------------------------------------- |
| `--background`                          | `#FFF7E8` | App canvas (warm paper-white)                  |
| `--card` / `--paper`                    | `#FFFDF6` | Sheets, panels, tape cards                     |
| `--foreground` / `--ink`                | `#17141C` | Text, 2px outlines, hard shadows               |
| `--primary` / `--cobalt`                | `#2F55E8` | Primary actions, desk stage, links, focus ring |
| `--secondary` / `--accent` / `--butter` | `#FFD34E` | Highlight tape, box body, selection            |
| `--destructive` / `--coral`             | `#FF5A4A` | Destructive, ribbon, energy accent             |
| `--success` / `--mint`                  | `#74E0B5` | Success / opened status, sticker fill          |
| `--info` / `--sky`                      | `#62C8FF` | Info, sticker fill                             |
| `--muted`                               | `#F4E9D4` | Recessed cream surfaces                        |
| `--muted-foreground`                    | `#6D6659` | Secondary text (min 4.5:1 on cream)            |
| `--border` / `--input`                  | `#17141C` | 2px ink borders on controls/sheets             |
| `--ring`                                | `#2F55E8` | Focus ring                                     |

Playful exception to "one accent": the palette is a toy-box sticker set. Rules: **cobalt** owns actions/links/focus, **butter** is the stage/sheet highlight, **coral** is for destroy/energy, **mint/sky** are sticker/status colours only. Never colour body text with accents.

## Typography

| Role                       | Family                           | Weight / size                                                     |
| -------------------------- | -------------------------------- | ----------------------------------------------------------------- |
| Display                    | **Bricolage Grotesque Variable** | 800, tight tracking `-0.045em`; hero 40–64px, headings 28–40px    |
| Body / UI                  | **Space Grotesk Variable**       | 400–600; body 16px/1.6, UI 14–15px, meta 12–13px                  |
| Handwritten accents        | **Caveat**                       | 600–700; signatures, "to/from" on paper, small margin notes       |
| Mono (rare, stamps/labels) | system monospace                 | 10–11px, `tracking-[0.14em]`, uppercase for technical stamps only |

Fonts are self-hosted through `@fontsource` (PWA/offline safe) — never a CDN inside the gift runtime. The offline gift `.html` embeds only the subset it needs as base64 or falls back to the serif/sans stacks with `font-family` stack values.

## Surfaces & shape

- **Sheet of paper:** `--paper` bg, `2px solid var(--ink)` border, radius `10px`, hard shadow `7px 7px 0 var(--ink)`, rotated `0.7deg`, ruled lines `repeating-linear-gradient` cobalt 14% alpha, butter washi-tape strip at top centre.
- **Controls:** height 44–48px, radius `12px`, `2px solid var(--ink)`, hard shadow `4px 4px 0 var(--ink)`; press = `translate(2px,2px)` + shadow `2px 2px 0`.
- **Stickers:** die-cut feel — round/shape cutouts with `3px` ink stroke, hard shadow `2.5px 3px 0 var(--ink)`, rotated −18°…+20°.
- **Hard shadows only.** No blurred drop shadows on UI (the only soft light is inside the 3D gift stage).
- **Radius scale:** sm 6px · md 8px · lg 10px · xl 12px · 2xl 16px · pill 999px.
- **Spacing:** 4px base grid; screen gutters 20px mobile / 32px desktop; max content width 1200px.
- **Light only** for Milestone 1 (the world is a sunlit craft table). No dark theme; recorded in decisions.

## Component signatures (shadcn radix-nova base + custom wrappers)

- Buttons: `default` = ink fill, paper text, coral hard shadow; `primary` = cobalt fill, paper text, ink hard shadow; `secondary` = butter fill, ink text, ink hard shadow; `outline` = paper fill, ink border, ink hard shadow; `destructive` = coral fill, paper text, ink shadow. Height 48px, Space Grotesk 600, radius 12px.
- Inputs/textareas (when unavoidable): paper fill, 2px ink border, radius 10px, cobalt focus ring. **The composer uses none of these** — it is a paper sheet.
- Dialogs/sheets: paper surface, 2px ink border, radius 16px, hard shadow `7px 7px 0 ink`, entrance 240ms with bounce ease.
- Toasts: ink card, paper text, coral/butter accent icon, radius 12px, bottom-right, slide with bounce.
- Status pills: one shared component (`Draft`, `Sealed`, `Opened`) — 12px Space Grotesk 600, 2px ink border, mint for opened, butter for sealed, paper for draft.

## The paper editor (no forms)

- One borderless `textarea` overlaid on the sheet; caret cobalt; no visible input box, no label above it, no wizard.
- "To ___," renders as editable inline line at top in Bricolage 800 cobalt; body in Space Grotesk 500 ink; signature line in Caveat coral.
- Type directly into the sheet — tapping anywhere on paper focuses the caret at the end.
- Soft character budget ~2,000; autosaves as draft to IndexedDB.
- **Insert rail:** a sticky paper tag at the top of the sheet (Stamp, Photo) so decor is reachable while writing. Its popovers use the same 2px ink border and hard shadow; ink stamps come first, wax & foil below.

## The gift box (recipient moment)

- Stage: cobalt backdrop with dotted grid; giant `To [Name]` in Bricolage 800 cream at ~28% opacity with 4px hard ink text-shadow behind the box.
- Box: butter-yellow cube (`#FFD34E` front, `#FFE16B` top, `#F0A91F` right, `#C98912` bottom), coral ribbon with ink outline, 2px ink edge on every face, radius 6px.
- Stickers float around: full palette (coral, mint, sky, butter) die-cut SVGs — smiley, bolt, heart, flower, star, leaf; slightly rotated. On open they pop outward with spring.
- Open: box hops (620ms bounce), lid springs off, sheet rises + unfolds (480ms), confetti pop (one burst, no loop). Reduced-motion: crossfade to the open sheet.

## Motion values

| Token       | Value                                       | Use                         |
| ----------- | ------------------------------------------- | --------------------------- |
| micro       | 200ms ease-out                              | hover, focus, press         |
| enter       | 240ms `cubic-bezier(.34,1.56,.64,1)`        | dialogs, toasts, panels     |
| exit        | 160ms ease-in                               | dismissals                  |
| bounce      | `cubic-bezier(.34,1.56,.64,1)`              | box hop, lid, sticker pop   |
| boxHop      | 620ms bounce                                | tapping the gift box        |
| sheetUnfold | 480ms ease-out                              | paper rising out of the box |
| crumple     | 700ms cubic-bezier(.55,0,.35,1) + 2 bounces | delete sheet → bin          |
| undoWindow  | 8000ms                                      | undo toast after crumple    |

## Copy

Plain, warm, specific. Sentence case for UI. Allowed exclamations only on celebration moments ("Sealed!"). No emoji labels in chrome (stickers are SVG art, not emoji). Error copy names the next action ("Couldn't seal that — check your connection and try again.").

## Occasion boxes (free)

Four kits recolour the gift box through CSS variables on the scene root (`data-occasion`). Ink outlines, hard shadows and the 3D box are unchanged.

| Kit        | Box   | Ribbon | Badge | Stage                     |
| ---------- | ----- | ------ | ----- | ------------------------- |
| Birthday   | coral | butter | cake  | coral                     |
| Wedding    | cream | cobalt | rings | cobalt (default)          |
| Graduation | mint  | ink    | cap   | green                     |
| New baby   | sky   | coral  | pram  | light sky (ink hint text) |

- **Box tray:** five die-cut sticker tiles under the sheet (Classic, then the four kits). Selected tile is butter. Every box is free.
- **Sheet preview:** the kit's washi tape colour plus three kit stickers around the sheet while it is picked.
- **Seal button:** always `Seal & send` — no price, no checkout step.
- **Time lock:** an `Opens right away` outline chip; opting in reveals a native date-time picker inside a paper tile. Shelf pill `Locked` (sky) until the box opens.

## Stamps & pictures (insert rail, free)

- **Stamps are not stickers.** Ink marks (smiley, heart, star, flower, scrawled "thank you", lightning bolt) look pressed into the paper in cobalt or coral ink — no backing disc, `mix-blend-multiply`, slight tilt. Keepsake stamps are coral heart wax seal, cobalt star wax seal, gold-foil "with love", a ring postmark dated with the send day, and an illustrated critter postage stamp (perforated cream edge, coral field, houndstooth base, cream-antlered moose with a sleeping cat). Any stamp may be placed, up to **24 stamps** per sheet.
- **Placing:** open the sticky insert rail above the sheet, pick a stamp, and it lands on the next default spot (normalised `x`/`y` 0–1 of the sheet, stored in `design.stamps[]`). Drag a placed stamp to nudge it; tap it to remove it. The paper is never "armed" for placement, so tapping it always means typing. Composer and runtime draw the same inline SVG (`src/gift-runtime/stamps.ts`).
- **Pictures:** up to **3 photos per note**, free. Taped snapshot print — cream border, butter washi tape on one corner, 2px ink outline, hard shadow, tilted. Drag to move, two-finger pinch or corner handle resizes (proportions locked, 12–85% of paper width), top handle tilts; the controls under the sheet bring forward / send back (array order = layer order) and remove. Photos may sit anywhere, even over the writing.
- **Reader's tap-to-lift:** in the gift runtime a photo is a button; tapping fades/shrinks it to a ghost (opacity .12) so the words underneath can be read, tapping again puts it back. Reduced motion switches instantly.
- **Photo bytes:** shrunk on the device to a 1200px JPEG (quality stepped to fit ≤ 600k chars), stored in `messages.photos` (jsonb; excluded from shelf list queries). Both `/g/$token` and the downloaded `.html` embed them as `data:image/jpeg;base64,…` (CSP `img-src data:` already permits it) — an offline file with three photos grows to a couple of MB. Drafts keep photo bytes locally (`photoData` in IndexedDB).

## Decision log (append-only)

- **2027-01-01 · 3D gift box framing** — The Three.js mount now extends 3.4× wide by 3.7× tall, with camera zoom compensating for the larger mount and a viewport-fit zoom that keeps the hop and flying lid inside both the canvas and the viewport. Regular viewports keep the same box size; the launch-film gift clip, final film and review stills were recaptured so the lid never clips.

- **2026-12-29 · Payments removed — everything free** — No checkout, no prices, no Bachs/Paystack, no orders: occasion boxes, time locks, wax & foil stamps and photos all seal for free in one step. Stamps share a single cap of 24 per sheet (the 3-ink-stamp cap is gone). `orders` is dropped in migration `0005`; the dormant `payment_events` table from the unfinished Bachs migration was removed before it ever shipped.

- **2026-12-20 · Magic link sign-in** — Optional shelf upgrade, never a gate: writing, sealing and reading still need no account. An account owns a set of device keys (`account_devices`) instead of notes being rewritten, so signing in is a union merge and signing out keeps the notes this device made. The emailed link can be opened anywhere (Gmail's in-app browser signs in there); the tab that asked holds a pending secret and polls to finish too. Sessions are 30-day sliding httpOnly cookies, links are single-use and hashed with a 15-minute life, and paid notes attach by verified email. Mail is Resend from `notes@smartlify.xyz`; dev and e2e use a file outbox (`MAIL_MOCK=1`). Deleting the account removes the email and sessions but leaves notes on their devices.

- **2026-12-20 · Online gift postscript** — The opened gift on `/g/$token` shows a permanent butter postage-style chip under the Close button: "P.S. Send your own thank-you →". It stays outside the paper so the sheet's proportions (and every stamp/photo fraction) are identical to the composer. The sandboxed iframe cannot navigate the app, so the runtime posts `thankful:make-your-own` and the gift page routes to the desk. The downloaded offline `.html` renders no chip (no dead link); `renderGiftHtml` takes a `makeYourOwn` option for that split.

- **2026-12-20 · Insert rail replaces the craft tray** — Stamps and photos are picked from a sticky paper tag at the top of the sheet instead of a tray below it, and land on the sheet immediately at a cascading default spot (`defaultStampPoint`) rather than arm-then-tap. The wax & foil group keeps its single ₦200-at-seal label, the photo popover closes once the file is read, and the front/back/remove controls sit under the sheet only while a photo is selected. `/p`-style shortcuts are deferred to a later slice. Popover primitive added from the shadcn registry.

- **2026-12-20 · Bachs replaces Paystack** — Payments move to Bachs hosted checkout (`pricing` with a decimal NGN amount, so no product catalog is needed) plus a signed webhook at `/api/webhook/bachs`. The webhook is the only thing that marks an order paid: it stores the event id first, retrieves the checkout, matches amount and currency to the order, then marks the order paid and the event finished in one statement. The return page only reads stored order state, so opening a success URL can never seal a note. `BACHS_MOCK=1` (local/e2e only) stands in until sandbox keys exist; the Paystack client, its mock and its go-live runbook are removed.

- **2026-12-20 · Three.js gift box** — The recipient box is now a real WebGL scene (`src/gift-runtime/box3d.ts` + `box3d-build.ts`, three.js bundled inline) instead of CSS faces: a toon-shaded butter cube with an ink silhouette, ribbon cross, a separate lid with a bow that springs off during the 620ms hop, pointer tilt, and a soft contact shadow that pulls in as the box rises. Colours still come from the existing CSS variables, so all four occasion kits recolour the 3D box unchanged. The DOM cube remains the no-WebGL fallback, the `#gift-box` button keeps its accessible label, and reduced motion renders a static box. The offline file stays fully self-contained (no network); the document budget rises from 250 KB to 900 KB (`GIFT_MAX_BYTES`, measured ~720 KB with fonts).

- **2026-12-18 · Shared paper, pinch resizing and no payment flash** — The gift runtime sheet now uses the composer's own paper styles (`src/gift-runtime/paper.css`: ruled cream sheet, butter/kit washi tape, 17px/32px body with a 224px minimum, signature row, 48px stamps, shared photo print), so stamps and photos stored as paper fractions land in the same place in the box scene. Placed photos also resize with a two-finger pinch (same 12-85% width limits as the corner handle). The active draft is snapshotted synchronously in `localStorage` (`thankful:active-draft:v1`) and restored before first paint, so returning from Paystack or reloading never flashes an empty sheet while IndexedDB opens; IndexedDB stays the source of truth.

- **2026-12-18 · Critter postage joins the paid keepsake stamps** — Fifth wax & foil stamp, drawn as a self-contained inline SVG in `src/gift-runtime/stamps.ts` (no raster bytes or network requests). The perforated cream postage stamp, coral field, houndstooth lower band, cream-antlered moose, sleeping cat, `5¢`, and `zZ` stay legible from the 36px tray tile to the runtime sheet.

- **2026-12-18 · Stamps & pictures ship as paid extras** — Free ink stamps are capped at 3 per note; wax/foil stamps are ₦200 per note; up to 3 taped photos are ₦500 per note. Extras add up to one total paid in one Paystack order that is consumed atomically on seal (replaces flat ₦500 orders). Stamps are deliberately ink/wax/foil rather than more die-cut stickers so they stay distinct from box stickers. Photos may cover text; the recipient taps a photo to lift it aside. Photo bytes live in `messages.photos` jsonb and are embedded in both the share link and the offline `.html`; `messages` gains a `photos` column (migration `0003`).

- **2026-12-17 · Occasion boxes ship at ₦500 per note** — Paid per note, not by subscription. Paystack hosted checkout (redirect + server-side verify); an order is consumed atomically when the premium note is inserted. A simulated Paystack (`PAYSTACK_MOCK=1`, local/e2e only) stands in until a real key exists. Time lock is a delight feature, not security (the offline `.html` uses the reader's clock and carries the note).

- **2026-12-16 · Checkpoint 1** — User chose Direction B · Paper Arcade from three presented directions. Locked palette, type (Bricolage Grotesque / Space Grotesk / Caveat), hard-shadow surface language, box/sticker style, motion values.
- **2026-12-16 · shadcn base** — components.json stays `radix-nova` (scaffold default) with Paper Arcade tokens overriding the neutral theme; direction reference page used Maia/Lyra-style playfulness. Deviation recorded: base style ≠ Maia because the CLI preset was `nova`; tokens make it Paper Arcade.
- **2026-12-16 · Light only** — M1 ships light theme only (sunlit craft table). Revisit dark ("night desk") after launch.
- **2026-12-16 · Playful multi-colour accents** — sticker palette (butter/coral/mint/sky) is allowed as decoration; cobalt remains the single action/focus accent.
