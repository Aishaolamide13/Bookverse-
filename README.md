# BookVerse

A warm, cinematic home for Nigerian authors and readers, built for **AAO Techsol**.
Books, reading, clubs, a services marketplace, a wallet, a design Studio, a marketing
planner and an AI writing assistant — in one calm workspace.

> **Public beta · open to Nigerian authors.** Not a mockup: accounts, listings, orders,
> messages, reading progress, designs, campaigns, ledgers and uploads persist in the database.

---

## Current status

| Item | Status |
|---|---|
| Local production build | Passes (`npm run build`) |
| Typecheck | Passes (`npm run typecheck`) |
| Unit + database tests | 16/16 pass (`npm test`) |
| End-to-end API suite | 45/45 pass (`scripts/e2e.mjs`) |
| Owner preview (this VM) | Running on port 3000, shown in the Browser panel |
| Permanent public deploy | **Blocked** — needs the owner's hosting + database accounts |
| Paystack live payments | **Not configured** — needs owner test keys |
| Gemini replies | **Not configured** — needs owner API key |

The preview URL is the Freebuff tunnel for this chat. It opens only for the project owner,
so it is a private review link, not a permanent public deployment. See
[Deployment](#deployment) for the steps to put BookVerse on a free public URL.

---

## What is inside

- **Landing page** — editorial hero, reading-nook photography, live catalogue search,
  featured books, clubs and services, mascot tips, honest beta note.
- **Accounts and roles** — reader, author, editor, designer, promoter, publisher; one
  account can hold several roles. Scrypt password hashing, opaque session cookies,
  database-backed rate limits, same-origin checks on every write.
- **Books** — create/edit books, draft/publish, cover and sample uploads, procedural warm
  covers when no image is uploaded, catalogue with genre filters, free samples, paid
  access only after a verified payment.
- **Reader** — sample reader, reading list, saved progress, reviews.
- **Clubs and events** — join/leave, posts, RSVPs, event details.
- **Marketplace** — service listings (editing, design, marketing), proposals, order
  threads, messages, delivery and completion states.
- **Wallet** — double-entry ledger in kobo, platform/author split (15% / 85%), test funds
  clearly labelled, simulated top-ups, no withdrawals until a payout provider exists.
- **Payments (Paystack)** — server-initiated checkout, hosted payment page, server-side
  verification, signed webhook (`x-paystack-signature`, HMAC-SHA512), idempotent
  `markOrderPaid`, amount/currency checks. Test and live payments are distinguished in
  the UI.
- **Creative Studio** — 15 art-directed templates, uploads, headings/text/shapes/frames/
  lines, fonts, colours, gradients, photos, stickers, drag, resize, align, nudge,
  undo/redo, save/reopen/duplicate, PNG/JPG/PDF export. No Canva integration is claimed;
  the export menu can open Canva in a new tab for manual finishing.
- **Marketing planner** — editable campaign objectives, reader profiles, angles,
  calendar, hooks, captions, hashtags, CTAs, visual briefs, emails, countdown and
  engagement notes; regenerate, copy, save and text export.
- **Momo assistant** — Gemini via the REST API, server-only key, model fallback,
  timeouts and friendly quota errors; conversations saved per user, rename, delete,
  history, copy, retry, regenerate, edit and resend. Without a key the app says so and
  explains the fix, never an invented reply.
- **Notifications, discovery, profiles** — real activity only.

---

## Stack

- **Next.js 15.5.7** (App Router, React 19, TypeScript)
- **Tailwind CSS v4** plus a small custom design system (`src/app/globals.css`)
- **Postgres** in production via the `postgres` driver; **PGlite** (embedded Postgres)
  for local development when `DATABASE_URL` is empty
- Uploaded files are stored as `bytea` in Postgres, so no extra object-storage service is
  required for a first deployment
- No paid service is required to run or inspect the app

Fonts are self-hosted through `next/font` (Fraunces + Inter style pairing). Images are
local in `public/img`; there are no third-party hotlinks at runtime.

---

## Quick start

```bash
npm install
cp .env.example .env.local     # optional for local: PGlite needs no database
npm run seed                   # demo users, books, clubs, services, a design, a campaign
npm run dev                    # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

`npm run seed` is idempotent: if the database already has users it exits without changes.

### Demo accounts

Password for all demo accounts: **`BookVerse2026!`**

| Role | Email |
|---|---|
| Author + publisher | `author@bookverse.ng` |
| Reader / club host | `reader@bookverse.ng` |
| Author | `tunde@bookverse.ng`, `ifeoma@bookverse.ng` |
| Editor | `editor@bookverse.ng` |
| Designer | `designer@bookverse.ng` |
| Promoter | `promoter@bookverse.ng` |
| Publisher | `publisher@bookverse.ng` |

Demo wallet funds and the seeded paid order are **test data**, not withdrawable money.

---

## Environment variables

Copy `.env.example` to `.env.local`. Only `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` and the
provider keys matter in production.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Production | Public origin used in Paystack callbacks and links, e.g. `https://bookverse.ng` (no trailing slash) |
| `DATABASE_URL` | Production | Managed Postgres connection string. Empty ⇒ local PGlite under `data/pglite` |
| `PAYSTACK_SECRET_KEY` | For payments | `sk_test_…` or `sk_live_…`; server only |
| `PAYSTACK_PUBLIC_KEY` | For payments | `pk_test_…` or `pk_live_…`; shown only to indicate configured state |
| `PAYSTACK_WEBHOOK_SECRET` | Optional | Only if a separate webhook secret is configured in Paystack |
| `GEMINI_API_KEY` | For AI | Google AI Studio key; server only, never `NEXT_PUBLIC_` |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`, falls back to `gemini-2.0-flash` |
| `SEED_TOKEN` | Optional | Reserved for controlled seeding on a hosted instance |

Never commit `.env`, `.env.local` or any real key. `.gitignore` already excludes them and
the `data/` directory.

### Database

The schema is embedded in `src/lib/schema.ts` (and mirrored in `schema.sql`) so a fresh
deployment can create its own tables safely:

```bash
npm run db:migrate      # ensureSchema() against DATABASE_URL (or PGlite)
npm run seed            # optional demo content on a new database
```

`ensureSchema()` is idempotent (`CREATE TABLE IF NOT EXISTS`). There is no separate
migration history because the beta database is new; later changes should be added as
ordered, idempotent statements in `schema.ts`.

---

## Paystack setup

1. Create a Paystack account and open **Dashboard → Settings → API Keys & Webhooks**.
2. Copy the **test** secret and public keys into `PAYSTACK_SECRET_KEY` and
   `PAYSTACK_PUBLIC_KEY`.
3. Set `NEXT_PUBLIC_APP_URL` to the deployed origin.
4. Add the webhook URL `https://<your-domain>/api/paystack/webhook` in Paystack.
5. Buy a book with a Paystack test card. The order stays `pending` until the webhook or
   server verification confirms the exact amount; then the ledger is posted once.

If the keys are missing, the checkout page says which variables to set and keeps the
order pending. It never fakes a successful payment. `BV_TEST` references are test-only
and are never sent to Paystack checkout.

---

## Gemini setup

Create a key at <https://aistudio.google.com/app/apikey> and set `GEMINI_API_KEY` on the
server. No key ⇒ the chat API returns `503` with `code: "unconfigured"` and the UI explains
who can fix it. Model fallback and a 45-second timeout are built in.

---

## Tests and checks

```bash
npm run typecheck                 # tsc --noEmit
npm test                          # Vitest: money, ledger balance, idempotent payment, webhook signatures, campaign, templates
npm run build && npm start        # production server on :3000
BASE_URL=http://localhost:3100 node scripts/e2e.mjs   # isolated API suite on :3100
```

For the E2E suite, start a second server against a throwaway database:

```bash
PGLITE_DATA_DIR=data/e2e npx next start -p 3100
PGLITE_DATA_DIR=data/e2e npm run seed
BASE_URL=http://localhost:3100 node scripts/e2e.mjs
```

The suite covers auth, roles, uploads/access, drafts, chat isolation, wallet, unconfigured
payments, marketplace threads, planner, studio CRUD, health, and 403/404/redirect cases.

Verified on 27 December 2026: **16/16** unit/DB tests and **45/45** E2E checks pass.
The UI was reviewed in a desktop-width browser and at 390×844; mobile navigation, the
book page and dashboard were checked visually. The owner preview health endpoint reported
`database: "ok"`, `payments: "unconfigured"`, `ai: "unconfigured"`.

---

## Deployment

### Free path: Vercel + Neon (recommended)

1. **Create a Neon account** (<https://neon.tech>) → new project → copy the pooled
   connection string. The free tier currently includes about 0.5 GB storage and a small
   compute allowance; it is enough for a beta.
2. **Push this repository to GitHub** (the owner must create the repository or grant
   access; nothing has been pushed from this workspace).
3. **Create a Vercel project** (<https://vercel.com>) from that repository. The Hobby
   tier is free for non-commercial use.
4. In **Vercel → Project → Settings → Environment Variables**, add:
   - `DATABASE_URL` = Neon pooled URL (include `?sslmode=require`)
   - `NEXT_PUBLIC_APP_URL` = `https://<project>.vercel.app` (or the custom domain)
   - `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` when ready
   - `GEMINI_API_KEY` when ready
5. Deploy, then run the schema once from a machine with the same `DATABASE_URL`:
   `npm run db:migrate` (and optionally `npm run seed`).
6. Add the Paystack webhook URL and test a payment in test mode.
7. Open `/api/health`; it should report `database: "ok"`.

Free-tier limits to know: Vercel Hobby has monthly bandwidth/function limits; Neon free
Postgres sleeps when idle (first request can be slow) and has a storage cap. Uploads live
in Postgres, so very large covers or many books count against that cap. Replace the
`bytea` storage with an R2/S3-compatible bucket before heavy use.

### Why nothing is deployed yet

Permanent hosting and a durable managed database need accounts under the owner's name.
This workspace has no Vercel, Neon, Supabase, GitHub or Paystack credentials, so deploying
publicly would mean creating accounts or moving data without authorisation. The app is
built and tested; the remaining steps are the account-level ones above. Provide
`DATABASE_URL` and hosting access (or deploy from your own GitHub/Vercel account), and
the app is ready.

---

## Security notes

- Passwords: scrypt with per-user salt; sessions are random 32-byte tokens, hashed at
  rest, `HttpOnly`, `SameSite=Lax`, `Secure` in production.
- Writes require a same-origin request (Origin + `Sec-Fetch-Site`, with proxy-host
  fallbacks) and are rate-limited per IP/account in the database.
- Every book, thread, message, order, design and campaign is scoped to its owner or an
  allowed participant; drafts return 404 to everyone else.
- Paystack webhooks verify HMAC-SHA512 with the secret key and are idempotent; amounts are
  checked in kobo before an order is marked paid.
- The Gemini key never reaches the browser. Covers and photos accept JPG/PNG/WebP/GIF
  with a 5 MB cap (signature-checked); manuscripts accept PDF/DOCX/DOC/EPUB/RTF/TXT up to
  25 MB.
- Security headers (`nosniff`, `X-Frame-Options: SAMEORIGIN`, referrer policy, permissions
  policy) are set in `next.config.ts`. No analytics or third-party trackers are installed.

---

## Known limitations

- **No permanent public URL yet** — see Deployment; owner accounts are required.
- **Payments are unconfigured** until Paystack keys are set. Only the unconfigured
  behaviour has been exercised; a real test-card checkout has not run.
- **AI is unconfigured** until `GEMINI_API_KEY` is set. The no-key path is tested; a live
  Gemini reply has not been observed.
- **Wallet is test-mode** — no withdrawals or payout provider. Funds are clearly marked as
  test funds.
- **Uploads are in Postgres**, not object storage. Fine for a beta, not for scale.
- **Email is not wired** — no transactional email provider is configured.
- **No Canva API** — the Studio is a real editor here; Canva is only a manual export
  destination.
- The seeded test order/wallet entries are demo data. Do not treat them as revenue.

---

## Project map

```
src/app/            routes: marketing, auth, dashboard, books, clubs, services, APIs
src/components/     design system pieces, covers, mascot, dashboard nav
src/lib/            db, auth, roles, money, ledger, orders, paystack, gemini, studio, campaign
scripts/            seed.ts, migrate.ts, e2e.mjs
tests/              unit + database integration tests
public/img/         local photography and placeholder art
data/               local PGlite database (gitignored)
```

---

© AAO Techsol. Built for Nigerian authors and the readers who find them.
