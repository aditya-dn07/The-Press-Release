# The Press Release

The Next.js site lives in `frontend/`. The NestJS API, Prisma migrations, local adapters and Docker Compose services live in `backend/`. Use Node 24.18.0 with the two independent npm lockfiles. The [V3 audit](docs/AUDIT.md), [local verification](docs/STATUS.md), [schema note](docs/PHASE_2_SCHEMA.md) and [owner decisions](docs/DECISIONS.md) describe the implemented scope.

## Start the local public site

Stop older manual frontend/API terminals with Ctrl+C first, then run these PowerShell commands from the repository root. Preserve existing ignored environment files. The offline installs below use the local npm cache. A fresh machine needs the npm packages, matching Playwright Chromium, and Docker images `postgres:17-alpine` and `redis:7.4-alpine` available locally.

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
$env:SHOW_DEMO_CONTENT = 'true'
npm.cmd run start:prod
```

Keep `NODE_ENV=development` for the local API. `start:prod` runs compiled JavaScript. Preserve the existing local DB password and auth/MFA values. Set `REDIS_URL=redis://127.0.0.1:56379`, `MAIL_TRANSPORT=local-outbox` and `CONTACT_RECIPIENT=operator@example.invalid` in the ignored backend environment. The seed is idempotent and limited to local development/test databases. It adds 36 versioned published demo releases, five featured selections, three active demo newsrooms and fixtures in every private release status. The API hides demo data by default and refuses a production demo configuration.

From a second terminal in `frontend/`, run `npm.cmd run dev -- --hostname localhost` and use `http://localhost:3000`. The development rewrite sends `/api/:path*` to `LOCAL_API_ORIGIN` (default `http://127.0.0.1:3100`). Set the backend `FRONTEND_URL` to the exact browser origin. Cookie-authenticated writes need that Origin, the session cookie and `X-CSRF-Token` from login or `GET /api/me`. The development/test API binds to loopback. Development HTTP uses host-only HttpOnly cookies. The API retains exact-origin CORS. `/api/health` checks liveness; `/api/health/ready` requires both PostgreSQL and Redis PING. The production frontend has no development rewrite. Redis uses append-only persistence; no worker process exists in Phase 2.

For server-rendered reads, `frontend/.env.local` can set `PUBLIC_API_BASE_URL=http://127.0.0.1:3100` and `SITE_URL=http://localhost:3000`. The first variable stays on the server. The second supplies canonical links. Open `/press-releases` for search, date and taxonomy filters, `/featured` for the curated subset, or `/feed.xml` and `/sitemap.xml` for discovery. For a category feed append `/feed.xml` to its industry or location page. Demo pages and feeds carry indexing restrictions.

## Client setup and local verification decisions

Use `/client/start` after Reader email verification and login. The form records publisher terms acceptance and creates an Unverified organisation. From the client portal, the Owner can edit the profile, request verification, manage Contributors, maintain contacts and configure the newsroom. Contributors can manage contacts and boilerplate and can leave from the dashboard. A suspended organisation gets a read-only explanation.

For a local verification decision, copy the generated slug from the client Newsroom settings. Compile the backend and run these commands from `backend/` in a separate terminal using its ignored local environment.

```powershell
$env:NODE_ENV = 'development'
$env:MAIL_TRANSPORT = 'local-outbox'
npm.cmd run dev:decide-org -- 'replace-with-organisation-slug' --decision verified --note "Authority checked locally"
# Other supported decisions are rejected and suspended.
```

The CLI accepts a Pending organisation for verified/rejected decisions and uses the same decision function, history, audit and notifications as staff decisions. It refuses test/production mode and non-loopback databases. Its disabled, credential-free LOCAL DEVELOPMENT SYSTEM identity is labelled in audit records. Rejection uses the note as its rejection reason. Staff HTTP decisions still require fresh Administrator MFA.

A public newsroom needs both Verified status and activation. Its slug locks on first activation. Identity or website edits to a Verified organisation require confirmation and return it to Pending. Newsroom logos remain Phase 4C; release drafting is available in Phase 4B.

Set `CLIENT_MEMBER_LIMIT=10` in the ignored backend environment to change the placeholder member cap. Client mutation limits are 30 per user per minute; activation is three attempts per hour. Explicit verification requests use a rolling 24-hour count of three.

In-app notifications and email cover verification/team events. Use `npm.cmd run outbox`, then `npm.cmd run outbox -- <message-id>` for local notification HTML or invitation links. Open an invitation link while signed in with its invited verified address. Delivery failure is recorded without rolling back the action. Notification retention and retry policy require launch decisions.

## Private release media foundation (4C Package 1)

Packages 1–3 are complete: private processing, Published-snapshot public images and Owner-only logo API. The editor and logo controls are next in Package 5. Share links remain deferred. The same-origin API proxy now streams multipart bodies and forwards binary responses unchanged. Existing JSON/auth behavior remains covered by the browser suite.

MediaAsset/ReleaseMedia are reused. The additive migration 202612100016_private_media adds processed variants and immutable VersionMedia references. Run the usual local build and db:migrate:deploy before starting the API. Never run a migration reset against the manual database.

From backend/, generate harmless sample images locally:

```powershell
$env:NODE_ENV = 'development'
npm.cmd run dev:sample-images
```

Files appear in backend/.local/sample-images/: sample-release.png, sample-fake-gps.jpg (invented GPS coordinates), and sample-logo.png. This folder and processed uploads under backend/.local/uploads/ are gitignored. The helper refuses other NODE_ENV values. No image downloads occur. The logo sample is prepared for the later logo package; no logo endpoint exists yet.

With an existing authenticated local cookie and CSRF token, the client release API is:

| Method/path (prefix /api in the browser) | Body/result |
|---|---|
| GET /client/media/usage | Own organisation assets/processed bytes and configured allowances |
| GET /client/releases/:id/media | Working-copy metadata, current revision, private variant URLs and limits |
| POST /client/releases/:id/media | Multipart fields: one file named file, revision string, rights=true. Never set multipart Content-Type manually; the client adds its boundary. |
| PATCH /client/releases/:id/media/:assetId | revision and any altText/caption/credit fields |
| PATCH /client/releases/:id/media/order | revision and order array containing every current asset ID once |
| PATCH /client/releases/:id/media/hero | revision and hero asset ID |
| PATCH /client/releases/:id/media/social | revision and social asset ID, or null for hero default |
| PATCH /client/releases/:id/media/video | revision and video HTTPS URL, or empty string to remove |
| DELETE /client/releases/:id/media/:assetId | revision; referenced submitted assets cannot be deleted |
| GET /client/media/:assetId/:variant | Authenticated private bytes; thumb, hero or social only |

Use each successful response's revision for the next write. Other-organisation or unknown IDs return 404. Existing session cookies, exact Origin and X-CSRF-Token are required for writes, including uploads. LOCAL_UPLOAD_MAX_BYTES may lower the 5 MiB input limit; larger values fail startup. All other placeholder media limits are in backend/src/media/policy.ts. Actual processed storage includes all variants, not the discarded raw upload. Alt text is required on submission even though drafts permit it to be empty. Duplicates keep the video URL and start without images.

Share links and expiry cannot be tested manually yet: no share token endpoint or public preview route has been added. Remaining work and verification limits are listed in docs/STATUS.md. No public media URL should be inferred from a private asset ID.

## Release drafts (Phase 4B)

After the startup/migrate/seed commands above, use /client/releases. Both client roles can create, save, preview and duplicate their organisation's release content. Only the Owner submits, recalls or deletes. The seed now idempotently applies the Launch placeholder package to existing organisations; activation and draft writes also ensure it. Entitlement reads do not write.

Use New release → Create draft, then the seven steps. Media is a skippable notice. Headline, 50–800-word story, one to three industries, a region and one current library contact are required at submission; summary is optional within its maximum. Contact and boilerplate remain private. All placeholder limits live in backend/src/releases/format.ts.

Save draft is explicit; dirty changes also debounce for 1.8 seconds. Failed saves keep local text and offer retry. A stale revision shows a conflict and requires an explicit reload before more writes. Preview shows the last saved working copy with a not-published banner. Slugs lock at first submission, including after recall. Requested Auckland time is advisory and rejects DST gaps/overlaps. No scheduling occurs.

For verification, request Pending from the portal and use the existing development CLI shown above. Submitted releases are locked. Recall is available only while Submitted; a recalled draft keeps its immutable versions. Duplicate creates a new Draft with a new slug and no versions, without changing its source. Owner deletion applies only to never-submitted Drafts.

### Testing Changes Requested safely

There is no status-changing client/dev endpoint or release-decision CLI. The browser journey performs its reviewer-state setup directly inside a disposable test database. To inspect it interactively, from frontend/ run:

```powershell
npm.cmd run test:smoke -- releases.spec.ts --project=desktop --grep 'Owner and Contributor draft lifecycle' --debug
```

Use Playwright Inspector to pause around the fixture-only Changes Requested setup and then inspect the editor/resubmission. The printed database name starts test_public_; it is removed when the fixture ends. This headed/manual debug session was not part of automated verification.

If manually changing that held fixture, connect from backend/ to the exact printed test_public_ database using psql and set release_id to the UUID in the editor URL. Run the transaction below only there. The guard refuses the operator application database.

```powershell
# Replace both placeholders using the held browser fixture and its editor URL.
docker compose -p tpr_phase2b exec postgres psql -U press_local -d 'replace-with-printed-test_public-database' -v ON_ERROR_STOP=1 -v release_id='replace-with-test-release-uuid'
```

```sql
BEGIN;
DO $guard$
BEGIN
  IF current_database() !~ '^test_public_[0-9a-f]{32}$' THEN
    RAISE EXCEPTION 'Disposable browser fixture required';
  END IF;
END;
$guard$;
-- In psql first use: \set release_id 'replace-with-test-release-uuid'
UPDATE "Release"
SET status='Changes Requested', revision=revision+1, "updatedAt"=now()
WHERE id=:'release_id'::uuid
  AND status IN ('Submitted','Resubmitted','In Review')
  AND EXISTS (SELECT 1 FROM "ReleaseVersion" v WHERE v."releaseId"="Release".id)
RETURNING id,status,revision;
COMMIT;
```

Reload the editor after the fixture change. Manual modifications can invalidate that automated scenario's later assertions; they are exploratory setup, not evidence of an editorial workflow. Never use this transaction against press_release. Editorial decisions and their UI remain Phase 5.

The complete browser command discovers every check, batches public templates together and isolates each private journey with a fresh fixture to preserve the unchanged auth quotas. Retries are disabled.

## Reader account testing

Use the local run commands above with `NODE_ENV=development`. Apply migrations and seed after compiling the backend. Start the frontend with `npm.cmd run dev -- --hostname localhost` and open `http://localhost:3000/register`.

Register a display name, email and password. Newsletter consent is optional. In another terminal at `backend/`, run `npm.cmd run outbox` to list local messages. Run `npm.cmd run outbox -- <message-id>` to print the verification link, then open that link and click Verify email. Use `/login` to sign in. Password reset links can be read through the same CLI after visiting `/forgot-password`.

The Reader menu provides saved articles, follows, preferences, profile, sessions, JSON export and deletion. Export requires your password. Deletion also requires `DELETE MY ACCOUNT`. Accounts with staff assignments or an Owner membership must contact support for deletion. Contributors can leave their organisation and then delete as Readers. The local Reader defaults are `READER_SAVED_LIMIT=500`, `READER_FOLLOW_LIMIT=100` and `READER_WRITES_PER_MINUTE=60`.

The same-origin Next handler forwards auth/Reader requests to the loopback backend, including its HttpOnly cookie and CSRF contract. Public article rendering continues to use the server-only API URL. Signed-in header state is resolved in the browser. Run both apps' lint, typecheck and build commands before tests. The browser runner preserves all existing checks and isolates public, desktop Reader and mobile Reader fixtures. It uses only local Postgres/Redis, outbox files and Chromium.

See [Reader privacy](docs/READER_PRIVACY.md) for collected data, export/deletion behavior and legal review items.

## Mail, uploads and staff access

- Local challenge/invitation links are stored in individual files under `backend/.local/outbox/`. From `backend/`, run `npm.cmd run outbox` to list message IDs and `npm.cmd run outbox -- <message-id>` to print an individual link. The CLI relies on OS account access. Treat these files as local credentials. No HTTP handler serves the directory. Mail transport refuses production mode. Test mode also supports the original in-memory mailbox.
- Reader account forms are available at `/register`, `/login`, `/verify-email`, `/forgot-password` and `/reset-password`. Staff-management UI is later work. For local API testing, use the token after `#` in a verification/reset/invitation link. For a contact enquiry, the operator CLI displays its name, reply address and message. The contact handler writes the outbox file without storing the message in PostgreSQL.
- `StoragePort` writes accepted image buffers to `backend/.local/uploads/` with server-generated UUID keys. The current adapter compares the declared MIME type to the file signature, accepts PNG/JPEG/WebP and applies `LOCAL_UPLOAD_MAX_BYTES`. No upload, listing or public download endpoint is exposed. The adapter performs signature checks; full media decoding, rights declarations and per-upload authorisation belong to the client-editor package.
- For the first Administrator, use the original `npm.cmd run staff:bootstrap -- --user-id <verified-user-uuid>`, then enrol and verify MFA. Subsequent grants start at `POST /api/staff/invitations` with email and role. A verified recipient accepts with `POST /api/staff/invitations/accept`. Acceptance revokes prior sessions; the next login requires enrolment/verification before privileged access.
- An Administrator can use `PATCH /api/staff/:id/role` (role value, or null to revoke), `PATCH /api/staff/:id/status` (active/suspended), and `POST /api/staff/:id/recovery` (action password/reset_mfa). Credentials for a different Administrator are required for recovery. Re-verify using `POST /api/auth/mfa/verify` on `403 step_up_required`; use its new cookie and CSRF token. The default freshness window is 600 seconds.
- If the sole remaining active Administrator loses access, from `backend/` run `npm.cmd run staff:break-glass -- <user-uuid> "Operator name" "Reason"` with the local outbox enabled. Retrieve the password reset link, set a new password, sign in, enrol a replacement factor, then verify it. The CLI requires local DB access, writes an audit event with OS/operator identity and reason, revokes all target sessions and refuses production or a target with another active Administrator.
- Fresh-MFA Administrators use `PATCH /api/admin/organisations/:id/verification` with status, note and (for Rejected) reason. The existing verify/reject routes also work. The API retains existing stored spellings for Pending and Rejected. The current self-verification restriction applies.

## Verify and stop

In `backend/`, run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build`, `npm.cmd test` and `npm.cmd run test:e2e`. In `frontend/`, run `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` and `npm.cmd run test:smoke`. The browser suite needs the built backend, both Compose services and the local Chromium installation. It creates, seeds and removes a disposable database, runs the real API and uses the production Next server on loopback. Browser requests to other origins are blocked.

Stop application servers with Ctrl+C. From `backend/`, use `docker compose -p tpr_phase2b stop postgres redis` to preserve both local volumes. The manual-only [CI definition](.github/workflows/foundation.yml) describes the two verification jobs.
