# TASKS — Path to Commercial Sale

Living punch list of operational gaps between the current PoC and a sellable product. Grouped by priority. Check items off as they ship.

Tags: `[P0]` blocker for first paying customer · `[P1]` blocker before 5+ customers · `[P2]` nice-to-have · `~Xd/w` rough effort.

---

## P0 — Hard blockers (cannot sell without these)

### Security
- [ ] **Rotate Supabase keys** that were committed in `.env` (commits `740bbb9`, `c8f87eb`). ~1h
- [ ] **Purge `.env` from git history** with `git filter-repo` (or BFG). Force-push after coordinating. ~2h
- [ ] **Move all secrets to env vars** in deployment platform; document required vars in `README`. ~2h

### Billing
- [ ] **Pick a payment processor** (Stripe vs Pagar.me — Pagar.me supports Pix/boleto, often preferred BR). Decision doc.
- [ ] **Design plan tiers** (Free trial / Pro / Enterprise) — limits on participants, companies, features. ~1d
- [ ] **`subscriptions` table + RLS** in supabase/migrations. ~1d
- [ ] **Stripe (or Pagar.me) checkout integration** — edge function for session creation. ~3d
- [ ] **Webhook handler edge function** — sync subscription state, handle failed payments. ~2d
- [ ] **Billing page** (`src/pages/Billing.tsx`) — current plan, upgrade, invoices, payment method. ~3d
- [ ] **Trial-expired / payment-failed gating** — block app access with friendly upsell. ~1d
- [ ] **Invoice email/PDF** generation (Stripe handles, but verify branding). ~0.5d

### Legal / Compliance (LGPD)
- [ ] **Terms of Service page** (`/terms`) — get reviewed by a Brazilian lawyer; do not ship a template blindly. ~1w including review
- [ ] **Privacy Policy page** (`/privacy`) — same. List sub-processors (Supabase, Stripe, Sentry, etc.).
- [ ] **DPA template** (Data Processing Agreement) for B2B procurement asks. ~1d
- [ ] **Account deletion endpoint** — cascading delete via `delete-company-cascade` function (already exists; expose to user). ~1d
- [ ] **Data export endpoint** — JSON/CSV dump of user's data on request. ~2d
- [ ] **Cookie consent banner** (if using analytics that drop cookies). ~0.5d
- [ ] **Sign-up consent checkbox** — explicit accept of ToS + Privacy. ~0.5h

### Onboarding & Auth
- [ ] **Email verification on signup** — enable in Supabase + verification UI. ~0.5d
- [ ] **Self-serve company signup flow** — currently admin-provisioned only. Wire `CriarLiga` end-to-end. ~3d
- [ ] **Invite-by-email flow** for company admins to add participants — replaces admin-set passwords. New edge function + invite email + accept page. ~3d
- [ ] **Branded email templates** in Supabase (welcome, verify, reset, invite) — currently default unbranded. ~1d
- [ ] **First-run wizard** for new company admin — match selection, scoring rules, branding upload, invite first batch. ~4d
- [ ] **Empty-state UI** on Dashboard / Predictions / Ranking when no data yet. ~1d

### Observability
- [ ] **Add Sentry** (frontend + edge functions). ~0.5d
- [ ] **Replace `console.error` with structured logger** that ships to Sentry/Logtail. ~1d
- [ ] **Uptime monitor** (UptimeRobot / Better Stack) on landing + a health-check edge function. ~2h
- [ ] **Health-check edge function** (`/functions/v1/health` returning DB ping + version). ~2h
- [ ] **Error alerts to Slack/email** for P0 errors. ~1h

---

## P1 — Operational blockers (before scaling beyond ~5 customers)

### CI/CD & Quality
- [ ] **GitHub Actions: lint + typecheck + test on PR**. ~0.5d
- [ ] **Staging environment** (separate Supabase project + preview deploy). ~1d
- [ ] **Production deploy workflow** (Vercel/Netlify/Cloudflare Pages — pick one). ~0.5d
- [ ] **Smoke test suite** covering critical paths: signup → predict → leaderboard. Playwright. ~3d
- [ ] **RLS policy tests** — verify each table denies cross-company reads/writes. ~2d
- [ ] **Unit tests for scoring logic** — math bugs here cause customer disputes. ~1d
- [ ] **Database migration rollback strategy** — document or automate. ~0.5d

### Admin / Support
- [ ] **Surface `audit_logs` in admin UI** — table exists, no view. ~1d
- [ ] **Customer impersonation tool** (super-admin only) for support debugging. ~2d
- [ ] **Per-company usage dashboard** (active users, predictions made, last login). ~2d
- [ ] **Ability to suspend a company** without deleting (e.g., non-payment). ~1d

### Email & Notifications
- [ ] **Custom email domain** (`noreply@yourdomain.com`) instead of Supabase default. SPF/DKIM/DMARC. ~0.5d
- [ ] **Match-day reminder emails** (drives engagement → retention). ~2d
- [ ] **Weekly leaderboard digest email**. ~1d

### Security hardening
- [ ] **Rate limiting** on edge functions (especially auth-adjacent). ~1d
- [ ] **Input validation** on all edge functions (Zod schemas). ~2d
- [ ] **CSP headers** + security headers via hosting platform. ~0.5d
- [ ] **Secrets rotation playbook** documented. ~0.5d
- [ ] **Backup verification** — restore from Supabase backup to staging quarterly. Document procedure. ~1d

### Documentation
- [ ] **Real README** — what the product is, how to run locally, deploy, contribute. ~0.5d
- [ ] **End-user help center** (Notion/GitBook) — at minimum: getting started, scoring rules, FAQ. ~3d
- [ ] **Public changelog page** (`/changelog`). ~0.5d
- [ ] **Status page** (status.yourdomain.com — Better Stack free tier). ~2h

---

## P2 — Nice-to-haves (post-MVP / growth phase)

- [ ] **i18n framework** (react-i18next) — currently 100% PT-BR hardcoded. Required for non-BR markets. ~1w refactor
- [ ] **SSO/SAML** (Google Workspace, Azure AD) — enterprise procurement requirement. ~2w
- [ ] **PWA / offline mode** for predictions — engagement booster. ~1w
- [ ] **Product analytics** (PostHog) — feature adoption, funnel, churn signals. ~2d
- [ ] **In-app onboarding tour** (Intro.js / custom). ~3d
- [ ] **Referral / affiliate program**. ~1w
- [ ] **Public API + API keys** — for customer integrations. ~2w
- [ ] **Webhooks for customers** (e.g., notify their Slack on round close). ~1w
- [ ] **White-label / custom domain per company**. ~2w
- [ ] **Multi-tournament support** (currently Copa 2026 only — Brasileirão, Champions, etc.). ~2w
- [ ] **Mobile apps** (React Native / Capacitor wrap). ~1mo

---

## Quick wins (do this week)

- [ ] Rotate Supabase keys (1h)
- [ ] Purge `.env` from history (2h)
- [ ] Add Sentry (4h)
- [ ] Stub legal pages with "Draft — pending legal review" banner (2h)
- [ ] Write real README (2h)
- [ ] Set up UptimeRobot (30 min)
