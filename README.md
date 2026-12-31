# BookVerse

A warm, animated home for books, authors and readers everywhere.
Books, reading rooms, a services marketplace, a wallet, a design Studio, a marketing
planner and Mimo, the AI writing companion — in one calm workspace.

> **Public beta · open worldwide.** Not a mockup: accounts, listings, orders,
> messages, reading progress, designs, campaigns, ledgers and uploads persist in the database.

---

## Current status

| Item | Status |
|---|---|
| Local production build | Passes (`npm run build`) |
| Typecheck | Passes (`npm run typecheck`) |
| Unit + database tests | 16/16 pass (`npm test`) |
| End-to-end API suite | 49/49 pass (`npm run test:e2e`) |
| Owner preview (this VM) | Running on port 3000, shown in the Browser panel |
| Permanent public deploy | **Blocked** — needs the owner's hosting + database accounts |
| Payments | **Not configured** — provider account and keys needed |
| Mimo AI replies | **Not configured** — AI account and key needed |

The preview URL is the Freebuff tunnel for this chat. It opens only for the project owner,
so it is a private review link, not a permanent public deployment. See
[Deployment](#deployment) for the steps to put BookVerse on a free public URL.

---

## What is inside

- **Landing page** — animated editorial hero, floating books, a whimsical reading nook,
  a genre marquee, Mimo the mascot with a real greeting, live catalogue search,
  featured books, reading rooms and services, honest beta note.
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
- **Mimo assistant** — Gemini via the REST API, server-only key, model fallback,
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
| Author + publisher | `author@bookverse.app` |
| Reader / club host | `reader@bookverse.app` |
| Author | `tunde@bookverse.app`, `ifeoma@bookverse.app` |
| Editor | `editor@bookverse.app` |
| Designer | `designer@bookverse.app` |
| Promoter | `promoter@bookverse.app` |
| Publisher | `publisher@bookverse.app` |

Demo wallet funds and the seeded paid order are **test data**, not withdrawable money.

---

## Environment variables

Copy `.env.example` to `.env.local`. Only `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` and the
provider keys matter in production.

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Production | Public origin used in payment callbacks and links, e.g. `https://bookverse.vercel.app` (no trailing slash) |
| `DATABASE_URL` | Production | Managed Postgres connection string. Empty ⇒ local PGlite under `data/pglite` |
| `DEFAULT_COUNTRY` | Optional | Country used when the host sends no country header. Default `NG` |
| `FX_NGN_PER_USD`, `FX_NGN_PER_GHS`, `FX_NGN_PER_ZAR`, `FX_NGN_PER_KES` | Before live money | Naira per one unit of each local currency, used to show and charge a local price |
| `PAYSTACK_SECRET_KEY` | For payments | `sk_test_…` or `sk_live_…`; server only |
| `PAYSTACK_PUBLIC_KEY` | For payments | `pk_test_…` or `pk_live_…`; shown only to indicate configured state |
| `PAYSTACK_WEBHOOK_SECRET` | Optional | Only if a separate webhook secret is configured in Paystack |
| `GEMINI_API_KEY` | For AI | Google AI Studio key; server only, never `NEXT_PUBLIC_`. Any one of `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `OPENAI_API_KEY` or `AI_API_KEY` + `AI_BASE_URL` + `AI_MODEL` also works |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`, falls back to `gemini-2.0-flash` |
| `BLOB_READ_WRITE_TOKEN` | For big uploads | Private Vercel Blob store token. Manuscripts over 3.5 MB upload from the browser to Blob, so the 4.5 MB function body limit does not apply |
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
4. Add the webhook URL `https://<your-domain>/api/payments/paystack/webhook` in Paystack.
5. Buy a book with a Paystack test card. The order stays `pending` until the webhook or
   server verification confirms the exact amount; then the ledger is posted once.

If the keys are missing, the checkout page says which variables to set and keeps the
order pending. It never fakes a successful payment. `BV_TEST` references are test-only
and are never sent to Paystack checkout.

### Money and currency

Authors price a book once, in Naira. A reader sees and pays in the currency for their
country, because the host sends the country on each request (`x-vercel-ip-country`):

| Country | Currency | Ways to pay |
|---|---|---|
| Nigeria | NGN | Card / Apple Pay, OPay, bank transfer, USSD |
| Ghana | GHS | Card, mobile money, bank transfer |
| Kenya | KES | Card, M-Pesa |
| South Africa | ZAR | Card |
| Everywhere else | USD | Card |

The Naira book price stays on the order, so author wallets and the ledger use one
currency. The reader's local amount is stored as `charge_amount_kobo` and is the exact
amount Paystack must confirm. The price the reader sees comes from the `FX_NGN_PER_*`
rates, so set real rates before you take live money.

OPay runs inside Paystack checkout as a bank option, so no separate OPay account is
needed. Remita is a different gateway: it needs its own merchant account, merchant ID,
API key, service type ID and API hash. BookVerse does not call Remita yet. Paystack
already covers card, OPay, transfer and USSD for Nigeria.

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
BASE_URL=http://localhost:3100 npm run test:e2e   # isolated API suite on :3100
```

For the E2E suite, start a second server against a throwaway database:

```bash
PGLITE_DATA_DIR=data/e2e npx next start -p 3100
PGLITE_DATA_DIR=data/e2e npm run seed
BASE_URL=http://localhost:3100 npm run test:e2e
```

The suite covers auth, roles, uploads/access, drafts, chat isolation, wallet, unconfigured
payments, marketplace threads, planner, studio CRUD, health, and 403/404/redirect cases.
It also guards the security regressions: the profile response never contains the password
hash, club posts are absent for guests and present for members, and a proposal accepted
once (or twice at the same moment) creates exactly one order.

Verified on 28 December 2026: **16/16** unit/DB tests and **49/49** E2E checks pass.
The UI was reviewed at 1440×1000, 1024×768 and 390×844: home, discover, a public book
page, dashboard, My books, Studio and services. No page had horizontal overflow. My books
was fixed so the 92 px cover no longer overlaps the title, and Mimo now collapses to a
small launcher after 12 seconds on desktop (8 seconds on mobile). Seeded books carry
readable demo manuscripts, and the full-manuscript download returned `200` with the
correct attachment filename. The owner preview health endpoint reported `database: "ok"`,
`payments: "unconfigured"`, `ai: "unconfigured"`.

---

## Deployment

### Free path: Vercel + Neon (recommended)

**What the owner must provide**

1. **Neon** (<https://neon.tech>) — the app links to the owner's project
   `rapid-wind-05349967` in organisation `org-bitter-paper-29558581` with
   `neon init -y --agent <agent> --org-id org-bitter-paper-29558581 --project-id rapid-wind-05349967`.
   That needs a Neon **API key** saved as the project secret `NEON_API_KEY`, or the pooled
   connection string saved as `DATABASE_URL`. The free tier is about 0.5 GB storage with
   idle suspension; enough for a beta.
2. **Vercel** (<https://vercel.com>) — create a free Hobby account. Either:
   - save a Vercel **access token** (Account Settings → Tokens) as the project secret
     `VERCEL_TOKEN`, so the agent can deploy and set variables with the CLI; or
   - create the project yourself from a GitHub repository and invite the owner account.
3. **Vercel Blob** — approved for manuscript storage. It needs `BLOB_READ_WRITE_TOKEN`
   (Vercel dashboard → Storage → Blob) once the project exists. Until then, keep uploads
   under the 4.5 MB function limit.
4. **Public origin** — a Vercel production URL, or a custom domain. Ultra-short free
   domains come from Vercel; a custom domain is optional and paid.
5. **Payment and AI accounts** — only after you approve the provider and finish its
   business checks (see below).

The agent then runs `npm run db:migrate`, sets `NEXT_PUBLIC_APP_URL`, deploys, opens
`/api/health`, creates the first account and tests sign-in, uploads and checkout.

**Steps in the Vercel dashboard**

1. Import the repository (or deploy with the Vercel CLI using `VERCEL_TOKEN`).
2. Add environment variables for **Production** and **Preview**:
   - `DATABASE_URL` = Neon pooled URL (include `?sslmode=require`)
   - `NEXT_PUBLIC_APP_URL` = `https://<project>.vercel.app` (or the custom domain)
   - `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` when ready
   - `GEMINI_API_KEY` when ready
3. Deploy, then run `npm run db:migrate` once with the same `DATABASE_URL` (and optionally
   `npm run seed` for demo content).
4. Open `/api/health`; it must report `database: "ok"`.
5. Add the payment webhook URL and test one payment in test mode.

**Vercel limits that affect uploads:** Vercel functions accept at most **4.5 MB** per
request, so BookVerse sends manuscripts larger than 3.5 MB straight from the browser to
a **private Vercel Blob** store (`POST /api/uploads/blob` issues the token, the store
path must be inside the uploader's own folder). Reads still pass through
`/api/files/[id]`, which checks ownership or payment first. Set `BLOB_READ_WRITE_TOKEN`
from the Vercel dashboard (Storage → Blob → the store → `.env.local` token). Without the
token, manuscripts are stored in Postgres and must stay under 4.5 MB on Vercel.

Neon free Postgres sleeps when idle (first request can be slow) and has a storage cap.
Uploads in Postgres count against that cap. Replace `bytea` storage before heavy use.

### Why nothing is deployed yet

Permanent hosting and a durable managed database need accounts under the owner's name.
This workspace has no Vercel, Neon, GitHub or payment credentials. Creating accounts,
moving data or charging money without authorisation would be wrong. The app is built and
tested; the remaining steps are the account-level ones above.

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
  behaviour and the multi-currency order creation have been exercised; a real test-card
  checkout in NGN, GHS or USD has not run.
- **Remita is not integrated.** It needs a Remita merchant account and its own keys.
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

© BookVerse. Made for readers, writers and everyone in between.
