# BookVerse Deployment Guide

This guide lists the deployment setup. It contains no secret values.

## Current production setup

| Part | Service | Notes |
| --- | --- | --- |
| App hosting | Vercel project `bookverse7/bookverse` | Production URL: https://bookverse-ashen.vercel.app |
| Database | Neon Postgres | App reads `DATABASE_URL` |
| Large manuscripts | Vercel Blob (private store) | App reads `BLOB_READ_WRITE_TOKEN` |
| AI assistant | Gemini (or another supported AI key) | Optional |
| Payments | Paystack | Not configured in production yet |
| Email | Resend | Not configured in production yet |
| Google sign-in | Google OAuth | Not configured in production yet |

## Build and run settings (Vercel)

| Setting | Value |
| --- | --- |
| Framework preset | Next.js |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Start command | Vercel default (`next start`) |
| Node.js version | 22.x |
| Output directory | Vercel default |

There is no `vercel.json`. Security headers are set in `next.config.ts`.

## Environment variables (set in Vercel project settings for Production)

Names only. Values go in the Vercel dashboard, never in Git.

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes for production | Neon Postgres connection string. If empty, the app uses local PGlite, which is not durable on Vercel. |
| `NEXT_PUBLIC_APP_URL` | Yes | Public URL, no trailing slash. Used in links and payment callbacks. |
| `BLOB_READ_WRITE_TOKEN` | For large manuscripts | Private Vercel Blob store token. |
| `BLOB_STORE_ID` | With Blob | Blob store identifier. |
| `GEMINI_API_KEY` (or another AI key) | Optional | AI chat and Mimo advanced help. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-2.5-flash`. |
| `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_WEBHOOK_SECRET` | Optional | Card payments. Checkout stays disabled while empty. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional | Verification and notification email. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional | Google sign-in. |
| `DEFAULT_COUNTRY`, `FX_NGN_PER_USD`, `FX_NGN_PER_GHS`, `FX_NGN_PER_ZAR`, `FX_NGN_PER_KES` | Optional | Local currency fallback and rates. |
| `SEED_TOKEN` | Optional | Demo seeding on a hosted deployment. |

The Vercel project also contains Neon/AWS variables from the Vercel Neon integration (`PG*`, `POSTGRES_*`, `NEON_*`, `AWS_*`). The app does not read most of them.

## Local development

```
cp .env.example .env.local
npm ci
npm run dev
```

With `DATABASE_URL` empty, the app uses PGlite under `data/`. Run one process per PGlite folder.

## Database schema

- Schema: `src/lib/schema.sql` (mirrored in `src/lib/schema.ts`). It is applied at startup by `ensureSchema()`.
- Manual apply: `npm run db:migrate`.
- Demo seed: `npm run seed` (local and demo only, never on production with real users).

## Tests

```
npm run typecheck
npm test
npm run test:e2e     # needs a running server and a clean database
```

## Production safety

- Do not run `npm run seed` against production.
- Keep production data in Neon. Do not reset or overwrite it.
- Before a deploy, take a database backup (see `docs/BACKUP-AND-RECOVERY.md`).
