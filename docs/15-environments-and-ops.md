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

## Proposed authentication configuration · gated by spike

Current backend startup continues to use the four Phase 2B variables above. For the proposed core, validate an auth secret at startup, require adequate entropy and a minimum length, and validate COOKIE_SECURE, COOKIE_SAMESITE, optional COOKIE_DOMAIN and MAIL_TRANSPORT. Allow configuration of cookie name/prefix, HttpOnly, Path and expiry within safe bounds; reject insecure production combinations (including disabled HttpOnly). SameSite=None requires Secure. Never start production with test mail. A production sender requires separate approval. Local-only development would use different localhost ports, FRONTEND_URL set to the exact web origin, credentialed requests, a host-only cookie and process-local test mail. Follow the README run steps for the existing scaffold; no auth command or environment setting is active yet.

An in-process limiter loses state on restart and each process has an independent budget. Before scaling, approve a shared store, atomic counters and trusted client-address handling; Redis is deferred. Treat auth logs, captured mail and verification URLs as sensitive. No payload or cookie logging.

## Spike v2 operations

Used Docker Desktop Linux, disposable Compose PostgreSQL, tmpfs storage, loopback-only port and a generated local credential. Docker remained running after removal of the spike container. Published service settings are unchanged. The after-hook experiment left an extra session when audit insertion failed; require monitoring and transactional rollback tests before any auth rollout. A process-local limiter remains unsuitable for multiple instances.
