# BookVerse Feature Inventory

Snapshot date: December 31, 2026. Source: Phase 1 audit (`docs/AUDIT-PHASE1.md`).

Status key: 1 fully implemented, 2 implemented but not tested in this audit, 3 partially implemented, 4 broken, 5 missing, 6 placeholder or demonstration only.

| Feature | Status | Notes |
| --- | --- | --- |
| Email + password register / login / logout, roles | 1 | E2E pass on a clean database. |
| Profile view and edit, password change | 1 / 2 | Route present; password change not exercised in this audit. |
| Email verification | 3 | Code works, but no email provider is configured in production. The link is shown on screen as fallback. |
| Google sign-in | 3 / 5 | Route exists; no Google keys, so unavailable in production. |
| Forgot password / reset password | 5 | No route, no page. |
| Self-service account deletion | 5 | No route, no page. |
| Book create, edit, cover and manuscript upload, draft, publish, unpublish, delete | 1 | Real DOCX, EPUB, PDF and DOC uploads tested on an isolated server. |
| Book discover, search, genre, book page | 1 | E2E pass. |
| Reader: TXT, RTF, DOCX, EPUB, DOC | 1 | Real DOCX, EPUB and Word 97 DOC read in the browser. |
| Reader: PDF | 3 | Opens in `<object>`; fallback shows an "Open the PDF" link. No server-side PDF text extraction. |
| Reader themes (light, sepia, dark), font size, progress, chapters | 1 | Verified in browser earlier; code reviewed. |
| Download only when author allows | 1 | Earlier verified with owner/guest and allow_download on and off. |
| Reading list, reviews, library | 1 | E2E pass. |
| Wallet and ledger (double entry, 15% / 85%) | 1 for ledger | Unit and DB tests pass. UI shows "Demo money". |
| Wallet top-up, withdrawals, payouts | 6 | Withdraw button is disabled. No top-up route exists. |
| Paystack checkout, verification, webhook | 2 / 3 | Code present; keys missing in production. No real card payment has run. |
| Mimo: 8 states, images, MP4 / WebM video, fallback | 1 | Real MP4 and WebM uploaded through the admin API and played. |
| Mimo: floating assistant, chat, quick actions, help fallback | 1 | Browser tested. AI live on production (Gemini). |
| Mimo: personalised greeting, onboarding, contextual reactions | 1 | Earlier browser test: greeting with name, 4-step onboarding. |
| Mimo: voice | 1 / 3 | Browser speech synthesis. Controls, saved preference and error message work. Real sound output not verified. |
| Mimo admin: upload / replace / remove, messages, toggle | 1 | Upload, playback and image fallback tested. |
| Creative Studio editor, uploads, save, duplicate, exports | 1 / 2 | E2E covers create, edit, duplicate, ownership. Exports not tested in this audit. |
| Marketing planner | 1 | E2E CRUD pass. |
| Marketplace: services, proposals, orders, messages, delivery, completion | 1 | E2E pass, including double-accept guard. |
| Clubs, events, RSVP, member-only posts | 1 | E2E member-only check pass. |
| Notifications | 1 | Scoped to user. No email or push delivery. |
| Reports (abuse) | 3 | Admin can resolve reports, but users cannot submit a report. |
| Admin panel: login, TOTP, 10 pages, audit log, take down / restore | 1 | Login, TOTP setup and Mimo page tested; other pages reviewed in code. |
| AI chat | 1 | Production health shows Gemini configured. |
| Robots.txt / sitemap | 5 | Both return 404 on production. |
| Open Graph / social metadata | 3 | Default site metadata only. |

## Open critical issues (not fixed in Phase 1)

1. Demo account credentials are shown on the public login page and exist in production.
2. Draft book pages return HTTP 200 and leak title and description in page metadata.
3. Known dependency vulnerabilities (`next`, `jspdf`, `dompurify`, `postcss`, `sharp`).

See `docs/AUDIT-PHASE1.md` for details, evidence and the prioritised fix list.
