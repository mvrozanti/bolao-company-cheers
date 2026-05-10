# AGENTS.md — Context for AI Agents

Read this first before making changes. This file is the single source of truth for agents (Claude, Gemini, Cursor, etc.) working in this repo.

---

## What this product is

**Bolão Company Cheers** is a multi-tenant SaaS for Brazilian companies to run internal football (soccer) prediction pools — primarily themed around **FIFA World Cup 2026**. Employees predict match scores, earn points via configurable scoring rules, and compete on a per-company leaderboard. It's a corporate engagement / team-bonding product.

**Status:** Functional PoC with strong multi-tenant architecture. **Not yet sellable** — see [`TASKS.md`](./TASKS.md) for the gap list to commercial launch.

**Target customers:** Brazilian companies (PT-BR only, no i18n yet).

---

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | React 18 + TypeScript + Vite |
| Styling | Tailwind CSS + shadcn/ui (Radix primitives) |
| Animation | Framer Motion |
| Backend | Supabase (PostgreSQL + Auth + Edge Functions in Deno) |
| State | TanStack Query |
| Forms | React Hook Form + Zod |
| Tests | Vitest (very minimal coverage today) |
| Package mgr | Bun (lockfile is `bun.lock`/`bun.lockb`; npm lockfile also present — prefer Bun) |

---

## Repository layout

```
src/
  pages/              # Route components — one file per route
    Admin.tsx           # Global super-admin (cross-company)
    CompanySettings.tsx # Per-company admin
    Dashboard.tsx, Predictions.tsx, Ranking.tsx, Feed.tsx, ...
  components/         # Reusable UI (shadcn/ui lives under components/ui)
  integrations/       # Supabase client, third-party SDKs
  hooks/              # Custom React hooks
  lib/                # Utilities

supabase/
  migrations/         # SQL migrations — chronological, never edit historical files
  functions/          # Deno edge functions
    create-company-with-admin/
    delete-company-cascade/
    manage-participants/
    reset-company-admin-password/
  config.toml

public/               # Static assets, favicons
```

---

## Multi-tenancy model (critical — read before touching DB)

This is a **shared-database, shared-schema multi-tenant** app. Isolation is enforced at the DB layer via Postgres RLS.

- `companies` — one row per customer company.
- `company_users` — join table linking `auth.users` ↔ `companies`. `UNIQUE(user_id, company_id)`. Carries the user's role within that company.
- `get_user_company_id()` — Postgres helper used in RLS policies to scope reads/writes to the caller's company.
- Roles: **`admin_global`** (super-admin / vendor staff), **company admin**, **participant**.
- `/admin` route is gated to `admin_global` only.

**Rules for agents:**
1. **Every new table that holds tenant data MUST have a `company_id` column and an RLS policy** using `get_user_company_id()`. No exceptions.
2. **Every new edge function MUST verify the caller's `company_id`** before mutating data. Don't trust client-supplied IDs.
3. When adding RLS policies, write a migration test that proves cross-company reads/writes are denied. The recent `Corrigiu RLS feed_reactions` commit (`9fde0e3`) was a leak that tests would have caught.

---

## Hard rules (do not violate)

1. **Never commit secrets.** `.env` was historically committed (commits `740bbb9`, `c8f87eb`) and keys must be rotated. Use the deployment platform's env var system. `.env` is in `.gitignore` but verify with `git ls-files | grep env` before any commit.
2. **Never bypass RLS.** Don't use the service-role key from the frontend, ever. Only edge functions may use it, and only with explicit `company_id` checks.
3. **Migrations are append-only.** Never edit a file under `supabase/migrations/` after it's been applied to staging or prod. Add a new migration that ALTERs.
4. **No new dependencies without justification.** Bundle size matters; check if shadcn/ui or an existing dep covers the need first.
5. **PT-BR only for user-facing copy** until i18n lands. Don't sprinkle English strings into the UI.
6. **Don't add comments to code** unless the *why* is non-obvious (a workaround, a hidden constraint). Naming should carry the *what*.
7. **Currency is BRL.** Dates in `pt-BR` locale. Time zone `America/Sao_Paulo` for display.
8. **LGPD-aware.** Don't add tracking, analytics, or third-party scripts that exfiltrate user data without explicit user/owner approval — Brazilian companies will reject the product.

---

## Workflows

### Local dev
```bash
bun install
bun run dev          # Vite dev server
bun run test         # Vitest
bun run lint         # ESLint
bun run build        # Production build
```

### Database changes
1. Create a new migration: `supabase migration new <name>`
2. Write SQL — include RLS policies for any new tenant table.
3. Apply locally: `supabase db reset` (dev) or `supabase db push` (linked project).
4. Regenerate types if you use `supabase gen types`.
5. **Never edit historical migration files.**

### Edge functions
- Live in `supabase/functions/<name>/index.ts` (Deno runtime).
- Deploy: `supabase functions deploy <name>`.
- Always verify `auth.uid()` and the caller's `company_id` before mutating.

---

## What's missing (high-level)

This is a PoC. The product code is in good shape; the **operational/commercial layer is largely absent**. The full punch list is in [`TASKS.md`](./TASKS.md). Highlights:

- **No billing** (no Stripe, no plans, no trial).
- **No legal pages** (ToS, Privacy, LGPD compliance).
- **No self-serve onboarding** (admin-provisioned only).
- **No observability** (no Sentry, no structured logs).
- **No CI/CD pipeline.**
- **Near-zero test coverage** (one placeholder test).
- **Email templates unbranded** (Supabase defaults).

If you're picking a task, start from `TASKS.md` P0 section.

---

## Communication style for agents

The owner is technical. Be terse. Don't pad answers with "great question!" or restate the prompt. Show diffs and results, not narration. When in doubt about a low-risk in-scope decision, make the call and report what you did rather than asking. Anything destructive (data deletion, force-push, migration rollback) requires explicit confirmation.

---

## Pointers

- Recent RLS incident reference: commit `9fde0e3` (`Corrigiu RLS feed_reactions`) — example of the kind of leak this codebase is vulnerable to without proper test coverage.
- Most-used edge function pattern: see `supabase/functions/create-company-with-admin/` for the template (auth check → company scope check → service-role mutation).
- shadcn component additions: use the shadcn CLI rather than hand-writing — `bunx shadcn@latest add <component>`.
