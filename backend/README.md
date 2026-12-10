# Reader authentication · PR 2.2a

This document records the original identity API and its subsequent changes. Use the [current local setup](../README.md) for PostgreSQL, Redis, the same-origin proxy, the operator outbox and staff recovery.

The owner approved the thin NestJS fallback in [the fallback brief](../docs/27-auth-fallback-brief.md). Nest resolves an opaque session against PostgreSQL on each protected request. Every active, verified account has Reader access. Public reading stays anonymous. The Product Owner holds account recovery and operations until reassigned.

## Run locally on Windows

From `backend/`, configure an ignored `.env` using [.env.example](.env.example). Use a random local database password and a separate random auth secret. For example, set the secret in the current PowerShell process with `$env:AUTH_SECRET = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))`. Keep the API and web client on separate localhost ports. Set `FRONTEND_URL` to the exact browser origin.

```powershell
npm.cmd ci
docker compose up -d --wait postgres
npm.cmd run db:migrate:deploy
npm.cmd run build
npm.cmd run start:prod
```

Here `start:prod` runs the compiled JavaScript. Use `NODE_ENV=development` or `test` locally. The only sender is a bounded in-memory test mailbox. Production startup fails with this sender. Tests take messages directly through Nest dependency injection. Links contain a token in the fragment of the proposed frontend page. A GET never consumes it. No mail leaves the process.

## First Administrator · local operator command

From `backend/`, migrate the local database and build the backend. For a designated active account with a verified email, run `npm.cmd run staff:bootstrap -- --user-id <verified-user-uuid>`, replacing the placeholder with its ID. The command accepts a loopback PostgreSQL URL in a development or test environment. Access to the operator shell and its database credential controls who can run it. The owner still needs to name the operator, witness and reviewer before operational use.

On success, the command exits 0, creates an Administrator assignment in `pending_mfa`, invalidates that account's prior sessions and commits the append-only `first_admin_bootstrapped` audit event. The event identifies the target account as its object. Its actor is null because the command runs outside a user session. A subsequent login still has Reader access. Staff MFA enrolment and privileged operations are future increments.

An existing Administrator or a committed bootstrap event closes the command with exit 1. Removing an assignment cannot reopen it. An audit write failure rolls back the entire transaction and leaves the command available for a retry after correction. The command has no HTTP endpoint. Recovery and additional grants remain separate owner decisions.

## HTTP contract

| Route | Result |
|---|---|
| POST /auth/register | Name, email, password. Generic 202 for a valid request, including an existing address. |
| POST /auth/verification/resend and /auth/password-reset/request | Email. Generic 202 regardless of account existence or eligibility. |
| POST /auth/verify-email and /auth/password-reset/confirm | Token, plus newPassword for reset. Success returns 204. Expired, consumed or ineligible challenges return 400. |
| POST /auth/login | Email and password. A verified active Reader receives a session cookie after commit and a CSRF token in JSON. Invalid credentials or ineligible account returns 401. |
| GET /me and GET /auth/sessions | Own identity or active-session summaries. Subject comes from the cookie. /me also supplies the current CSRF token. |
| POST /auth/logout and /auth/logout-everywhere | Revoke the current session or all own sessions. Clear the browser cookie after commit. |
| DELETE /auth/sessions/:id | Revoke one own session. Clear the cookie if revoking the current session. |
| POST /auth/password/change | currentPassword and newPassword. Change the credential, invalidate sessions and outstanding reset challenges, and clear the cookie. |

Send the exact `Origin` on writes. Cookie-authenticated writes also require `X-CSRF-Token`. CORS credentials are enabled for the configured frontend origin. Errors return `code`, a safe `message` and an opaque `requestId`. Protected and auth responses use `Cache-Control: no-store`.

## Security and privacy

- Passwords use Argon2id with 19,456 KiB, two iterations and parallelism one. A generated salt accompanies each hash. The local 12–256 character input limit for new passwords is a proposed product default for owner review. [node-argon2](https://github.com/ranisalt/node-argon2) · [OWASP Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- Each sensitive database change and its audit insert use the same Prisma transaction client. A login failure commits its audit entry before returning 401. Existing-account mutations acquire the same account row lock. Login issues the cookie and the test sender receives challenge messages only after commit. Replace the test sender with a separately approved reliable delivery design before enabling production. [Prisma transactions](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)
- Session and challenge values contain 32 random bytes. PostgreSQL stores purpose-separated keyed digests. Each challenge lasts 15 minutes. An atomic conditional update checks purpose, expiry and prior consumption inside the action transaction. Issuing a replacement invalidates an outstanding challenge for that purpose. Password changes and resets revoke all sessions. Suspension is an internal service operation and takes effect on the next protected request. [NestJS guards](https://docs.nestjs.com/guards)
- Prisma models specify keys, uniqueness, references and timestamp types. Reviewed SQL additionally enforces canonical lowercase email storage, account status, challenge purpose and the audit trigger for UPDATE, DELETE and TRUNCATE. Audit events store opaque IDs, action and UTC time. Use Pacific/Auckland for eventual local display. Restrict DDL and table ownership separately from the production runtime role.
- Reader identity holds email, name, status and verification time. Session summaries expose only the reader's session IDs and timestamps. Credential verifiers, digests and mail tokens stay internal. No IP or user agent is stored in session rows. Retention and audit attribution on erasure remain [Retention – pending adviser].
- Cookies use HttpOnly. Name, Path, SameSite, optional Domain, Secure and lifetime are configurable through the corresponding `COOKIE_*` settings. Defaults on local HTTP are host-only, `Path=/`, `SameSite=Lax` and 86,400 seconds with `COOKIE_SECURE=false`. TLS is required for Secure cookies in browsers. Production requires Secure. Staging and production cookie topology remain open in ADR-006.
- The in-memory limiter counts auth and protected requests per socket peer. Its local default is 120 per minute. Restarting clears the counters and separate instances have separate limits. A reverse proxy can cause users to share a peer bucket. Settle trusted proxy handling and shared limiting before multi-instance deployment.

## Verification · 9 December 2026

Run from `backend/` with local Compose available. Jest creates uniquely named databases and removes them at teardown. It also accepts a disposable loopback PostgreSQL URL with an explicit port and database name `identity_core_test`. A database connection failure fails the suite.

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run build
npm.cmd test
npm.cmd run test:e2e
npm.cmd audit
npm.cmd audit --omit=dev
```

The [HTTP and database tests](test/auth.e2e.cjs) exercise the compiled Nest application. The [foundation checks](test/foundation.e2e.cjs) also launch its executable. A database constraint in the disposable database rejected the login-success audit insert after the session insert. The HTTP client received 500 and zero Set-Cookie headers. A separate database connection counted zero sessions and zero successful login events for that reader. Removing the constraint and repeating login issued a working cookie and produced one session and one audit event. Fault injection also covered registration, password reset, password change and logout.

```text
Auth flow: register 202, verify 204, login 200, me 200, logout 204, me 401.
Set-Cookie press_session=[MASKED]; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400
Set-Cookie press_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0
Audit fault: HTTP 500, Set-Cookie headers 0, persisted sessions 0, login_success events 0.
verify_email concurrent: 204,400,400,400,400,400,400,400,400,400; sequential replay 400; cookies 0; success audit events 1
reset_password concurrent: 204,400,400,400,400,400,400,400,400,400; sequential replay 400; cookies 0; success audit events 1
```

Clean installation, typecheck, lint and build exited 0. Jest passed 27 unit tests and 15 end-to-end tests. The allowed-origin preflight returned the configured origin. The disallowed-origin preflight omitted it. Bad Origin and invalid CSRF on authenticated writes each returned 403.

Both migrations applied to an empty database. A second deployment had no pending migrations. The upgrade test also seeded the 2.1 schema, applied the auth migration and preserved 16 regions and two placeholder industries. Both health responses had `Cache-Control: no-store`. Liveness returned 200 with PostgreSQL running and stopped. Readiness returned 200 with PostgreSQL running and 503 with it stopped.

Twelve sequential local Argon2id hashes took a median of 18.4 ms. The range was 17.4–29.4 ms and all twelve verified. Reassess cost and concurrency on intended hardware.

| npm audit scope | Before, low / moderate / high / critical | After |
|---|---|---|
| Full backend | 1 / 18 / 3 / 0 | 1 / 18 / 3 / 0 |
| Production dependencies | 0 / 0 / 3 / 0 | 0 / 0 / 3 / 0 |

The production findings concern `prisma`, `@prisma/config` and `effect`. The affected package names and direct advisory URLs matched before and after. The backend pins `argon2@0.45.2` and `zod@4.6.7`, both MIT. Clean installation reported install-script policy notices for Argon2, Prisma, Prisma engines and Parcel watcher. The verification used the existing npm policy. Sources checked 9 December 2026. [Argon2 package](https://registry.npmjs.org/argon2/0.45.2) · [Zod package](https://registry.npmjs.org/zod/4.6.7) · [Existing advisory analysis](../docs/22-prisma-advisory-analysis.md)
