# BookVerse Phase 1: Audit and Backup

Date: 31 December 2026
Site: https://bookverse-ashen.vercel.app
Project folder: `/workspace/chats/39d0a2a347db94b6b9a7e182`
Branch: `freebuff/39d0a2a347db94b6b9a7e182`

This audit is read-only for the live site. No production data was changed. No redesign, feature removal, schema replacement or deployment was done. Only three code fixes from the earlier test request were made (see "Fixes made before the freeze").

## 0. What was checked and how

- Source review of every route, API route and library (187 TS/TSX files, about 21,000 lines).
- Production health and headers checked with HTTP requests.
- Production database checked with read-only queries (counts and demo accounts only, no private data printed).
- Local isolated database (PGlite, copied schema and seed) used for upload and browser tests. The shared production database was not used for tests.
- Checks: `npm run typecheck` pass, `npm run build` pass, `npm test` 29/29 pass, `npm run test:e2e` 53/54 pass on a clean database.
- Real files tested: MP4, WebM, DOCX, EPUB, PDF, legacy Word `.doc` (real Word 97 file), plus TXT.
- Browser checks: mobile Chromium tab at about 384 px.

Limits: no real Paystack payment, no real email delivery, no real Google sign-in, and no live audio output were possible because those keys are not configured and the cloud browser has no audio device. Voice was checked in a real Chromium browser for controls, saved preference, speaking state and error handling. Actual sound output on a phone or desktop was not observed.

## 1. Project inventory

| Area | Finding |
| --- | --- |
| Frontend | Next.js 15.5.7, App Router, React 19.1.1, TypeScript 5.9, Tailwind CSS v4 plus custom CSS (`globals.css`, `after-hours.css`, `mimo.css`, `admin.css`, `reader.css`). 46 pages under `src/app`. |
| Backend | Next.js Route Handlers under `src/app/api` (48 routes). Node runtime. No separate server. |
| Database | Postgres via `postgres` driver when `DATABASE_URL` is set (production: Neon). PGlite for local use when `DATABASE_URL` is empty. Schema is one idempotent SQL file, `src/lib/schema.sql`, mirrored in `src/lib/schema.ts` and applied at startup by `ensureSchema()`. 36 tables. No migration history table. |
| Auth | Own email/password auth. scrypt password hashing, random session tokens stored hashed in `sessions`, cookie `bv_session` (httpOnly, SameSite=Lax, Secure in production, 30 days). Separate admin session `bv_admin` (SameSite=Strict, 8 hours) with TOTP two-step sign-in. Google OAuth code exists (`/api/auth/google/*`) but keys are not configured in production. |
| Hosting | Vercel project `bookverse7/bookverse`, production URL `https://bookverse-ashen.vercel.app`. No `vercel.json`. Security headers are set in `next.config.ts`. |
| Payments | Paystack integration is coded (server-initiated checkout, server verification, HMAC-SHA512 webhook, idempotent `markOrderPaid`, amount and currency checks). Production health says `payments: "unconfigured"`. No Paystack keys in Vercel. All 3 orders in production are test-mode. |
| File storage | Covers, avatars, Studio images, Mimo assets and small manuscripts go in Postgres `files.data` (bytea). Manuscripts over 3.5 MB can go to private Vercel Blob (`BLOB_READ_WRITE_TOKEN` is set in production). Files are served only through `/api/files/[id]` with access checks. |
| AI | Server-side Gemini REST call with model fallback and timeout (`src/lib/gemini.ts`), also supports OpenRouter, Groq, DeepSeek and OpenAI-compatible keys. Production has the `Gemini` secret and health says `ai: "configured", aiProvider: "Gemini"`. |
| Email | Resend adapter in `src/lib/mail.ts` only. No `RESEND_API_KEY` in production, so verification email is not sent; the registration response shows a verify link instead and the dashboard shows a banner. No password reset, no notification email. |
| External APIs | Paystack API, Vercel Blob, Google OAuth, Gemini / AI providers, Resend, Vercel geo header (`x-vercel-ip-country`). |
| Environment variables (names only) | App: `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `DEFAULT_COUNTRY`, `FX_NGN_PER_USD/GHS/ZAR/KES`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `BLOB_READ_WRITE_TOKEN`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPSEEK_API_KEY`, `OPENAI_API_KEY`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`, `SEED_TOKEN`, `RESEND_API_KEY`, `EMAIL_FROM`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Production Vercel project also contains many Neon/AWS variables pulled from the Vercel Neon integration (`PG*`, `POSTGRES_*`, `NEON_*`, `AWS_*`, `VITE_NEON_AUTH_URL`). Most are not read by the app. |
| Production settings seen (names only) | `Gemini` (Secret), `BLOB_READ_WRITE_TOKEN`, `BLOB_STORE_ID`, `NEXT_PUBLIC_APP_URL`, `DATABASE_URL` and the Neon/AWS set. No Paystack, Resend or Google keys were listed. Values were not printed. |

## 2. Backup

Created before any code change, in `backups/`:

- `bookverse-src-20261231-191118.tar.gz` (26 MB, 437 entries): all source code, `public/` assets, `design/`, `docs/`, `scripts/`, `tests/`, config files, `package.json`, `package-lock.json`, README, CSS and SQL. Excludes `node_modules`, `.next`, `.git`, `data/`, `tools/`, `.vercel`, `backups/`.
- `bookverse-git-20261231-191118.bundle` (33 MB): full Git history and all branches (`git bundle verify` passed, complete history).
- `SHA256SUMS-20261231-191118.txt`: checksums, both verified OK.

Restore:

```
cd <empty folder>
tar -xzf backups/bookverse-src-20261231-191118.tar.gz
git clone backups/bookverse-git-20261231-191118.bundle repo   # optional, full history
cp .env.example .env.local   # then fill real values from the secret store
npm ci && npm run build
```

Checked: the archive extracts, `package.json` and `src/lib/schema.sql` are present, no `.env*`, `.vercel`, `node_modules` or `data/` entries are inside, and the checksums match.

What is NOT in the backup (exact gaps):

1. **Production database data.** Only the schema is in the backup. Rows for 18 users, 10 books, 3 orders, files (bytea) and so on were not dumped because the dump contains personal data and password hashes, and no secure backup location was provided. Use Neon's own backup / point-in-time recovery or a `pg_dump` sent to an encrypted private store.
2. **Vercel Blob contents** (manuscripts over 3.5 MB). There is no export; copy any blob objects if they matter.
3. **Secret values and Vercel environment variables.** Correctly left out of the archive (`.env.local` contains a live Neon `DATABASE_URL`). Keep them in the password manager / Vercel dashboard.
4. **Local PGlite `data/`** (local dev database, gitignored). Not production data.

The archive is a pre-audit state: it was made before the three test fixes listed below, so those three files differ from the backup.

## 3. Feature inventory

Status key: 1 fully implemented, 2 implemented but not tested in this audit, 3 partially implemented, 4 broken, 5 missing, 6 placeholder or demonstration only.

| Feature | Status | Evidence |
| --- | --- | --- |
| Email + password register / login / logout, roles | 1 | E2E on clean DB. Register, login, wrong password rejection, logout pass. |
| Profile view and edit, password change | 1 / 2 | Route present; password change not exercised in this audit. Profile never returns password hash (E2E pass). |
| Email verification | 3 | Code works, but no email provider in production. Link is shown on screen as fallback. |
| Google sign-in | 3 / 5 | Route exists; no Google keys, so unavailable in production. |
| Forgot password / reset password | 5 | No route, no page. |
| Self-service account deletion | 5 | No route, no page. Privacy page says "ask us". |
| Book create, edit, cover and manuscript upload, draft, publish, unpublish, delete | 1 | Real DOCX, EPUB, PDF, DOC uploads and publish tested on isolated server. Cover, description and sample rules enforced. |
| Book discover, search, genre, book page | 1 | E2E pass. |
| Reader: TXT, RTF, DOCX, EPUB, DOC | 1 | Real DOCX (2 chapters), EPUB (2 chapters) and real Word 97 DOC (readable text) read in the browser. Legacy `.doc` extraction was broken and was fixed. |
| Reader: PDF | 3 | Opens in `<object>`; on devices that cannot show PDF inline (including mobile) the reader shows a fallback with a new "Open the PDF" link and download when allowed. No server-side PDF text extraction. |
| Reader themes (light, sepia, dark), font size, progress, chapters | 1 | Verified in browser in earlier session; code reviewed. |
| Download only when author allows | 1 | Earlier verified with owner/guest/allow_download on and off. Reader and file route enforce it. |
| Reading list, reviews, library | 1 | E2E pass. |
| Wallet and ledger (double entry, 15% / 85%) | 1 for ledger | Unit and DB tests pass. UI shows "Demo money". |
| Wallet top-up, withdrawals, payouts | 6 | Withdraw button is disabled. README mentions "simulated top-ups" but no top-up code or route exists. |
| Paystack checkout, verification, webhook | 2 / 3 | Code present; keys missing in production. Only the "not configured" path and order creation are tested. No real card payment has run. |
| Mimo: 8 states, images, MP4 / WebM video, fallback | 1 | Real MP4 and WebM (512x512) uploaded through `/api/admin/mimo/assets` and played in `/admin/mimo` (readyState 4, videoWidth 512, playing). Public welcome state played the uploaded MP4. |
| Mimo: floating assistant, chat, quick actions, help fallback | 1 | Browser tested. AI live on production (Gemini). Without key, clear help text, no fake reply. |
| Mimo: personalised greeting, onboarding, contextual reactions | 1 | Earlier browser test: greeting with name, 4-step onboarding. |
| Mimo: voice | 1 / 3 | Browser `speechSynthesis`. Controls, saved preference, speaking state and error message work. Real sound output not verified (no audio device in headless browser). |
| Mimo admin: upload / replace / remove, messages, toggle | 1 | Upload, playback, image fallback tested. Remove and settings tested earlier. |
| Creative Studio editor, uploads, save, duplicate, exports | 1 / 2 | E2E covers create, edit, duplicate, ownership. PNG / JPG / PDF export not tested in this audit. |
| Marketing planner | 1 | E2E CRUD pass. |
| Marketplace: services, proposals, orders, messages, delivery, completion | 1 | E2E pass, including double-accept guard. |
| Clubs, events, RSVP, member-only posts | 1 | E2E member-only check pass. |
| Notifications | 1 | Read / mark all route scoped to user. No email or push delivery. |
| Reports (abuse) | 3 | Admin can resolve reports, but there is no user-facing way to submit a report. `reports` table is empty in production. |
| Admin panel: login, TOTP, 10 pages, audit log, take down / restore | 1 | Login, TOTP setup, Mimo page tested. Other pages reviewed in code. |
| AI chat | 1 | Production health shows Gemini configured; earlier session got a real answer. Conversation isolation tested by E2E. |
| Robots.txt / sitemap | 5 | Both return 404 on production. |
| Open Graph / social metadata | 3 | Default site metadata only. |

## 4. Security audit

Nothing destructive was tested. No secret value is printed here.

### Critical

1. **Demo admin credentials are shown on the public login page and exist in production.**
   - `src/app/login/LoginForm.tsx` lines 66 to 82 show `reader@bookverse.app`, `author@bookverse.app`, `editor@bookverse.app`, the shared password, and a button that fills the author demo.
   - Production database: all eight demo accounts exist, are email-verified, and `author@bookverse.app` has `is_admin = true`. Admin TOTP is confirmed for that account, so a second factor still blocks admin login. The other seven demo accounts have no second factor.
   - Anyone can sign in as those accounts on the live site. If TOTP is ever reset or removed from the author account, full admin access is open with a published password. Any user data, books, messages or orders on those accounts are also public.
   - Fix: remove the demo block and quick-fill button from the login page, change the passwords of all demo accounts on production, and decide whether the author account should stay an admin.

2. **Private draft books leak their title and description, and the page returns HTTP 200.**
   - E2E check "draft book is private to the public" fails: anonymous `GET /books/<draft-slug>` returned 200 instead of 404.
   - Reproduced on an isolated server: the anonymous HTML head contains the draft title and full description (`og:description` and `<title>`), while the body shows the not-found UI.
   - Cause: `generateMetadata()` in `src/app/books/[slug]/page.tsx` calls `getBookBySlug(slug)` without checking `status`, and the page calls `notFound()` after streaming has started.
   - The content API and `/read/<id>` correctly return 404 to non-owners; only the book page metadata and status leak.
   - Fix: in `generateMetadata`, call `notFound()` for missing or unpublished books unless the viewer is the owner (so metadata resolves first and the response is a real 404). Add the owner check before any book data is returned.

3. **Outdated dependencies with known vulnerabilities.**
   - `npm audit --omit=dev`: 5 vulnerabilities (2 critical, 3 high). `next` 15.5.7 (critical advisories; fix 15.5.31), `jspdf` 2.5.2 (critical, plus `dompurify` high; fix 4.2.1 major), `postcss` high (via next), `sharp` high (via next).
   - The Studio uses `jspdf` in the browser for PDF export. Upgrade `next` to at least 15.5.31 and plan the `jspdf` 4 upgrade, then re-run build and E2E.

### High

4. **Admin login throttle and rate limits are not fully durable or complete.**
   - `loginLocked` / `recordLoginFailure` in `src/lib/admin.ts` use an in-memory `Map`, so they reset on each serverless instance and do not protect across instances. TOTP verify and setup have no rate limit. Normal login has a DB rate limit (12 per 10 minutes per IP).
   - `rate_limits`, `sessions`, `admin_pending` and `admin_sessions` have no cleanup job for expired rows (production had 68 rate rows; 23 live sessions and 2 live admin sessions are normal).
   - Fix: move admin attempts to the database, add limits to `/api/admin/verify` and `/api/admin/setup`, and delete expired rows on a schedule.

5. **No account deletion and no password reset.**
   - Privacy page promises deletion on request, but there is no self-service deletion, no email change and no password reset. For a public launch this blocks user rights and basic account recovery.
   - Fix: add password reset by email (needs Resend key), account deletion with password confirmation that keeps financial records as required, and an email change flow.

6. **Email is not sent in production.**
   - No Resend key, so verification emails never arrive. New accounts get a verify link on screen; that is a workaround, not a launch-ready flow. Any address can be typed.

### Medium

7. **File handling.** Upload magic-byte checks are good (images, MP4/WebM, manuscripts). Served files use `nosniff`, `Content-Security-Policy: default-src 'none'; sandbox`, `Cross-Origin-Resource-Policy: same-origin`, and safe Content-Disposition names. Mimo assets are public by design. Manuscript bytes live in Postgres, which grows the database; large files can use private Blob.
8. **Security headers.** HSTS comes from Vercel. No full Content-Security-Policy on HTML pages, no `Cross-Origin-Opener-Policy`. X-Frame-Options SAMEORIGIN is set. Add a CSP before launch.
9. **CSRF and origin checks.** Mutating user APIs call `guard()` / `assertSameOrigin()`. Admin login, setup and verify do not call `assertSameOrigin()`; they rely on SameSite=Strict cookies. Low practical risk, but add the same origin check for consistency.
10. **Error handling.** If a client sends a wrong Content-Type to a multipart endpoint (for example JSON to `PATCH /api/books/[id]`), the route returns 500 "Something went wrong" instead of a clear 400. The server logs the stack, not the body.
11. **Data isolation.** Mutating user routes are scoped by `user.id`; E2E verifies draft privacy on the API (except the page leak above), chat isolation, thread isolation, design ownership, proposal double accept and file access denial. No IDOR was found in the reviewed routes.
12. **Admin surface.** All admin panel pages call `requireAdmin()` and all admin APIs call `requireAdminApi()` or check the pending step. Changes are audit-logged. Admin cannot change balances or ledger rows. Good.
13. **Information exposure.** `/api/health` reports database status, payment and AI configured state and provider name. Acceptable but consider hiding provider details. Health is not cached.
14. **No upload rate limit for Mimo admin only?** Mimo admin uploads are not rate-limited beyond admin auth; size caps apply (image 5 MB, video 4 MB). Low risk.

### Low

15. Production Vercel project carries many unused Neon/AWS variables (PG*, POSTGRES_*, AWS_*). Extra secrets that the app does not need increase exposure. `BLOB_READ_WRITE_TOKEN` is stored as Config, not Secret, in the dashboard. Remove unused variables and mark real secrets as Secret.
16. No abuse reporting route; no logs or error monitoring (no Sentry or similar); no alerting.
17. `.env.local` in the workspace contains a live production `DATABASE_URL`. It is gitignored and was excluded from the backup, but treat it as a secret and rotate it if it has ever been shared.

## 5. Technical report

### Architecture

- One Next.js app: server-rendered React pages plus JSON APIs. Server components read the database directly; client components call `/api/*`.
- Database access is a small wrapper in `src/lib/db.ts` with `query`, `transaction` and `ensureSchema` (runs `schema.sql` on first use).
- Shared libraries: `auth.ts`, `admin.ts`, `http.ts` (JSON, CSRF, rate limits), `orders.ts` (payment marking and access), `ledger.ts`, `money.ts`, `currency.ts`, `paystack.ts`, `uploads.ts`, `blob.ts`, `gemini.ts`, `bookText.ts` (reader extraction), `mimo*.ts`, `studio.ts`, `campaign.ts`, `catalog.ts`.
- Mimo: `MimoProvider` context in the root layout mounts the floating assistant, onboarding and reactions; assets and messages come from `mimo_assets` / `mimo_settings` with built-in fallbacks.

### Test results in this audit

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Pass |
| `npm run build` | Pass |
| `npm test` (Vitest) | 29/29 pass |
| E2E on a clean isolated database | 53/54 pass; 1 fail: "draft book is private to the public" (see Critical 2) |
| E2E on the test database after upload tests | 429 rate-limit errors; this was caused by the earlier test uploads on the same isolated database, not by a product bug. Re-run on a fresh database gave the 53/54 above. |
| Real MP4 and WebM Mimo upload and playback | Pass in browser |
| Voice controls, saved preference, speaking state, error message | Pass; audible sound not verifiable in the cloud browser |
| Real DOCX, EPUB, DOC upload and in-app reading | Pass |
| Real PDF upload and reader | Pass; inline viewer not available in headless browser, fallback and "Open the PDF" link shown |
| Production health | database ok, payments unconfigured, ai configured (Gemini) |
| Production headers | HSTS, nosniff, X-Frame-Options, Referrer-Policy, Permissions-Policy present |
| Production `/admin` and `/admin/mimo` without session | 307 redirect to `/admin/login` |
| Production `robots.txt`, `sitemap.xml` | 404 |

### Production data snapshot (read-only)

- Users: 18. Admin accounts: 1 (`author@bookverse.app`, demo).
- Books: 9 published, 1 draft.
- Orders: 3, all test mode (1 paid, 2 pending), 0 live. Value is stored in kobo; all are demo money.
- Files: 9 studio, 1 Mimo, 3 avatars, 2 covers and manuscripts (sizes are small; Postgres storage is in use).
- Reports: 0. Admin TOTP confirmed: 1. Active sessions: 23 user, 2 admin.
- Mimo settings: no custom row (built-in defaults in use); 1 Mimo asset row.

### Bugs found

1. Legacy Word `.doc` reader produced binary garbage as chapters. Fixed (real OLE2 / piece-table parser).
2. EPUB reader repeated the chapter heading inside the body. Fixed.
3. Mimo speaking indicator did not show when speech started if the browser fired no `onstart` event. Fixed by setting the speaking state as soon as speech starts.
4. PDF reader fallback had no way to open the PDF on devices without an inline viewer. Fixed with an "Open the PDF" link.
5. Draft book page leaks title and description with HTTP 200 (not fixed; needs approval).
6. `README.md` is out of date: it says "Permanent public deploy blocked", "16/16 unit tests", "49/49 E2E", "AI unconfigured" and "payments unconfigured". The site is live, tests are 29 and 54, and AI is configured. Fix the status table before sharing the repo.
7. Wallet page says "Demo money", README claims simulated top-ups, but no top-up exists. Align the README or add the feature.
8. Wrong Content-Type on a multipart route returns 500 instead of 400 (minor).
9. Voice toggle stays on after a speech error; the user sees "Speech could not play on this device." but the saved preference remains on. Consider switching it off on failure.
10. Direct guest access to a free published book is refused (`hasBookAccess` returns false when not signed in), so a signed-out visitor sees only the sample and is sent to sign in. This may be intentional; confirm the product rule.

### Missing integrations

- Paystack keys and a real test-mode payment run, plus webhook registration in production.
- Resend email (verification, password reset, notifications).
- Google OAuth keys if Google sign-in should be offered.
- Real payout/withdrawal provider (wallet is test-only by design).
- Error monitoring and uptime checks; analytics if wanted (none installed now).
- `robots.txt` and `sitemap.xml`.

### Database concerns

- No migration history: changes are appended to `schema.sql` and applied at startup. Works now, but every serverless instance can run DDL on cold start, and rollbacks are manual. Add a simple ordered migration runner before the next schema change.
- File bytes in Postgres: covers, avatars, studio images, Mimo clips and small manuscripts all sit in `bytea`. Neon free tier has a small storage cap. Move all user uploads to Blob or S3-style storage before real usage.
- No scheduled cleanup for `rate_limits`, `sessions`, `admin_sessions`, `admin_pending`, expired `email_verifications`.
- No backups beyond the Neon plan. Confirm point-in-time recovery is on and test one restore.
- `ensureSchema()` runs on request paths when not cached; with the pooled driver and 5 connections it is light, but a slow first connection adds latency (health latency was 76 to 1,000 ms locally).

### Performance concerns

- Covers and images from `/api/files/[id]` are cached `private, max-age=3600` and stream from the database on every cold request. Blob or CDN caching would be better for public covers and Mimo assets.
- Mimo videos are served without HTTP Range support from the database; with a 4 MB cap this is acceptable but not ideal on slow phones.
- Home and book pages use `force-dynamic` in places, so each visit runs database queries. Measure after launch.
- Rate-limit writes happen on every guarded call (one UPSERT each). Fine at beta scale.
- No image size checks beyond 5 MB; large covers can slow pages. Consider resizing on upload.

### Deployment concerns

- No CI. Tests are manual scripts. A failing E2E test existed before this audit (draft privacy) and the README still claimed all passed.
- No staging environment and no preview protection; preview deployments use the same production `DATABASE_URL`.
- Environment variables contain unused Neon/AWS credentials; clean up the Vercel project settings.
- Two-step admin relies on a TOTP secret that an operator must store safely. If the author demo password is public and TOTP is reset, admin is exposed (see Critical 1).
- Single-region serverless functions with a pooled Neon connection; cold starts visible (about 1 s on first query).
- `robots.txt` and sitemap missing; social preview metadata is generic.

### Estimated work for public launch

Assuming one developer and the existing stack, without a redesign:

| Work | Estimate |
| --- | --- |
| P0 security: remove demo credentials and rotate them, reset admin TOTP, fix draft leak, clean Vercel variables, upgrade Next.js and jsPDF, re-test | 3 to 5 days |
| Payments: Paystack keys, webhook setup, test-mode end-to-end purchase in NGN, USD and GHS, failure and refund path | 3 to 5 days |
| Email and accounts: Resend, verification delivery, password reset, self-service account deletion, email change | 3 to 5 days |
| Storage and database: move files to object storage, add migration runner, cleanup job, confirm backup and restore drill | 3 to 5 days |
| Launch basics: CSP header, robots and sitemap, metadata, error monitoring, CI with E2E, README correction, terms and privacy review, copy and accessibility pass | 3 to 5 days |
| QA: full regression on phone and desktop, real-device PDF and voice check, load check, staged rollout | 3 to 5 days |

Total: about 3 to 5 weeks of work for a public launch that takes real money. The immediate security fixes alone are about 3 to 5 days and make the beta safe to share.

## 6. Prioritised fixes

### P0, do before more traffic

1. Remove the demo account block and "Fill the author demo" button from `src/app/login/LoginForm.tsx`. Change the password of every demo account on production. Review whether `author@bookverse.app` should remain an admin; use a private admin account instead.
2. Fix the draft book page: return a real 404 and no draft metadata to non-owners (see Critical 2). Make `scripts/e2e.mjs` go back to 54/54.
3. Upgrade `next` to 15.5.31 or later and `jspdf` to 4.x, then run typecheck, build, unit tests, E2E and a Studio export test.
4. Clean the Vercel environment: remove unused Neon/AWS variables, mark real secrets as Secret, confirm no secret is in the repository or backup.
5. Rotate the Neon database password and the session/TOTP secrets if there is any doubt about prior exposure. `.env.local` holds a live database URL.

### P1, needed for launch

6. Add password reset, delivered email verification (Resend), and self-service account deletion with confirmation.
7. Configure Paystack keys, register the production webhook, run a real test-mode purchase in NGN, USD and GHS, and verify download gating after payment.
8. Move file storage out of Postgres or enforce strict per-account quotas; confirm Neon storage and backup limits.
9. Add database-backed rate limits for admin login, verify and setup; add cleanup of expired sessions, pending rows and rate-limit rows.
10. Add a Content-Security-Policy, `robots.txt`, sitemap, error monitoring and CI (typecheck, unit, build, E2E against a throwaway database).

### P2, should do soon

11. Add user report submission so the admin reports queue can be used.
12. Add HTTP Range support or Blob delivery for Mimo videos; add public cache headers for covers and Mimo assets.
13. Add server-side PDF text extraction or accept the fallback viewer; test PDF viewing on iOS and Android.
14. Add a simple ordered migration runner and a restore drill for the production database.
15. Make the voice toggle switch off after a speech error; re-test voice with sound on a real desktop and phone.
16. Return 400 instead of 500 for wrong content types on multipart endpoints.
17. Update `README.md` (deployment status, test counts, AI configured) and confirm the free-book sign-in rule.

## 7. Fixes made before the freeze

These belonged to the earlier test request ("test Mimo upload, voice, reader uploads, fix issues") and are in the working tree, not deployed:

1. `src/lib/bookText.ts`: real Word 97-2003 `.doc` extraction (OLE2 compound file and piece table). Before: garbage chapters. After: readable text from real `.doc` files. EPUB heading duplicate removed.
2. `src/app/read/[id]/ReaderClient.tsx`: PDF fallback now has an "Open the PDF" link.
3. `src/components/mimo/MimoAssistant.tsx`: speaking indicator shows as soon as speech starts, instead of waiting for `onstart`.

Verified after these fixes: typecheck pass, production build pass, real DOCX, EPUB, DOC, PDF uploads and browser reader checks pass, Mimo MP4 and WebM upload and playback pass, voice controls and speaking indicator pass, PDF open link present.

Nothing else was changed. The live site was not deployed or modified. Production data was not modified.
