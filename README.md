# Thankful

Write a thank-you note on a sheet of paper, seal it, and send it to someone you cherish. They get a 3D mystery box covered in stickers with **"To [Name]"** behind it — click it open and the sheet rises out.

Thankful is a PWA + web app. A note can be shared as a link or downloaded as a single offline `.html` gift file.

## Stack

- [TanStack Start](https://tanstack.com/start) (React 19, Vite, file routes, server functions) with Nitro → Vercel
- [TanStack Query](https://tanstack.com/query) + TanStack Router SSR Query integration
- [Neon](https://neon.tech) Postgres (`@neondatabase/serverless`) + [Drizzle ORM](https://orm.drizzle.team)
- Tailwind CSS v4 + shadcn/ui + Motion
- `vite-plugin-pwa` + Workbox, IndexedDB drafts
- Vitest + Playwright

## Setup

```bash
pnpm install
cp .env.example .env      # fill DATABASE_URL and APP_URL
pnpm db:migrate
pnpm dev                  # http://localhost:4310
```

`DATABASE_URL` is the Neon connection string; `APP_URL` is the public origin used for share links (no `VITE_` prefix — server-only).

## Scripts

| Command | What it does |
|---|---|
| `pnpm dev` | Dev server on port 4310 (strict) |
| `pnpm build` | Production build (`.output/`) |
| `pnpm preview` | Preview the production build |
| `pnpm typecheck` | `tsc --noEmit` |
| `pnpm lint` / `pnpm format` / `pnpm check` | ESLint / Prettier |
| `pnpm test` | Vitest unit tests |
| `pnpm test:e2e` | Playwright e2e (desktop 1440 + Pixel 7) |
| `pnpm db:generate` / `pnpm db:migrate` | Drizzle migration generate / apply |

## Layout

```
src/
  routes/         file-based routes (__root.tsx, index.tsx, …)
  components/     ui (shadcn, generated) + common + feature folders
  db/             Drizzle schema
  server/         server-only db client + server functions
  lib/            pure helpers (utils.ts → cn)
  styles.css      Tailwind v4 + design tokens
drizzle/          SQL migrations + meta journal
tests/
  unit/           Vitest
  e2e/            Playwright
```

See `AGENTS.md` for working rules and `../REBUILD-PLAN.md` for the batch plan.

## Deploy

Vercel (framework `tanstack-start`, Nitro output). Set `DATABASE_URL` and `APP_URL` in the Vercel project environment variables before deploying.
