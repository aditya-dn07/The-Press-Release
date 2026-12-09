# PR 2.2b closeout verification

Checked 2026-12-09 UTC. Local branch codex/pr-2-2b-staff-access, starting b3a15d27e578aa204f33bbb17f54eee0ead90678. Backend/docs only. No remote/cloud account/platform PR/protected-ref operation. UTC data; display default Pacific/Auckland.

## Preconditions

```text
Get-Content AGENTS.md; Get-Content CLAUDE.md
[read; CLAUDE.md includes @AGENTS.md]
git status --porcelain=v1
[no output]
git branch --show-current
codex/pr-2-2b-staff-access
git rev-parse HEAD
b3a15d27e578aa204f33bbb17f54eee0ead90678
docker info [sandbox]
Server:
permission denied while trying to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine
docker info [authorised sandbox escalation]
Server:
 Containers: 3
  Running: 1
 Server Version: 29.9.3
 Operating System: Docker Desktop
```

No startup/WSL/image pull/install/UAC/terms action needed. Next's bundled docs directory is absent; no Next/frontend code changed.

## Task 0 — baseline audit

First commands inherited npm offline=true and returned empty findings: **not online evidence**. Explicit offline=false inside sandbox failed ECONNREFUSED 127.0.0.1:9. Authorised escalation returned registry HTTP 200. No credentials supplied.

```text
npm.cmd audit --offline=false --prefer-online --registry=https://registry.npmjs.org --json --loglevel=http
npm http fetch POST 200 https://registry.npmjs.org/-/npm/v1/security/advisories/bulk
vulnerabilities: info 0, low 1, moderate 18, high 3, critical 0, total 22
dependencies: prod 253, dev 439, optional 36, peer 3, peerOptional 0, total 695
npm.cmd audit --offline=false --prefer-online --omit=dev --registry=https://registry.npmjs.org --json --loglevel=http
npm http fetch POST 200 https://registry.npmjs.org/-/npm/v1/security/advisories/bulk
vulnerabilities: info 0, low 0, moderate 0, high 3, critical 0, total 3
frontend information-only online audit:
vulnerabilities: info 0, low 1, moderate 0, high 0, critical 0, total 1
```

Historical baseline delta: zero by severity in both backend scopes. Production rows remain effect → @prisma/config → prisma, underlying registry advisory GHSA-7589-6fvf-x4pw. Advisory GitHub URLs returned by npm are identifiers only and were not opened. No remediation/override/resolution/version changes. Frontend untouched.

## Task 0 — sources and PDFs

Rechecks and limits appended in docs/25,28,29. Current docs cannot prove historical browser/hosted/untested runtime behaviour. Decision C has literal placeholders, not two existing PDF paths: **not run: files not available**. No equality claim; see docs/00a.

## Task 1 — identity/bootstrap

Report: docs/30. Production unchanged. Actual command output, with routine generation/routes omitted:

```text
npm.cmd run typecheck
Generated Prisma Client (7.10.1)
tsc --noEmit [exit 0]
npm.cmd run lint
eslint . --max-warnings 0 [exit 0; 0 errors, 0 warnings]
npm.cmd run build
prisma generate && nest build [exit 0]
npm.cmd test
Test Suites: 4 passed, 4 total
Tests:       48 passed, 48 total
npm.cmd run test:e2e
Bootstrap audit fault: 0 assignments, 0 events, original session 200. Concurrent CLI: 10 waiting, 1 winner, 9 refusals, 1 Administrator pending MFA, 1 audit event. Retry after revocation, suspension and assignment deletion: refused.
Test Suites: 3 passed, 3 total
Tests:       30 passed, 30 total
```

## Task 2 — invitation issuance checks

```text
npm.cmd run typecheck
Generated Prisma Client (7.10.1); tsc --noEmit [exit 0]
npm.cmd run lint
eslint . --max-warnings 0 [exit 0; 0 errors, 0 warnings]
npm.cmd run build
prisma generate && nest build [exit 0]
npm.cmd test
Test Suites: 4 passed, 4 total
Tests:       52 passed, 52 total
npm.cmd run test:e2e
Test Suites: 3 passed, 3 total
Tests:       33 passed, 33 total
```

Tests exercise real issuance/fragment delivery, 120-second configured TTL and seven-day default, reissue old-token rejection, ten-way consumption, absent/account uniform response, cross-tenant issue/list/revoke, Contributor denial, only-Contributor role validation, partial index, concurrent duplicate issuance, independent organisation budgets and audit rollback of issue/reissue/revoke. Log-hygiene canary now includes real invitation email/token. Migration upgrade explicitly applies all b3a15d2 migrations before new migrations; empty deploy and second no-op deploy also pass.

Task 1 post-commit rerun: 48 unit/30 e2e passed; typecheck/lint/build exited 0. A preliminary overlapping build/test run caused the smoke child to exit while build output was being regenerated; the serialized unchanged rerun passed. No production defect or rollback was inferred from that harness interference. A temporary registry script was removed after lint correctly included it; final task lint is clean.
