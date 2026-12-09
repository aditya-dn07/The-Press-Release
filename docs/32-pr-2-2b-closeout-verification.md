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


## Task 3 — MFA verification

Pre-commit full run (routine generator/routes omitted):

```text
npm.cmd run typecheck
Generated Prisma Client (7.10.1); tsc --noEmit [exit 0]
npm.cmd run lint
eslint . --max-warnings 0 [exit 0; 0 errors, 0 warnings]
npm.cmd run build
prisma generate && nest build [exit 0]
npm.cmd test
Test Suites: 5 passed, 5 total
Tests:       76 passed, 76 total
npm.cmd run test:e2e
Test Suites: 3 passed, 3 total
Tests:       43 passed, 43 total
```

The tests include RFC vectors, authenticated encryption/AAD/tamper checks, real enrolment, wrong/replayed/expired TOTP, ten concurrent backup attempts from distinct sessions with exactly one success, single-use replay, whole-set regeneration, pending timeout, password-only replacement denial at both endpoints, password-reset non-bypass, current-role/Reader restrictions, first-bootstrap MFA gating, token rotation and old-token rejection. Current role revocation and new-grant assurance timing are checked. Real production startup without the MFA key exits 1; registered-route inspection finds exactly four MFA POST routes and no disable/reset/recovery. Origin/CSRF tests cover all four. Two API instances share the DB user counter; separate user/IP thresholds trigger. Secret/URI/code/backup/session/key canaries are absent from captured app logs and audit. Audit fault tests roll back begin, confirm, credential replacement, replay step, backup use/regeneration and session elevation.

An initial pre-commit MFA run found SQLSTATE 23514 on auth_session_mfa_time during rotation. DB default microseconds could exceed the millisecond JS assurance instant. The fix binds new-session creation and assurance to one explicit instant; existing SQL bounds remain. The full rerun above passed. Temporary redacted diagnostics were removed. No bootstrap implementation was changed.

## Migrations and built API — actual output

The initial two-migration block is upgrade from the exact b3a15d2 migration set (through 202612090007). The subsequent full block is an empty disposable database plus second no-op deploy. Foundation tests also start dist/main.js; smoke imports compiled application modules and captures MailPort over local IPC. Staff roles are fixtures, assurance uses the real endpoints. Database outage affects only the randomly named disposable database, restored in finally.

```text
Applying migration `202612090008_invitation_issuance`
Applying migration `202612090009_staff_mfa`
All migrations have been successfully applied.
Set-Cookie press_session=[MASKED]; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400
Set-Cookie press_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0
Applying migration `202612070001_reference_data`
Applying migration `202612090002_auth_core`
Applying migration `202612090003_organisation_membership`
Applying migration `202612090004_first_admin_bootstrap`
Applying migration `202612090005_permission_boundary`
Applying migration `202612090006_publisher_activation`
Applying migration `202612090007_organisation_team`
Applying migration `202612090008_invitation_issuance`
Applying migration `202612090009_staff_mfa`
All migrations have been successfully applied.
No pending migrations to apply.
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
BUILT second user GET /organisations/:id -> 404 {"code":"not_found","message":"Resource unavailable","requestId":"adfca3b1-c88a-4814-954c-42bc1648afc9"}
BUILT POST /organisations/:id/invitations -> 202 {"accepted":true}
BUILT POST /organisations/:id/invitations/accept token=[MASKED] -> 204
BUILT staff fixture password login -> 200; GET /me restricted=true
BUILT staff fixture without MFA assurance POST /admin/organisations/:id/verify -> 403
BUILT POST /auth/mfa/enrol/begin -> 200 otpauthUri=[MASKED]
BUILT POST /auth/mfa/enrol/confirm code=[MASKED] -> 200 backupCodes=[MASKED]
BUILT POST /auth/mfa/verify code=[MASKED] -> 200; new token, old token -> 401
BUILT MFA-assured POST /admin/organisations/:id/verify -> 201
BUILT POST /auth/mfa/verify wrong code=[MASKED] -> 401
BUILT POST /auth/mfa/verify backupCode=[MASKED] -> 200
BUILT POST /auth/mfa/verify reused backupCode=[MASKED] -> 401
BUILT DB up GET /health -> 200 {"status":"ok"}
BUILT DB up GET /health/ready -> 200 {"status":"ok"}
BUILT DB unavailable GET /health -> 200 {"status":"ok"}
BUILT DB unavailable GET /health/ready -> 503 {"status":"degraded"}
BUILT DB up GET /health -> 200 {"status":"ok"}
BUILT DB up GET /health/ready -> 200 {"status":"ok"}
```

## Final online dependency comparison

```text
npm.cmd audit --offline=false --prefer-online --registry=https://registry.npmjs.org --json --loglevel=http
npm http fetch POST 200 https://registry.npmjs.org/-/npm/v1/security/advisories/bulk 390ms
full before={"info":0,"low":1,"moderate":18,"high":3,"critical":0,"total":22}
full after={"info":0,"low":1,"moderate":18,"high":3,"critical":0,"total":22}
npm.cmd audit --offline=false --prefer-online --omit=dev --registry=https://registry.npmjs.org --json --loglevel=http
npm http fetch POST 200 https://registry.npmjs.org/-/npm/v1/security/advisories/bulk 653ms
production before={"info":0,"low":0,"moderate":0,"high":3,"critical":0,"total":3}
production after={"info":0,"low":0,"moderate":0,"high":3,"critical":0,"total":3}
{"full":"unchanged","production":"unchanged"}
```

The last object compares package severities and underlying advisory IDs, not counts alone. Exact public metadata comparison: docs/32-audit-comparison.json. Only otpauth 9.6.0 and @noble/hashes 2.4.0 were added, prod dependency rows 253→255/total 695→697; existing lock entries unchanged. No override/resolution/audit fix or framework major change. Historical high findings remain unresolved. Registry inventory check upgraded all 25 distinct historical licence/date rows (docs/32-registry-recheck.json). Prisma transactions documentation remained unavailable after both documentation-tool and direct official GET attempts; fresh upstream verification remains unverified, with local types/real transaction tests providing implementation evidence.


## Post-commit exit checks

Review commit 76688c9: post-commit typecheck/lint/build exit 0, 48 unit/30 e2e passed. Invitation commit 5e4d5e7: post-commit typecheck/lint/build exit 0, 52 unit/33 e2e passed. MFA commit a69daca: the complete post-commit sequence below passed. A final documentation-only commit records these observed results; no code changes follow them. Node v24.18.0 / npm 11.16.0 were read from the actual executables.

```text
npm.cmd run typecheck
Generated Prisma Client (7.10.1); tsc --noEmit [exit 0]
npm.cmd run lint
eslint . --max-warnings 0 [exit 0; 0 errors, 0 warnings]
npm.cmd run build
prisma generate && nest build [exit 0]
npm.cmd test
Test Suites: 5 passed, 5 total
Tests:       76 passed, 76 total
npm.cmd run test:e2e
Test Suites: 3 passed, 3 total
Tests:       43 passed, 43 total
node test/scan-secrets.cjs
Tracked + non-ignored text files scanned: 192
Credential-like literal findings: 0
Scope: private keys, provider credentials, credentialed URLs and literal auth/password/token/factor assignments; not proof of absence of every possible secret.
```

The scanner now also covers MFA_ENCRYPTION_KEY, totpSecret and literal otpauth secrets. Runtime canary checks independently cover actual generated material in application logs/audit. A fresh local password sample (no raw password/hash/salt emitted) printed:

```json
{"algorithm":"argon2id","version":"v=19","parameters":"m=19456,t=2,p=1","saltBytes":16,"verifierBytes":32}
```

## Scope and local history

The following commands produced no output (except the documentation-only result recording currently in progress):

```text
git diff 74ba308 b3a15d2 -- backend/package.json backend/package-lock.json
[no output: baseline manifests unchanged]
git diff b3a15d2..HEAD -- frontend docs/wireframes .idea
[no output]
git diff b3a15d2..HEAD -- backend/src/staff/bootstrap-first-admin.ts
[no output]
git status --porcelain=v1 [at a69daca, before final doc recording]
[no output]
```

Changed files at the completed code commits (final documentation recording updates existing files only):

```text
M	backend/.env.example
M	backend/package-lock.json
M	backend/package.json
A	backend/prisma/migrations/202612090008_invitation_issuance/migration.sql
A	backend/prisma/migrations/202612090009_staff_mfa/migration.sql
M	backend/prisma/schema.prisma
M	backend/src/app.module.ts
M	backend/src/auth/auth.controller.ts
M	backend/src/auth/http-security.ts
M	backend/src/auth/identity.service.ts
M	backend/src/auth/mail.ts
A	backend/src/auth/mfa-crypto.ts
A	backend/src/auth/mfa-options.ts
A	backend/src/auth/mfa.controller.ts
A	backend/src/auth/mfa.service.ts
M	backend/src/auth/settings.ts
M	backend/src/organisations/team.controller.ts
M	backend/src/organisations/team.service.ts
M	backend/src/permissions/permission.guard.ts
M	backend/src/permissions/permission.service.ts
M	backend/test/auth-settings.spec.cjs
M	backend/test/auth.e2e.cjs
M	backend/test/foundation.e2e.cjs
A	backend/test/mfa-crypto.spec.cjs
M	backend/test/publisher-smoke.e2e.cjs
M	backend/test/scan-secrets.cjs
M	docs/00a-spec-v3-delta.md
M	docs/02-decision-log.md
M	docs/05-implementation-plan.md
M	docs/12-data-model.md
M	docs/13-permission-matrix.md
M	docs/14-privacy-data-map.md
M	docs/15-environments-and-ops.md
M	docs/17-api-conventions.md
M	docs/25-auth-spike-report.md
M	docs/28-pr-2-2b-scope-and-decisions.md
M	docs/29-pr-2-2b-verification.md
A	docs/30-identity-and-bootstrap-review.md
A	docs/31-mfa-design.md
A	docs/32-audit-comparison.json
A	docs/32-pr-2-2b-closeout-verification.md
A	docs/32-registry-recheck.json
M	docs/adr/ADR-002-authentication.md
```

Actual local history before the final documentation-only commit:

```text
git log --oneline --graph -10
* a69daca feat: enrol and verify staff MFA with restricted session rotation
* 5e4d5e7 feat: issue and manage organisation Contributor invitations
* 76688c9 docs: review identity and characterize ten-way bootstrap race
* b3a15d2 feat: enforce organisation team acceptance and owner controls
* 95e73e4 feat: activate pending publishers and audit organisation verification
* fc14003 feat: enforce database-backed permissions and organisation scope
* 74ba308 feat: bootstrap the first Administrator once with transactional audit
* a7df306 feat: start PR 2.2b with session-scoped organisation memberships
* 3198029 docs: reconcile reader auth and scope PR 2.2b
* 6ab99d8 feat: add transactional reader authentication in NestJS
```

No new branch, remote/ref/tag operation, merge, cloud account, platform PR, frontend edit or PR 2.3 work. Docker permission escalation and local Git index access were authorised sandbox retries, not UAC bypass. Unauthenticated network access was limited to npm and official documentation; no repository source or credentials were uploaded.

## Consolidated blockers, decisions and limitations

* V3_1 comparison: not run: files not available. Both supplied paths are placeholders.
* Prisma transaction documentation: official tool and direct GET unavailable; fresh upstream verification remains unverified. Historical unrun browser/SSR/hosted/candidate behaviours and inaccessible GitHub source/advisory claims remain unverified. These do not block the locally tested backend increments.
* Five owner decisions remain open exactly as in docs/28: staff authority/title mapping; single-operator approvals; recovery proof/reviewers; fresh-MFA actions/window; verification evidence/reopening. A/B remain Provisionally approved - pending owner confirmation.
* No staff invites/role writes, recovery, MFA disable/reset or recent-MFA rule; no frontend invitation page, external sender, rotation tooling, release workflow or PR 2.3. Losing device plus codes locks staff out.
* Operational review findings remain: shared password-route throttling/proxy design, named bootstrap operator/witness and key custody/rotation. Existing production dependency highs and the production test-mail gate remain; no hosted release approval.
* Invitation list currently returns the latest 100 rows without pagination. MailPort handoff occurs after commit; no durable delivery/retry promise. Both limits are explicit in docs/15/17; no delivery service or retention policy is invented.
* Proposed technical MFA settings and invitation TTL bounds are documented as proposals/validation, not business policy. The bootstrap approval wording conflict and staff role-title conflict remain flagged.
