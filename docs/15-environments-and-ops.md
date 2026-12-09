# Environments and operations under V3

**Superseded by V3:** the root application database runbook, Sydney assumption and experimental verification procedures. The archived commit’s ops document retains the verification transcripts. [Archive inventory](18-phase-2a-archive-note.md)

Product Owner until reassigned owns access, recovery, backup tests, incidents, alerts and privacy escalation. The services, commands and checks below are proposed. No deployment, restore, migration, provider account or connection was tested during reconciliation.

| Environment | Branch and isolation | Entry and promotion checks |
|---|---|---|
| Local | Developer checkout, loopback database, synthetic records, local-only credentials. | Use app-local package locks and npm.cmd on Windows. Exercise empty DB, replay, duplicate seed, failures and auth isolation as modules arrive. |
| Preview / PR | feature/*, independent installs and CI. Use isolated disposable data and explicit trusted preview origin only where an API is enabled. | Lint, typecheck, tests and builds per application. No fallback to staging or production credentials. |
| Staging | develop; separate Vercel preview/project, Render API and Postgres; queue/worker when approved under the §11D scope decision. | Restore and migrate representative synthetic data, exercise API/browser compatibility, denied private access, health and per-service build filters. Record commit, settings, results and rollback target. |
| Production | main after owner approval, separate services/secrets, restricted database ingress. | Verify approved region/plan, recovery drill, compatible schema and deployment order. Keep prior app deployment available. |

## Proposed §11C deployment settings

Vercel builds `frontend` from its lock with `npm ci` and `npm run build`, manages start and serves public pages. Render API builds in `backend` with `npm ci && npx prisma generate && npm run build`; `npm run start:prod` listens on 0.0.0.0 and runtime PORT. The API is the public backend service and exposes a minimal `/health` probe. The future worker uses the backend build and `npm run start:worker` without an inbound public listener. Use private database and queue connectivity where available. See [deployment ADR](adr/ADR-007-deployment-and-environments.md).

| Application / owner | Variable | Use and exposure |
|---|---|---|
| Vercel web | NEXT_PUBLIC_API_URL | Only public browser configuration. Approved API address for that environment. Verify the correct value in each build. |
| Render API, worker as needed | NODE_ENV, DATABASE_URL | Runtime mode and private application DB connection. Use a separate migration identity for the controlled executor. |
| Render API | PORT, FRONTEND_URL, SESSION_SECRET | Assigned listener port, trusted frontend origin and private session material. Keep an explicit allowlist when multiple exact origins are approved. |
| Render jobs producer / worker when enabled | REDIS_URL | Private Render Key Value connection. Keep scope and environment separate. |
| Backend email sender when enabled | RESEND_API_KEY | Private sender credential; staging recipient restrictions. |
| Backend media functions when enabled | S3-compatible endpoint, region, bucket, access key and secret key | Suggested names S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY. Confirm with chosen storage; scope credentials to the bucket/operations needed. |
| Backend payments in Phase 7 only | STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET | Deferred. Configure only when the integration is enabled. |

Commit placeholder examples at repository and app scope after migration approval. Keep real environment files ignored. Validate required values per process and enabled feature at boot, reporting the missing setting only. Keep credentials out of Git, browser bundles and logs; restrict and rotate by environment. No frontend database, queue, signing or mail credentials.

## Migrations, backup and rollback

1. Generate migrations locally from the proposed schema. Review SQL, including custom constraints, locks, existing data and compatibility with both app revisions. Use additive changes before removing old fields in a later approved release.
2. Recreate an empty DB and migrate representative staging data. Verify constraints, idempotent seeds, current migration history and a restored backup. Agree recovery point and recovery time objectives, backup region and plan-specific restore capabilities.
3. Use exactly one executor for `npx prisma migrate deploy` per environment: the eligible paid Render API pre-deploy step or a separately controlled job. Gate dependent deploys on success; a failed migration stops rollout. Never execute it in a frontend build or worker startup.
4. Review partial failure against migration history. Repair forward with reviewed SQL. Roll back apps to a compatible deployment. A destructive DB recovery needs a tested restore procedure, explicit approval and replay of applicable erasure markers. Verify counts, tenant isolation, integrity and API health after restore.

## Monitoring and incidents

Proposed probes cover web public smoke, readiness of API/DB, failed migrations, saturation of DB pools, backup freshness and restore drills. Add queue backlog, overdue jobs and notification failures when enabled. Set thresholds, destination, escalation/deputy and runbook owner before exposure. Operational logs exclude personal data; attributable security events belong in the protected audit store. Track UTC and display NZ times in Pacific/Auckland.

On incident, identify the affected environment and deployment, stop promotion, contain access, preserve minimal restricted evidence, contact the owner, restore or roll forward, and verify service and data isolation. Adviser determines privacy notification obligations. Capture follow-up and an owner for each corrective action.

## Local backend verified · Phase 2B

Run the exact Windows commands in the [repository README](../README.md#run-the-local-api-on-windows) from backend/. The API requires NODE_ENV (development, test or production), PORT (integer 1–65535), DATABASE_URL (PostgreSQL database URL) and FRONTEND_URL (one complete HTTP(S) origin). Compose reads POSTGRES_PASSWORD locally. The template contains placeholders. The service enables only the database integration. The local start:prod script runs the built Node application and requires dist/ from the build.

Use the named Compose project tpr_phase2b to keep the volume and service isolated. PostgreSQL listens at 127.0.0.1:55432 on the host, with UTC configured in Compose. After npm.cmd ci and creation of the ignored .env, start Postgres, build, run db:migrate:deploy and db:seed. Repeat both to verify replay. npm.cmd run test:e2e creates a randomly named database on this loopback server and removes it on completion. An unavailable database causes test failure. To stop the local service while retaining data, use docker compose -p tpr_phase2b stop. GET /health is liveness; GET /health/ready queries the database. Both are uncached.

The local verification covered an empty database, seed replay, live probes with Postgres up/down and two browser origins. Hosted monitoring, backup restores and first staging deployment remain pending. [Local verification](19-phase-2b-verification.md)

## Local authentication at `6ab99d8`

In addition to NODE_ENV, PORT, DATABASE_URL and FRONTEND_URL, the API validates AUTH_SECRET, COOKIE_SECURE and MAIL_TRANSPORT at startup. Generate an independent random secret locally. Set MAIL_TRANSPORT=test for the in-memory mailbox. AuthSettings also accepts COOKIE_NAME, COOKIE_PATH, COOKIE_SAMESITE, COOKIE_HTTP_ONLY, COOKIE_DOMAIN and COOKIE_LIFETIME_SECONDS. HttpOnly is required. SameSite=None requires Secure. Local HTTP uses distinct web/API ports, one exact frontend origin, a host-only cookie and SameSite=Lax by default. Test mail prevents production startup, even with Secure cookies.

Follow the [backend runbook](../backend/README.md) and [example environment](../backend/.env.example). The 120-request-per-minute socket-peer limiter is process-local, resets on restart and can group users behind a proxy. Shared throttling, trusted proxy configuration, production mail, restore validation and deployed browser checks remain promotion decisions. Exclude mail bodies, URLs with tokens, cookies and personal data from logs. See the [local rollback and health evidence](26-pr-2-2a-verification.md).


## PR 2.2b continuation · local-only execution

The owner accepted 74ba308 without reset. No remote, cloud access, merge or platform pull request is authorised; PR numbers are local labels. Docker pipe access needed sandbox escalation; docker info then returned a healthy Server without any restart or WSL change. Started only the existing local PostgreSQL container, with no pull. Local Node subprocesses also require escalation for e2e tests. Dependency online audits and new online documentation checks are blocked by the standing network rule. No package/version changes are made. [Command evidence](29-pr-2-2b-verification.md)


## Increment 3 local operations

Publisher creation and verification run on the built backend with local PostgreSQL/test mailbox only. No hosted email or external verification service. Upgrade preserves earlier bootstrap assignment timestamps; the test applies the accepted previous schema, inserts a legacy staff fixture, upgrades and checks its timestamps/null grantor. The permanent bootstrap event and prior migrations are not edited. See docs/29 for checks.


## Increment 4 · fixture and smoke boundaries

Team acceptance tests create invitations directly in disposable databases with explicit test-only expiries, not product policy. Staff roles and MFA assurance likewise come only from fixtures. The built-API smoke child imports dist/application.js, injects an IPC test MailPort, and listens on loopback. Mail content is consumed privately by the harness; output masks cookies, passwords and tokens. The database outage disables connections only on its randomly named disposable test database and restores them in finally; no other database/container is stopped. The built executable is also exercised by foundation tests. Online npm audit remains prohibited.

## Increment 4 closeout configuration and local operation

INVITATION_TTL_SECONDS defaults to 604800 (seven days, provisionally owner approved), startup-validated integer 60..2592000 seconds. Bounds are technical validation, not policy. Proposed per-organisation issuance budget is 20 per 60 minutes, shared in PostgreSQL and defined once in TeamService.INVITATION_RATE; it is not approved business policy. An exhausted organisation does not consume another organisation's budget. Existing process-local HTTP limiter also remains.

Build and run db:migrate:deploy using npm.cmd from backend/, then the built API with the ignored local environment and existing local PostgreSQL. MailPort=test remains the only sender and blocks production; no cloud delivery is enabled. Invitation proposed frontend link: FRONTEND_URL/organisations/:id/invitations/accept#TOKEN. Frontend page is not built. The future page must POST the token to the backend; opening a GET never consumes it. Mail is called after commit, not an outbox; real delivery/retry operations remain future work. New network allowance supersedes older prohibitions here only for public npm registry and official documentation GETs.

## Increment 5 local MFA configuration and consequences

MFA_ENCRYPTION_KEY is required at startup in every environment, including production; exactly 32 random bytes encoded as canonical unpadded base64url (43 characters). Generate independently using node:crypto randomBytes; put it privately in the ignored backend/.env. Never log/paste/reuse AUTH_SECRET or a session key. The checked-in example deliberately fails. Key loss strands encrypted factors. Only v1 is supported; docs/31 describes a future reviewed rotation procedure, no rotation implementation.

After applying migrations/build, npm.cmd run start:prod runs the built API locally using NODE_ENV=development/test and MAIL_TRANSPORT=test. Production NODE_ENV still fails the separate test-mail guard even when the MFA key is valid. No external sender/hosting is enabled. Tests generate keys in memory and use disposable databases; the built smoke uses compiled modules and IPC MailPort capture. No raw secret is written into a tracked/non-ignored file.

Proposed technical constants (one definition in mfa-options.ts): 30-second/six-digit SHA-1 TOTP, one-step drift each direction, 20-byte random secret, ten-minute pending validity, ten 128-bit backup codes, five failed attempts/user and twenty/socket IP per five-minute fixed window in PostgreSQL. Counters survive API restart/instances, and expired windows reset lazily. Raw forwarding headers remain untrusted. Existing password-route throttling stays process-local (docs/30 finding); no recovery/proxy policy is invented.

Confirmation consumes its TOTP step; verification/regeneration must use a later valid step or, for verification, an unused backup code. Confirmation leaves a restricted session until verification. Losing both device and backup codes means staff lockout until the open recovery policy is approved. Password reset is not MFA recovery. Key custody, operational thresholds, recovery proof/reviewers, fresh-MFA policy and hosted readiness require owner review.
