# BookVerse Backup and Recovery

Snapshot date: December 31, 2026.

## What is in the GitHub repository

Repository: https://github.com/Aishaolamide13/Bookverse-

- Source code under `src/` (pages, API routes, components, libraries).
- Database schema and setup scripts: `src/lib/schema.sql`, `src/lib/schema.ts`, `scripts/migrate.ts`, `scripts/seed.ts`.
- Application assets: `public/favicon.svg`, `public/img/`, `public/mimo/`.
- Design reference files: `design/`.
- Package files and lockfile: `package.json`, `package-lock.json`.
- Config files: `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `vitest.config.ts`.
- Deployment environment template: `.env.example` (names only, no values).
- Deployment guide: `docs/DEPLOYMENT.md`.
- Tests: `tests/` and `scripts/e2e.mjs`.
- Documentation: `README.md`, `docs/ADMIN.md`, `docs/MIMO.md`, `docs/IMAGE-ASSETS.md`, `docs/REDESIGN-PLAN.md`, `docs/AUDIT-PHASE1.md`, `docs/FEATURE-INVENTORY.md`.

## What is NOT in the GitHub repository

| Item | Reason | Where it lives |
| --- | --- | --- |
| `.env.local` and all environment files with values | Contain the live Neon database URL and other secrets | Local machine and Vercel project settings |
| Production database rows (users, books, files, orders, sessions) | Personal data and password hashes | Neon project |
| Uploaded manuscripts, covers, avatars, Mimo assets | User files and private manuscripts | Postgres `files` table and private Vercel Blob |
| Vercel Blob objects over 3.5 MB | User files | Vercel Blob store |
| Payment, email and OAuth credentials | Secrets; not configured in production today | Password manager when they exist |
| Local backups in `backups/` | Large archives; kept out of Git | Local machine only |
| Test screenshots (`proof-*.png`, `stage1-*.png`) | Test artifacts, not app assets | Local machine only |
| `node_modules/`, `.next/`, `data/`, `tools/`, `.vercel/` | Build output, local database, local CLIs, project link | Local machine only |
| Vercel project link (`.vercel/`) | Account-specific | Local machine and Vercel dashboard |

## How to recover the project from GitHub

```
git clone https://github.com/Aishaolamide13/Bookverse-.git bookverse
cd bookverse
cp .env.example .env.local
# Fill the values you need. Leave DATABASE_URL empty to use local PGlite.
npm ci
npm run build
npm run start
```

Local checks:

```
npm run typecheck
npm test
npm run test:e2e     # needs a running server and a clean database
```

To use a real database, set `DATABASE_URL` in `.env.local`. The schema is applied at startup by `ensureSchema()`; `npm run db:migrate` also applies it. To create demo accounts, run `npm run seed` and set `SEED_TOKEN` only for hosted demo seeding.

## How to preserve the Neon database

Neon keeps its own history. You can use it directly, and you can also keep an encrypted dump.

1. Sign in at https://console.neon.tech and open the BookVerse project.
2. Confirm the branch and compute size.
3. Use Neon's built-in backup and point-in-time restore window for short-term recovery. Check the retention window in the Neon plan.
4. For an extra copy, make a logical dump and store it only in a private, encrypted place (not GitHub):

```
pg_dump "$DATABASE_URL" --format=custom --no-owner --no-privileges -f bookverse-prod-YYYYMMDD.dump
```

The dump contains personal data and password hashes. Do not commit it, upload it to a public place, or share it.

5. To restore into a new Neon project or branch:

```
createdb new_db
pg_restore --no-owner --no-privileges -d new_db bookverse-prod-YYYYMMDD.dump
```

6. Keep the database password in a password manager. Rotate it in Neon under Roles if it was ever shared.

## How to preserve Vercel Blob uploads

Vercel Blob has no built-in export. Keep a copy of the objects you need.

1. Sign in at https://vercel.com and open the BookVerse project.
2. Open Storage, then the Blob store, and list the objects.
3. Download each object you need (large manuscripts) to a private encrypted folder.
4. Record the object pathname and which book it belongs to. File rows in Postgres store the blob URL and metadata.
5. To restore, upload the objects back to a Blob store and update the matching `files` rows if the URL changed.

Blob copies may contain private manuscripts. Do not upload them to GitHub or put them in a public archive.

## Manual actions to keep the backup current

- Run a new `pg_dump` after important data changes, and test a restore into a separate database.
- Copy new large Blob uploads to the private folder.
- Keep the Git repository current by committing and pushing code changes.
- Keep `.env` values in the password manager and in Vercel project settings, not in Git.
