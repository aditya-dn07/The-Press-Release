# The Press Release

The Next.js site lives in `frontend/`. The NestJS API, Prisma migrations, local adapters and Docker Compose services live in `backend/`. Use Node 24.18.0 with the two independent npm lockfiles. The [V3 audit](docs/AUDIT.md), [local verification](docs/STATUS.md), [schema note](docs/PHASE_2_SCHEMA.md) and [owner decisions](docs/DECISIONS.md) describe the implemented scope.

## Start the local foundation

Run these PowerShell commands from the repository root. The offline installs below use the local npm cache. A fresh machine needs the npm packages, matching Playwright Chromium, and Docker images `postgres:17-alpine` and `redis:7.4-alpine` available locally.

```powershell
Push-Location frontend
npm.cmd ci --offline --no-audit --no-fund
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
Pop-Location
Set-Location backend
npm.cmd ci --offline --no-audit --no-fund
if (!(Test-Path .env)) {
  node -e "const fs=require('node:fs'),{randomBytes}=require('node:crypto');const value=n=>randomBytes(n).toString('base64url');const env=fs.readFileSync('.env.example','utf8').replaceAll('replace_with_local_only_password',value(24)).replace('replace_with_random_local_secret',value(48)).replace('replace_with_independent_random_32_byte_base64url_key',value(32));fs.writeFileSync('.env',env,{flag:'wx'})"
}
docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres redis
npm.cmd run build
npm.cmd run db:migrate:deploy
npm.cmd run db:seed
npm.cmd run start:prod
```

Keep `NODE_ENV=development` for the local API. `start:prod` runs its compiled JavaScript. For an existing ignored `.env`, keep its original local database password and independent auth/MFA values. Add `REDIS_URL=redis://127.0.0.1:56379` and select `MAIL_TRANSPORT=local-outbox` for manual mail testing. Re-running the seed preserves existing taxonomy names and IDs. The two demo organisations and their draft releases carry `isDemo=true`. The seed refuses non-loopback URLs and production mode.

From a second terminal in `frontend/`, run `npm.cmd run dev -- --hostname localhost` and use `http://localhost:3000`. The development rewrite sends `/api/:path*` to `LOCAL_API_ORIGIN` (default `http://127.0.0.1:3100`). Set the backend `FRONTEND_URL` to the exact browser origin. Cookie-authenticated writes need that Origin, the session cookie and `X-CSRF-Token` from login or `GET /api/me`. The development/test API binds to loopback. Development HTTP uses host-only HttpOnly cookies. The API retains exact-origin CORS. `/api/health` checks liveness; `/api/health/ready` requires both PostgreSQL and Redis PING. The production frontend has no development rewrite. Redis uses append-only persistence; no worker process exists in Phase 2.

## Mail, uploads and staff access

- Local challenge/invitation links are stored in individual files under `backend/.local/outbox/`. From `backend/`, run `npm.cmd run outbox` to list message IDs and `npm.cmd run outbox -- <message-id>` to print an individual link. The CLI relies on OS account access. Treat these files as local credentials. No HTTP handler serves the directory. Mail transport refuses production mode. Test mode also supports the original in-memory mailbox.
- Browser forms are later work. For local API testing, use the token after `#` in a verification/reset/invitation link as the token field of its POST request. Reader examples are in [the backend HTTP contract](backend/README.md).
- `StoragePort` writes accepted image buffers to `backend/.local/uploads/` with server-generated UUID keys. The current adapter compares the declared MIME type to the file signature, accepts PNG/JPEG/WebP and applies `LOCAL_UPLOAD_MAX_BYTES`. No upload, listing or public download endpoint is exposed. The adapter performs signature checks; full media decoding, rights declarations and per-upload authorisation belong to the client-editor package.
- For the first Administrator, use the original `npm.cmd run staff:bootstrap -- --user-id <verified-user-uuid>`, then enrol and verify MFA. Subsequent grants start at `POST /api/staff/invitations` with email and role. A verified recipient accepts with `POST /api/staff/invitations/accept`. Acceptance revokes prior sessions; the next login requires enrolment/verification before privileged access.
- An Administrator can use `PATCH /api/staff/:id/role` (role value, or null to revoke), `PATCH /api/staff/:id/status` (active/suspended), and `POST /api/staff/:id/recovery` (action password/reset_mfa). Credentials for a different Administrator are required for recovery. Re-verify using `POST /api/auth/mfa/verify` on `403 step_up_required`; use its new cookie and CSRF token. The default freshness window is 600 seconds.
- If the sole remaining active Administrator loses access, from `backend/` run `npm.cmd run staff:break-glass -- <user-uuid> "Operator name" "Reason"` with the local outbox enabled. Retrieve the password reset link, set a new password, sign in, enrol a replacement factor, then verify it. The CLI requires local DB access, writes an audit event with OS/operator identity and reason, revokes all target sessions and refuses production or a target with another active Administrator.
- Fresh-MFA Administrators use `PATCH /api/admin/organisations/:id/verification` with status, note and (for Rejected) reason. The existing verify/reject routes also work. The API retains existing stored spellings for Pending and Rejected. The current self-verification restriction applies.

## Verify and stop

In `backend/` run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` and `npm.cmd run test:e2e` serially. Integration suites create and remove their own named loopback databases. In `frontend/` run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` and `npm.cmd run test:smoke`. The Chromium smoke test uses its own loopback server and blocks external resources. Normal prototype pages still reference external photos.

Stop application servers with Ctrl+C. From `backend/`, use `docker compose -p tpr_phase2b stop postgres redis` to preserve both local volumes. The manual-only [CI definition](.github/workflows/foundation.yml) describes the two verification jobs.
