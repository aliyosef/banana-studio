# Security policy

## Reporting a vulnerability

**Please do not open a public issue for a security problem.**

Report it privately through
[GitHub Security Advisories](https://github.com/aliyosef/banana-studio/security/advisories/new)
on this repository. You will get an acknowledgement, and a reasonable window is
expected before public disclosure so a fix can ship first.

Useful things to include: what an attacker can do, the steps to reproduce it,
and the commit or release you tested. Redact any real key or credential.

## Supported versions

This project is young. Fixes go to `main`; there is no backport branch yet.

| Version | Supported |
| ------- | --------- |
| `main`  | yes       |
| older tags | no     |

## What this project does with your secrets

Worth knowing before you file a report, and worth checking in your own deployment:

- **Passwords** are hashed with Argon2id. They are never logged or returned by
  the API.
- **Refresh tokens** are stored as SHA-256 hashes. Rotation is single-use, and a
  replayed token revokes the whole family.
- **MCP access tokens** are stored hashed, with only a short prefix kept in clear
  so you can tell them apart in the interface. The full token is shown once, at
  creation, and cannot be recovered afterwards.
- **The image provider API key** is encrypted at rest in your own database. It is
  never sent to the browser.
- **`.env` files are gitignored.** If you add a setting, put a placeholder in the
  matching `.env.example`, never the real value.

## Deployment notes that are easy to get wrong

- Set `TRUST_PROXY=1` when running behind nginx or any reverse proxy. Without it
  the rate limiter sees every visitor as `127.0.0.1` and the limits fire for
  everyone at once.
- Generate your own `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`. Never reuse the
  example values.
- Serve over HTTPS. Tokens travel in request headers.
