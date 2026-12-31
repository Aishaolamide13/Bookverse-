# BookVerse admin (Stage 2)

The admin area lives at `/admin`. It is separate from the normal dashboard.

## How access works

1. **Admin rights are given on the server only.** Run this with database access:
   ```
   node --env-file=.env.local --import tsx scripts/grant-admin.ts you@example.com
   node --env-file=.env.local --import tsx scripts/grant-admin.ts you@example.com --revoke
   ```
   No API route and no page can set `users.is_admin`.
2. **Two-step sign-in (TOTP, 6 digits, 30 seconds).** After the password, a new admin sees
   `/admin/setup` once. Add the secret key (or the `otpauth://` link) to Google Authenticator,
   Authy, 1Password or any TOTP app, then type the 6-digit code. Later sign-ins go through
   `/admin/verify`. The admin session lasts 8 hours and uses its own cookie (`bv_admin`,
   httpOnly, sameSite strict, secure in production).
3. **Every admin page and every admin API checks the admin session.** Pages redirect to
   `/admin/login`; APIs return 401 without an admin session.
4. Five failed password tries lock that email for 10 minutes on that server instance.

## Pages

| Path | What it shows | Can change |
| --- | --- | --- |
| `/admin` | Counts: people, books, live vs test sales, open reports, clubs, AI chats, recent actions | — |
| `/admin/users` | Users, roles, email status, admin flag (read only) | — |
| `/admin/books` | All books, filter by status, sales and review counts | Take down / restore |
| `/admin/payments` | Orders split by live vs test money, fees and shares | — (ledger is append-only) |
| `/admin/reports` | Reader reports | Mark resolved / dismissed / reopen |
| `/admin/marketplace` | Listings, proposals, service orders | — |
| `/admin/clubs` | Clubs, members, posts, events | — |
| `/admin/events` | Events with RSVP counts | — |
| `/admin/ai` | Mimo chats: counts by person, newest titles. Message text is not shown | — |
| `/admin/audit` | Append-only log of every admin action | — |

## Tables added by Stage 2

`users.is_admin`, `admin_totp`, `admin_pending`, `admin_sessions`, `admin_audit_log`, `reports`
(see `src/lib/schema.sql`, applied at startup by `ensureSchema`).

## Money rules

- Test and live payments are grouped apart everywhere (`orders.payment_mode`).
- Admins never edit balances, ledger transactions or ledger entries. Refunds and payouts run
  through the payment provider.

## Files

- `src/lib/admin.ts` — sessions, TOTP, pending step, audit, throttle.
- `src/app/api/admin/{login,setup,verify,logout}/route.ts`, `books/[id]`, `reports/[id]`.
- `src/app/admin/(gate)/*` — login, verify, setup.
- `src/app/admin/(panel)/*` — the admin pages and layout.
- `src/components/AdminNav.tsx`, `src/app/admin/admin.css`.
- `scripts/grant-admin.ts`.

## Try it

Demo account with admin rights (granted on the server): `author@bookverse.app` /
`BookVerse2026!` → `/admin/login` → add the key to an authenticator app → code → `/admin`.

Checked locally in the browser: password step → setup page → code → overview; all 9 admin
pages render with data; take-down → audit entry → restore → audit entry; `/admin` without a
session redirects to `/admin/login`; `POST /api/admin/books/:id` without a session returns 401;
reader account password on `/api/admin/login` returns 401. 360 px admin page has no sideways scroll.
