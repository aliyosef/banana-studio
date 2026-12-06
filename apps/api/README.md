# Banana Studio API

NestJS 11 + Prisma 6 + MySQL/MariaDB, including the **MCP server** at `/api/mcp`.

For first-time setup, follow the [root README](../../README.md). This file covers
working on the API itself.

## Commands

Run from the repository root.

```bash
npm run prisma:generate -w @banana/api   # regenerate the client after a schema change
npm run prisma:migrate   -w @banana/api  # create + apply a migration (dev)
npm run prisma:deploy    -w @banana/api  # apply migrations without prompts (CI / prod)
npm run db:seed          -w @banana/api  # demo data; prints credentials once
npm run start:dev        -w @banana/api  # watch mode
npm run build            -w @banana/api  # production build -> dist/
npm run typecheck        -w @banana/api  # strict type check
npm run lint             -w @banana/api
```

API base: `http://localhost:4000/api/v1` · Health: `http://localhost:4000/api/health`

Install endpoints live at `/api/install*` — they are version-neutral, as is the
public share resolver at `/api/s/:token`. Everything else is under `/api/v1`.

## No Prisma engine download

The schema uses `previewFeatures = ["queryCompiler", "driverAdapters"]`: a
Rust-free WASM client plus the pure-JS `mariadb` driver adapter, so
`binaries.prisma.sh` is never contacted. `prisma generate` prints a
"deprecated preview feature" notice — expected and harmless. The features are
GA; the flags pin the no-binary path.

## Checking a local run

1. `prisma:deploy` — migrations applied, tables present in `banana_studio`.
2. `start:dev` — logs `Banana Studio API on http://localhost:4000/api`.
3. `curl http://localhost:4000/api/health` — `{"status":"ok","db":"up",...}`.
4. `curl http://localhost:4000/api/install/status` — `{"installed":false}` on a
   fresh database. Create the owner through the setup wizard, or with
   `npm run db:seed`, which prints the generated password once.

There is no default account and no default password. Every account is created
either by the installer or by an admin, and an admin-created account gets a
generated one-time password that is shown once.

## Config

`apps/api/.env`, modelled on [`.env.example`](./.env.example). The ones that
matter: `DATABASE_URL`, `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (32+ chars,
and different from each other), `ENCRYPTION_KEY` (64 hex), `WEB_ORIGIN`,
`PUBLIC_URL`, `TRUST_PROXY` behind a reverse proxy, and `NANO_BANANA_API_KEY`
(blank means placeholder gradients instead of real images).

## Layout

```
src/
  auth/        JWT access + rotating refresh, Argon2id, roles guard
  installer/   first-run setup; closes permanently once an account exists
  projects/    projects and their members
  identity/    per-project brand: palette, logo, documents
  generation/  the Gemini adapter + reference loading
  images/      gallery, uploads, share links
  canvas/      node-graph documents
  tasks/ plan/ collaboration: tasks, notes, campaigns, posts, email templates
  settings/    encrypted provider + SMTP settings
  mcp/         the MCP server and its tool catalogue
  common/      crypto, filters, interceptors
```

## Adding a model tier

Gemini model ids change as Google ships and retires versions. The mapping lives
in one place, `src/generation/nano-banana.service.ts` (`GEMINI_MODEL`). To add a
tier: add the value to the `ModelId` enum in `prisma/schema.prisma`
(additively — never remove an old value, existing rows reference it), add the
entry to `GEMINI_MODEL` with the sizes it supports, then mirror it in
`apps/web/src/lib/types.ts` and both locale files.
