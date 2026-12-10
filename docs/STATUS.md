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

## Ran and passed after the frontend repairs

Baseline fix commit `bfb6fb6` removes the reported lint errors and warnings without disabling rules. It uses typed card inputs, removes the inactive card example, escapes JSX text without changing the rendered wording, uses Next image/link components, and bundles the three existing font families. The converter keeps its existing input/output behavior. The backend source, manifest and schema are unchanged from the tested baseline.

| Directory | Command | Observed result |
|---|---|---|
| frontend | `npm.cmd install --save-exact --no-audit --no-fund --offline=false --registry=https://registry.npmjs.org @fontsource-variable/inter @fontsource-variable/playfair-display @fontsource-variable/jetbrains-mono` | Exit 0. Added three font packages at 5.3.1. |
| frontend | `npm.cmd install --save-dev --save-exact --no-audit --no-fund --offline=false --registry=https://registry.npmjs.org @playwright/test@1.63.0` | Exit 0. Added three test-runner packages matching the cached browser. These two npm installations were the external package operations. |
| frontend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0. Intermediate font-only lock installed 357 packages. Final lock installed 360. |
| frontend | `npm.cmd run lint` | Exit 0, 0 errors and 0 warnings, including the smoke suite. |
| frontend | `npm.cmd run typecheck` | Exit 0, no diagnostics. |
| frontend | `npm.cmd run build` | Exit 0, Next 16.4.5 Turbopack; 17/17 static entries, including framework entries. All 14 authored public pages appear. Telemetry disabled, outbound HTTP(S) proxy set to loopback port 9; no Google font fixture needed. |
| frontend | `npm.cmd run test:smoke` | Exit 0. 28 passed in 14.0 seconds with two workers. Each authored page returned 200 with a visible heading/footer and no captured page exception at desktop and mobile sizes. The homepage loaded all three bundled fonts including a Māori text sample. |
| backend | `node test/scan-secrets.cjs` | Exit 0. 198 tracked or non-ignored text files scanned, 0 credential-like literal findings. |
| repository | `git diff --cached --check` | Exit 0 before committing the baseline fixes. The starting-tree inventory was compared programmatically with `git ls-tree -r --name-only b3167b3`: 205/205 paths matched. |
| backend | `docker compose -p tpr_phase2b stop postgres` | Exit 0. Restored the container's original stopped state; kept its volume. |

**Limits of the browser check.** The two projects use Chromium with different viewport/device settings, not physical devices or multiple browser engines. They cover anonymous rendering and local fonts. Legacy externally hosted photos are intercepted before network access. A regular browser can still request those photos. Parsing the production HTML for all 14 authored routes found 114 bare-hash links, 99 additional same-page fragment links without a matching ID, and zero anchors to `/article` or a release detail slug. This is an observed product gap even though the pages render. Redis, scheduling, Reader bookmarks and release workflow tests still have no implementation to exercise.

## Run the current checkout locally

These are PowerShell commands for the existing applications. This audit exercised migrations and seeding on disposable databases. The setup commands below target the operator's local development database when run manually.

1. From the repository root, install each lockfile. Node 24.18.0 and npm 11.16.0 were used. This machine has the packages, Chromium revision for Playwright 1.63.0, and PostgreSQL image cached. On another machine, a missing npm cache requires the permitted npm install; a missing browser or database image needs a separately authorised download.

   ```powershell
   $env:NEXT_TELEMETRY_DISABLED = '1'
   $env:CHECKPOINT_DISABLE = '1'
   Push-Location frontend
   npm.cmd ci --offline --no-audit --no-fund
   Pop-Location
   Push-Location backend
   npm.cmd ci --offline --no-audit --no-fund
   ```

2. From `backend/`, preserve an existing ignored local `.env`. For a **fresh** development DB/volume only, the following creates a local file from the example using disposable random values. It never prints the values or overwrites an existing file. An existing volume requires its matching local password.

   ```powershell
   if (!(Test-Path -LiteralPath '.env')) {
     node -e "const fs=require('node:fs'),{randomBytes}=require('node:crypto'); const value=n=>randomBytes(n).toString('base64url'); const env=fs.readFileSync('.env.example','utf8').replaceAll('replace_with_local_only_password',value(24)).replace('replace_with_random_local_secret',value(48)).replace('replace_with_independent_random_32_byte_base64url_key',value(32)); fs.writeFileSync('.env',env,{flag:'wx'})"
   }
   docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres
   npm.cmd run build
   npm.cmd run db:migrate:deploy
   npm.cmd run db:seed
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run test:e2e
   npm.cmd run start:prod
   ```

   Keep `NODE_ENV=development` and `MAIL_TRANSPORT=test` in the local configuration. `start:prod` here starts compiled JavaScript. Inspect liveness and readiness at `http://127.0.0.1:3100/health` and `/health/ready`. Auth mail currently lives only in the in-process test mailbox; automated tests can consume verification links. An operator outbox or browser login panel is future work.

3. In a second PowerShell window, from the repository root:

   ```powershell
   Set-Location frontend
   $env:NEXT_TELEMETRY_DISABLED = '1'
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd run build
   npm.cmd run test:smoke
   npm.cmd run start -- --hostname 127.0.0.1 --port 3000
   ```

   The smoke runner starts and stops its own loopback production server on port 32179 and blocks requests to other origins. The last command serves the site at `http://127.0.0.1:3000`. There is no current worker command or Redis service. The [implementation plan](IMPLEMENTATION_PLAN.md) schedules those additions for approved work.

4. Stop foreground servers with Ctrl+C. From `backend/`, run `docker compose -p tpr_phase2b stop postgres` to retain data.

## Handoff

Steps 1 and 2 are complete. The [matrix](AUDIT.md), [decision register](DECISIONS.md) and [ordered work packages](IMPLEMENTATION_PLAN.md) are ready for review. Independent Phase 2 work can start after approval. Staff provisioning/recovery additionally needs the outstanding authority and evidence decisions. No feature phase has been started in this run.
