# Identity and first-Administrator review

Checked 2026-12-09 UTC against b3a15d2 and bootstrap commit 74ba308. Report only: no production identity/bootstrap code changed in this task. Characterization tests describe existing behaviour.

This remains a baseline report. The separately authorised MFA increment subsequently fixes the restricted-session/real-factor gap identified below; it does not change bootstrap production code or resolve the medium/low operational findings. Its final evidence is in docs/32.

## What 2.2a landed

The identity service is a **custom thin NestJS layer**, not Better Auth or Auth0. Evidence: backend/src/auth/{identity.service,auth.controller,http-security,settings}.ts and package.json. Better Auth's failed spike in docs/25 is historical.

| Area | Actual baseline |
|---|---|
| Password | argon2@0.45.2, Argon2id, memoryCost=19456 KiB, timeCost=2, parallelism=1. PHC verifier in credential.passwordHash. New passwords 12–256 characters. Explicit costs match the current OWASP minimum profile. A fresh local hash with these unchanged options encoded v=19, 16 salt bytes and 32 verifier bytes; only metadata was printed. Those length defaults are not explicit in our code and remain upstream-unverified; this local observation is not a library-version-wide guarantee. No capacity benchmark was run. |
| Session | 32 CSPRNG bytes, base64url; HMAC-SHA-256(`session:` + token) under AUTH_SECRET; unique digest at rest. Separate UUID in audit. Queries active/verified account and expiry each request. Login replaces a supplied same-user previous session; reset/change/suspension invalidate sessions. Cookie only after commit. |
| Cookie | Default press_session; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400. Domain absent by default. Name/path/domain/lifetime/SameSite/Secure configurable. SameSite=None and production require Secure; test mail independently blocks production startup. No separate SESSION_SECRET exists. |
| Origin/CSRF | Exact FRONTEND_URL on every write, including public auth. Credentialed CORS for that origin. Protected writes require timing-safe comparison of HMAC-SHA-256(`csrf:` + cookie) under AUTH_SECRET. Duplicate/malformed cookie rejected; auth/protected responses no-store. |
| Verification/reset | Random 32-byte tokens, purpose-separated keyed digests, 15-minute expiry. Reissue removes unconsumed same-user/purpose challenges. Frontend fragment link, backend POST only. Account lock, conditional unexpired/unconsumed UPDATE, state change and audit share a transaction. Reset invalidates all sessions. |
| Throttle | 120 requests per 60 seconds per socket peer; 10,000-bucket cap; process memory, reset on restart and separate across instances. No account password-failure counter. Forwarded IP headers are not trusted. |
| Mail/audit/errors | In-process test MailPort only. PostgreSQL append-only audit trigger. Safe errors omit exception/input details. Actor/action/object/time and organisation ID where relevant, no email/password/token metadata. |

[OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), checked 2026-12-09, explicitly lists m=19456,t=2,p=1. No production-readiness claim follows from meeting that profile.

## Differences from ADR-002, docs/25 and docs/27

ADR-002's lead correctly selects thin NestJS; its later provisional Better Auth paragraph is a failed historical condition and now explicitly labelled as such. Hash costs, verification, transaction and Origin/CSRF descriptions match. Its recovery/factor-reset risk list is future verification scope, not delivered or authorised staff recovery. Staff grant policy remains open.

Docs/25 describes discarded library handlers, Prisma adapter, default scrypt, session hooks, two-factor plugin and rate limiter. None is the selected production integration. The fallback directly uses Argon2id, app-owned DB sessions/challenges and Nest guards. The historical hook rollback failure is not the fallback login transaction. Documented plugin support never established delivered staff MFA. Historical browser/SSR, first-spike PostgreSQL and hosted tests remain unverified; current documentation cannot prove past untested behaviour.

Docs/27 matches the chosen primitives, generic responses and transaction design. “Recovery” in its responsibility comparison does not mean an implemented staff recovery workflow. Auth0 regions, entitlements and prices remain unverified and do not apply to the selected layer. No provider account was accessed.

## Bootstrap review

CLI only: `npm.cmd run staff:bootstrap -- --user-id <verified-user-uuid>` after build. No HTTP endpoint. Requires NODE_ENV=development/test, strict UUID and loopback PostgreSQL URL with database path and no query/hash. There is no additional enable flag; local DB/operator access is its gate. NODE_ENV=production always refuses. It reads DATABASE_URL (possibly containing DB credentials), not AUTH_SECRET or a bootstrap secret; neither URL nor its credential is logged/stored.

One ReadCommitted transaction takes SHARE ROW EXCLUSIVE on staff_assignment, rejects any existing Administrator or permanent first_admin_bootstrapped event, locks the active verified account, creates administrator/pending_mfa, deletes target sessions and writes audit actor=null/object=target UUID. Reviewed partial unique SQL index permanently limits the bootstrap event to one. Success/refusal/error logs are fixed strings without IDs, emails, passwords or tokens. It creates no account, sets no password and does not verify email; neither password policy nor verification is bypassed.

Actual characterization output:

```text
Bootstrap audit fault: 0 assignments, 0 events, original session 200. Concurrent CLI: 10 waiting, 1 winner, 9 refusals, 1 Administrator pending MFA, 1 audit event. Retry after revocation, suspension and assignment deletion: refused.
```

Winner's prior session returns 401; loser session remains 200. Deletion tested here is deletion of the assignment. The user FK restricts deletion while assigned; even if an operator removes both, the permanent event still closes bootstrap. No production account was altered by these disposable tests. Baseline login still labels the new Administrator Reader and cannot mint assurance.

## Findings

| Severity | Evidence and implication | Recommended fix |
|---|---|---|
| High | Baseline staff password session has Reader capabilities; no real MFA endpoint can mint assurance. Privileged actions correctly deny, but restricted staff sessions are absent. | Complete the separately authorised MFA increment. **Needs owner approval**; current task authorises that increment, this report itself makes no fix. |
| Medium | http-security.ts limits password/auth abuse only by process-local socket-IP buckets. Replicas/restarts split/reset limits. | Approve shared password-route throttling and proxy design before hosted exposure. **Needs owner approval**. MFA counters do not repair password-route limits. |
| Low | No separate bootstrap enable switch, named operator or witness record; audit actor null. Local DB access controls execution. | Approve operator/witness/key-custody procedures and decide whether an enable switch/operator ID is needed. **Needs owner approval**. Production is already inert. |
| Info | Password salt/hash defaults are not explicit; deployment-capacity benchmark absent. | Explicitly document defaults and benchmark on eventual target. **Needs owner approval**. |

No critical problem identified in this local-only review. Production remains intentionally blocked by test mail. No production fix is made by Task 1.

## What docs/28 says

Both a historical **“Recommended defaults approved”** section listing a local single-use bootstrap and a newer continuation accepting 74ba308, forbidding a new bootstrap and preserving the existing one are present. The table leaves named operator/witness/review authority open. It records the implemented default as historically approved while operating authority remains open; we do not decide it. The mixed wording is flagged, not silently resolved.

Task checks: typecheck/lint/build exit 0, lint 0 errors/0 warnings; 48 unit and 30 e2e passed. [Closeout evidence](32-pr-2-2b-closeout-verification.md).
