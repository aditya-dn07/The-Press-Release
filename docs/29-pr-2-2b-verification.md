# PR 2.2b local verification · 9 December 2026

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
