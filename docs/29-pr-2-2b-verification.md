# PR 2.2b local verification · 9 December 2026

**Historical increment record.** Current Phase 2E-c closeout, online audits, real invitation issuance and MFA evidence are in [docs/32](32-pr-2-2b-closeout-verification.md). Earlier fixture-only assurance and network/lifetime/library blockers below describe that earlier run, not the final state.

## Preconditions and baseline

Owner accepted `74ba308` rather than `a7df306`; no reset or branch change. AGENTS.md and CLAUDE.md read. Status was clean and branch was codex/pr-2-2b-staff-access. All work is local; no network documentation, cloud service, remote or platform PR access. Next.js's bundled documentation directory is absent, and no Next.js code is changed.

```text
git status --short
[no output]
git branch --show-current
codex/pr-2-2b-staff-access
git rev-parse --short HEAD
74ba308
docker info [sandbox]
Server:
permission denied while trying to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine
docker info [sandbox escalation, local engine]
Server:
 Containers: 3
  Running: 0
 Server Version: 29.9.3
 Operating System: Docker Desktop
docker start tpr_phase2b-postgres-1
tpr_phase2b-postgres-1
```

No recovery/startup/WSL update was needed; only the existing PostgreSQL container was started. No image pull. Baseline typecheck, lint (`--max-warnings 0`) and build exited 0. Baseline unit output:

```text
Test Suites: 2 passed, 2 total
Tests:       27 passed, 27 total
```

Initial sandbox e2e run failed with `spawnSync C:\Program Files\nodejs\node.exe EPERM`. Retried the unchanged baseline with local sandbox escalation:

```text
npm.cmd run test:e2e
Test Suites: 2 passed, 2 total
Tests:       18 passed, 18 total
```

## Dependency audit before

No authorised network access exists for npm audit. An offline invocation returned the following actual output, which **does not constitute a clean audit** because it obtains no current advisory feed:

```text
npm.cmd audit --offline --json
"vulnerabilities": {}
"vulnerabilities": { "info": 0, "low": 0, "moderate": 0, "high": 0, "critical": 0, "total": 0 }
"dependencies": { "prod": 253, "dev": 439, "optional": 36, "peer": 3, "peerOptional": 0, "total": 695 }
```

Historical doc 26 baseline: full 1 low / 18 moderate / 3 high / 0 critical; production 3 high. Fresh online before/after comparison is blocked by the standing rule. No dependency remediation, install, override or version change is performed.

## Library documentation evidence and limit

Checked **local installed official package documentation/declarations on 9 December 2026**: Nest SetMetadata JSDoc and Reflector declarations, Prisma Client README and generated transaction types, and node-postgres README. Relevant upstream URLs recorded, not fetched: https://docs.nestjs.com/fundamentals/execution-context#reflection-and-metadata , https://docs.nestjs.com/guards#putting-it-all-together , https://www.prisma.io/docs/orm/prisma-client/queries/transactions , https://node-postgres.com . Existing docs/24–26 and ADR-002 supply previously checked official references and local behavioural evidence. Pins come from the installed package manifest, not memory. New behaviour is verified locally; fresh online official-page verification is unavailable under the network rule.

## Task 0

Only local V3 was found, no V3_1. See docs/00a for labels, pages, extraction warning and open role-title conflict. No equality or scope-difference claim is made.

## Increment 2

No permission-grant endpoints or runtime MFA assurance writer exists. The required local checks all exited 0:

```text
npm.cmd run typecheck
> prisma generate
✔ Generated Prisma Client (7.10.1)
> tsc --noEmit [exit 0]
npm.cmd run lint
> eslint . --max-warnings 0
[exit 0; 0 errors, 0 warnings]
npm.cmd run build
> prisma generate && nest build [exit 0]
npm.cmd test
Test Suites: 3 passed, 3 total
Tests:       42 passed, 42 total
npm.cmd run test:e2e
Test Suites: 2 passed, 2 total
Tests:       20 passed, 20 total
```

The e2e suite applies migrations from empty and upgrades seeded 2.1 through 2.2a. Replay applies nothing. Real PostgreSQL fixtures prove tenant helper isolation for reads and writes, immediate membership/role revocation, unassured staff denial, assurance/role timing and forged subject rejection. Unit cases deny every staff role private Reader and global-role keys, and deny Contributor billing/admin/invites. Actual endpoint tenant isolation follows in increment 3. No production factor or recent-MFA policy is claimed.


## Increment 3

Required checks all passed. Tests add concurrent request deduplication, same-identity/record preservation, live tenant 404s, Contributor denial, self-verification denial even with a staff fixture, approved/rejected audit and note storage, revoked staff denial, and transactional audit fault rollback. Previous-state upgrade test now explicitly migrates through 202612090004_first_admin_bootstrap before applying new migrations and checks preservation of legacy staff metadata. Release policy tests exercise pending draft/preview and denied submit/resubmit.

Actual increment 3 check output (routine generation/routes omitted):

```text
npm.cmd run typecheck
> npm run db:generate && tsc --noEmit
✔ Generated Prisma Client (7.10.1)
[exit 0]
npm.cmd run lint
> eslint . --max-warnings 0
[exit 0; 0 errors, 0 warnings]
npm.cmd run build
> npm run db:generate && nest build
[exit 0]
npm.cmd run test
Test Suites: 4 passed, 4 total
Tests:       48 passed, 48 total
npm.cmd run test:e2e
Test Suites: 2 passed, 2 total
Tests:       24 passed, 24 total
```


## Increment 4 (partial) and increment 5 blocker

Required checks all passed. New real-database tests cover invitation acceptance with purpose-separated keyed digests, exact organisation/email/verified session, expiry/revocation, sequential and concurrent single use; Contributor submit default/exception/revocation; immediate membership revocation; concurrent last-Owner protection; and rollback on accept/grant/revoke audit failure. Test invitation expiry is fixture data only, not a selected product lifetime. Issuance/reissue/MailPort delivery are blocked pending that owner decision.

Task 4 is stopped as instructed: thin NestJS has no landed library TOTP/backup-code support. No identity replacement, custom factors, recovery or MFA reset. No assertion that staff login is enrolment-only or that actual MFA codes work. Unassured staff permissions are denied; test-inserted assurance only proves the permission predicate. Log-hygiene test sends synthetic factor/backup canaries to unsupported/rejected routes and checks both logs and audit; it does not test MFA cryptography.

Actual final increment check output (routine generation/routes omitted):

```text
npm.cmd run typecheck
> npm run db:generate && tsc --noEmit
✔ Generated Prisma Client (7.10.1)
[exit 0]
npm.cmd run lint
> eslint . --max-warnings 0
[exit 0; 0 errors, 0 warnings]
npm.cmd run build
> npm run db:generate && nest build
[exit 0]
npm.cmd run test
Test Suites: 4 passed, 4 total
Tests:       48 passed, 48 total
npm.cmd run test:e2e
Test Suites: 3 passed, 3 total
Tests:       30 passed, 30 total
```

## Migrations and built API · actual output

The smoke harness starts the compiled API on loopback and uses IPC test-mail capture; the foundation tests separately launch dist/main.js. Empty-database deploy and second-run output:

```text
Applying migration `202612070001_reference_data`
Applying migration `202612090002_auth_core`
Applying migration `202612090003_organisation_membership`
Applying migration `202612090004_first_admin_bootstrap`
Applying migration `202612090005_permission_boundary`
Applying migration `202612090006_publisher_activation`
Applying migration `202612090007_organisation_team`
All migrations have been successfully applied.
No pending migrations to apply.
```

Built HTTP output (cookie/token/password values masked by the harness):

```text
BUILT POST /auth/register -> 202 {"accepted":true}
BUILT POST /auth/verify-email token=[MASKED] -> 204
BUILT POST /auth/login password=[MASKED] -> 200
Set-Cookie press_session=[MASKED]; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400
BUILT GET /me -> 200 role=Reader identity=[FIXTURE] csrfToken=[MASKED]
BUILT POST /organisations -> 201 verificationStatus=pending_verification
BUILT GET /me/organisations -> 200 memberships=1
BUILT POST /auth/register -> 202 {"accepted":true}
BUILT POST /auth/verify-email token=[MASKED] -> 204
BUILT POST /auth/login password=[MASKED] -> 200
Set-Cookie press_session=[MASKED]; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400
BUILT second user GET /organisations/:id -> 404 {"code":"not_found","message":"Resource unavailable","requestId":"369d12df-0281-4272-a07e-76cf1518c50f"}
BUILT staff fixture without MFA assurance POST /admin/organisations/:id/verify -> 403
BUILT staff with TEST-INSERTED assurance POST /admin/organisations/:id/verify -> 201 (MFA flow blocked)
BUILT DB up GET /health -> 200 {"status":"ok"}
BUILT DB up GET /health/ready -> 200 {"status":"ok"}
BUILT DB unavailable GET /health -> 200 {"status":"ok"}
BUILT DB unavailable GET /health/ready -> 503 {"status":"degraded"}
BUILT DB up GET /health -> 200 {"status":"ok"}
BUILT DB up GET /health/ready -> 200 {"status":"ok"}
Set-Cookie press_session=[MASKED]; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400
Set-Cookie press_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0
```

Staff test-inserted assurance is **not an MFA completion claim**. Reader session remains available, so staff login is not yet an enrolment-only restricted session. No cryptographic MFA/code/backup/recovery test is claimed.

Upgrade output after the accepted previous schema (202612090004), from the real migration engine:

```text
Applying migration `202612090005_permission_boundary`
Applying migration `202612090006_publisher_activation`
Applying migration `202612090007_organisation_team`
All migrations have been successfully applied.
```

The test checks replay has no pending migrations and the legacy grantor remains null with granted_at equal to the original createdAt. It preserves the verified 2.2a Reader, reference rows and the permanent bootstrap index. No old migration is edited. The pre-existing bootstrap regression from the accepted tip also ran in the disposable database; no new bootstrap implementation or interface was built.

## Dependency audit after

```text
npm.cmd audit --offline --json
"auditReportVersion": 2
"vulnerabilities": {}
"vulnerabilities": { "info": 0, "low": 0, "moderate": 0, "high": 0, "critical": 0, "total": 0 }
"dependencies": { "prod": 253, "dev": 439, "optional": 36, "peer": 3, "peerOptional": 0, "total": 695 }
npm.cmd audit --offline --omit=dev --json
"auditReportVersion": 2
"vulnerabilities": {}
"vulnerabilities": { "info": 0, "low": 0, "moderate": 0, "high": 0, "critical": 0, "total": 0 }
"dependencies": { "prod": 253, "dev": 439, "optional": 36, "peer": 3, "peerOptional": 0, "total": 695 }
```

These are offline outputs with no current feed, **not evidence of zero vulnerabilities or remediation**. A production-scoped before invocation was not run; the before full offline output and historical full/production baseline are recorded above. Fresh before/after npm audit remains blocked by the standing network prohibition. Package manifest/lock diff against 74ba308 is empty. No packages installed or changed. Historical findings remain unresolved, not superseded by empty offline results.

## Secret search

The local search enumerates tracked plus non-ignored files using git ls-files and omits matched values from output. Initial sandbox run could not spawn git (EPERM); escalation rerun succeeded:

```text
node test/scan-secrets.cjs
Tracked + non-ignored text files scanned: 180
Credential-like literal findings: 0
Scope: private keys, provider credentials, credentialed URLs and literal auth/password/token/factor assignments; not proof of absence of every possible secret.
```

Auth and smoke tests independently check dynamic fixture emails/passwords/tokens/cookies/CSRF/auth secrets and factor/backup canaries do not appear in logs; audit contains no such material. No real credentials or persistent raw fixture secrets were created. No TOTP secret or backup code is generated/stored by the application.

## Scope and remaining blockers

All new work is backend/ and docs/ only. No frontend, docs/wireframes, .idea, protected branch, remote ref or tag was changed. git diff --check passes; package/lock and forbidden-path diff against 74ba308 is empty. Three local increment commits cover permissions, publisher activation and the partial team increment. PR 2.3 is not started. Final git graph/stat/status are also reported in chat after the final local commit.

Consolidated stop-once blockers: unavailable V3_1 PDF prevents comparison; invitation lifetime prevents issuance/reissue/MailPort delivery; selected identity layer lacks TOTP/backup-code support so Task 4 stops; standing network rule prevents fresh online audits and upstream-page checks. No pending owner answer was inferred. All independent client/team/schema/check work above was completed. Four staff decisions, evidence policy and invitation lifetime remain open; reopening/reverification and ownership transfer are not implemented. Production/retention/legal/deployment gates remain unchanged.

## Closeout source and audit recheck — 2026-12-09 UTC

Earlier network prohibitions above describe the prior run. The new standing rule permits registry and official-documentation access. Re-read [Nest metadata/reflection](https://docs.nestjs.com/fundamentals/execution-context) and [global guards](https://docs.nestjs.com/guards), and [node-postgres transactions](https://node-postgres.com/features/transactions): metadata override order/global DI guards and using a single client for a transaction are now online-verified general API claims. The [Prisma transactions page](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) was attempted but unavailable through the documentation tool, so its fresh online verification remains unverified. Generated transaction types and actual rollback tests remain local evidence. No library version behaviour is inferred beyond tested pins. The existing offline audit outputs remain non-evidence; real online counts and the new continuation are in docs/32. Exact-pin future/hosted behaviours not exercised remain unverified.
