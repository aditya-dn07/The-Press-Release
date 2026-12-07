# ADR-007 · Deployment and environments

**Status** · Selected in spec V3 – cost and plan pending

## Context

§§11C–D set independent build roots for ParmDN/The-Press-Release. Current layout B needs an approved relocation. Existing hosting and account-specific path filters are unverified.

## Options

Use a Vercel preview or separate staging project. On Render use one eligible paid API service pre-deploy command, or a controlled single migration job blocking the release. Keep previous application deployments available for compatible rollback.

## Decision

| Deployment | Root, commands and control |
|---|---|
| Vercel web | `frontend`, Next.js, `npm ci`, `npm run build`, managed start. Check public pages and static assets. |
| Render API | `backend`, Node, `npm ci && npx prisma generate && npm run build`, `npm run start:prod`. Bind 0.0.0.0 on runtime PORT. Probe /health. |
| DB and future jobs | Private Render PostgreSQL and Redis-compatible Key Value. Separate worker in backend runs `npm run start:worker` in Phase 6. Single controlled `npx prisma migrate deploy` before compatible backend deployment. |

## Consequences

feature/* uses local development and PR CI. develop targets isolated staging with its own data, credentials and logs. main targets owner-approved production. CI verifies each application from its lockfile. Require migration and API compatibility while frontend, API and worker roll independently. Pin approved runtime versions and capture deployment IDs for rollback.

## Risks and verification

Measure NZ client → Vercel, Vercel SSR → Render API and API → DB in candidate regions. Edge delivery does not establish where SSR or database traffic runs. Verify root-relative commands and repo-relative Render build filters. Test frontend-only, backend-only, docs-only, mixed and shared deployment files before relying on skips. Independent lockfiles alone do not establish workspace change detection. Confirm plan eligibility, backup/restore rehearsal, first staging deployments and owner gate. [Cutover scenarios](../16-monorepo-migration-plan.md)

## Official documentation

Checked 7 December 2026. [Render monorepos](https://render.com/docs/monorepo-support) · [Render deployments](https://render.com/docs/deploys) · [Web services](https://render.com/docs/web-services) · [Health checks](https://render.com/docs/health-checks) · [Vercel monorepos](https://vercel.com/docs/monorepos) · [Build configuration](https://vercel.com/docs/deployments/configure-a-build) · [Function regions](https://vercel.com/docs/functions/configuring-functions/region) · [Ignored Build Step](https://vercel.com/kb/guide/how-do-i-use-the-ignored-build-step-field-on-vercel)
