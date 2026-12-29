# Thankful — working rules for agents

Thankful is a PWA + web app for sending thank-you notes. You write directly on a paper sheet in the browser, seal it, and send it as a share link or a self-contained `.html` gift file. The recipient opens a 3D box covered in stickers with "To [Name]" behind it, clicks it open, and reads the sheet.

## Definition of done (Milestone 1)

Done when a visitor with no account can write a note on paper, seal and send it, and the recipient — via share link or downloaded `.html` file offline — sees the 3D box with stickers and "To [Name]" behind it, clicks it open and reads the sheet; deleting a sheet crumples it into the bin (undo works); the sender's shelf shows the note as opened; the app installs as a PWA; deployed on Vercel with typecheck, lint, unit and e2e passing.

## Non-negotiables

- **No forms.** Writing happens directly on the paper sheet. No labelled input boxes, no multi-step wizards.
- **Two delivery formats, one gift runtime.** `/g/$token` and the downloaded `.html` render the identical scene from `src/gift-runtime/`.
- **No account to send.** The shelf is owned by a device secret (32 random bytes in `localStorage`); the server stores only its hash.
- **Everything is free.** Occasion boxes, time locks, wax & foil stamps and up to 3 pictures cost nothing, need no checkout and no email. There is no payment provider in the app.
- **Landing page is out of scope** until the app and gift experience are finished.
- **Never push** to GitHub or deploy to production without explicit founder approval.

## Stack

- TanStack Start (React 19, Vite 8, file-based routes, `createServerFn`, Nitro → Vercel)
- TanStack Query v5 + `@tanstack/react-router-ssr-query`
- Neon Postgres via `@neondatabase/serverless` HTTP driver + Drizzle ORM
- Tailwind CSS v4 + shadcn/ui (radix, `radix-nova`) + Motion
- `vite-plugin-pwa` (Workbox), IndexedDB (`idb`) for drafts
- Vitest (unit) + Playwright (e2e, Chromium desktop 1440 + Pixel 7)

## Commands

| Task                               | Command                                                                                                                              |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Dev server (port **4310**, strict) | `doppler run -- pnpm dev`                                                                                                            |
| Build                              | `pnpm build`                                                                                                                         |
| Typecheck                          | `pnpm typecheck`                                                                                                                     |
| Lint                               | `pnpm lint`                                                                                                                          |
| Format                             | `pnpm format`                                                                                                                        |
| Unit tests                         | `pnpm test`                                                                                                                          |
| E2E tests                          | `pnpm test:e2e` — builds, serves the production output on :4311 via `scripts/e2e-server.mjs`, runs Chromium (desktop 1440 + Pixel 7) |
| Generate migration                 | `pnpm db:generate`                                                                                                                   |
| Apply migration                    | `pnpm db:migrate`                                                                                                                    |

Port 3000/3001 are used by other local apps — always use 4310 for Thankful.

## Conventions

- Component files stay **under 100 lines**, one responsibility per file. Extract logic to hooks/lib/server modules.
- No business logic in JSX; event handlers assemble and delegate.
- Use semantic tokens (`bg-background`, `text-foreground`, `border-border`, …) — no raw color literals in TSX once `DESIGN.md` tokens exist.
- shadcn primitives live in `src/components/ui/` (added via `pnpm dlx shadcn@latest add <name>`, not hand-edited). After adding, verify imports use `@/lib/utils` (the CLI has written `from "cn"` before — fix it if so).
- Secrets live in `.env` (gitignored) and Vercel env vars. Only `VITE_`-prefixed values reach the browser; never prefix `DATABASE_URL`.
- **Env comes from Doppler for local runs.** Run commands as `doppler run -- <command>` (project `thankful`, config `dev`, linked in `.doppler.yaml`). Never print secret values. Vercel holds the deployed env; sync it from Doppler's `prd` config, e.g. `doppler secrets get <NAME> --plain --project thankful --config prd | vercel env add <NAME> production`.
- Server-only code lives under `src/server/`; schema in `src/db/schema.ts`; migrations in `drizzle/` (commit them).
- Gift runtime (`src/gift-runtime/`) is bundled into one self-contained document (vanilla TS/CSS/SVG plus three.js for the 3D gift box): no external URLs, no network requests, all user text escaped, strict CSP in exported files. The offline HTML budget is **900 KB** (`GIFT_MAX_BYTES`, measured ~720 KB with fonts) because the 3D renderer ships inline.
- Respect `prefers-reduced-motion` on every animation (box, crumple, reveals).
- `DESIGN.md` is the source of truth for visual direction; it is written at Checkpoint 1 before any UI code.

## Plan

`../REBUILD-PLAN.md` holds the full batch plan, lanes and checkpoints.
