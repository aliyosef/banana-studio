# Contributing to Banana Studio

Thanks for taking the time. Bug reports, fixes and features are all welcome.

## Before you start

- Read the [README](./README.md) and get a local instance running. Most questions
  answer themselves once it is on screen.
- For anything larger than a bug fix, open an issue first so we can agree on the shape
  before you spend the time.

## Setting up

```bash
npm install
cp apps/api/.env.example apps/api/.env   # then fill it in
cp apps/web/.env.example apps/web/.env
npm run prisma:generate -w @banana/api
npm run prisma:deploy   -w @banana/api
npm run db:seed         -w @banana/api   # optional demo data
```

## Before you open a pull request

```bash
npm run lint
npm run typecheck
npm run build
```

All three must pass. CI runs exactly these on every pull request
(`.github/workflows/ci.yml`), so a green local run means a green CI run.

ESLint config lives in `eslint.config.js` at the repository root and covers
both apps.

## House rules

**Never commit a secret.** `.env` files are gitignored; keep it that way. If you add a
setting, add it to `.env.example` with a placeholder and a one-line comment saying what
it is for.

**Both languages, every time.** Any user-facing string goes in both
`apps/web/src/i18n/locales/en.json` and `ar.json`. Arabic is a first-class language
here, not a translation layer — if a layout only works in LTR, it is not finished.

**Keep files small and focused.** Prefer several small modules over one large one.

**Explain the non-obvious.** A comment should say *why* a line exists, not restate what
it does. Race conditions, security decisions and workarounds deserve one.

**Immutability by default.** Build new objects rather than mutating existing ones.

## Security

Found a vulnerability? Please **do not** open a public issue. Report it privately
through GitHub's security advisories on this repository, and give us a reasonable
window to ship a fix before disclosing.

## License

By contributing you agree that your work is licensed under the
[MIT License](./LICENSE).
