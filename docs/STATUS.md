# Local verification status

10 December 2026, Windows PowerShell, Node 24.18.0, npm 11.16.0. Starting application commit `b3167b3`. The feature branch began at the same commit as `backup/pre-spec-v3`. The first commit on the new branch contains the verified 25-page V3 PDF.

## Ran and passed at the baseline

| Directory | Command | Observed result |
|---|---|---|
| frontend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0, 354 packages. npm reported an install-script policy notice for unrs-resolver. |
| backend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0, 666 packages. npm reported glob deprecation and four install-script policy notices. |
| backend | `docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres` | Exit 0, existing loopback PostgreSQL service healthy. Cached postgres:17-alpine image. |
| frontend | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0, no diagnostics. |
| backend | `npm.cmd run lint` | Exit 0, strict maximum of zero warnings. |
| backend | `npm.cmd run typecheck` | Exit 0, Prisma Client 7.10.1 generated and tsc passed. |
| backend | `npm.cmd run build` | Exit 0, Prisma generated and Nest compiled. |
| backend | `npm.cmd run test` | Exit 0. 5 suites passed, 76 tests passed, 0 snapshots. |
| backend | `npm.cmd run test:e2e` | Exit 0. 3 suites passed, 43 tests passed, 0 snapshots. Built Nest API, disposable databases, migrations/seed, auth/tenancy, invitations, staff MFA and health. |

Backend checks ran serially because build, test and test:e2e regenerate the same output. The test harness creates and removes its own databases on loopback PostgreSQL. No seed or migration was applied by this audit to the operator's application database.

## Ran and failed at the baseline

| Directory | Command | Observed result |
|---|---|---|
| frontend | `node node_modules/eslint/bin/eslint.js . -f json -o "$env:TEMP/tpr-v3-audit-front-lint.json"` | Exit 1, 35 errors and 25 warnings. Unescaped JSX text, explicit any, CommonJS require, internal home anchor, unused card/data and native image warnings. |
| frontend | `npm.cmd run build` | Exit 1. Under an empty local `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` fixture, Turbopack reported three “url not found” font-resolution errors: Inter, Playfair Display and JetBrains Mono. This tests an unavailable font service intentionally. No online build was attempted. |
| frontend and backend | First sandboxed `npm.cmd ci --offline --no-audit --no-fund` | Both exited 1, spawn EPERM. Retried the same offline commands with approved subprocess access; both passed. |
| repository | First sandboxed `docker image inspect postgres:17-alpine` | Exit 1, Docker Desktop named-pipe access denied. Approved local retry returned the cached image ID and Compose started it without pulling. |

## Could not run or outside this run

- There was no frontend automated test script or suite to run at the baseline.
- A Redis/BullMQ scheduling check needs a queue, worker entry point and release model. All three are absent. Frontend Reader, Client and Admin acceptance journeys also lack runtime implementations.
- No remote CI, deployment, production/staging cookie test, provider delivery, network advisory lookup, accessibility certification or load/backup rehearsal was performed. See [the requirement matrix](AUDIT.md) for associated gates.
