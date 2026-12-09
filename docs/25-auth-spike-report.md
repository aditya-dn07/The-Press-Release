# Better Auth spike · STOP

**Historical candidate evidence.** Both Better Auth spike outcomes are closed. The owner selected the thin NestJS fallback. Its separate implementation and PostgreSQL rollback proof are recorded in [PR 2.2a verification](26-pr-2-2a-verification.md).

9 December 2026. Mandatory gate E failed for email verification. B, F and K also lack the required PostgreSQL evidence. No production auth dependencies, endpoint, schema, migration or guard were added. A fresh checkout used Node 24.18.0, Nest 12.4.0, Prisma client/CLI 7.10.1 and better-auth 1.7.28. The only database used for identity in the experiment was the library's memory adapter. Nest ran the compiled existing AppModule; a throwaway /me controller exercised the guard. Requests used a synthetic account, random process-local secrets and in-process MailPort capture. See [command transcripts](26-pr-2-2a-verification.md).

| Gate | Result | Evidence and limit |
|---|---|---|
| A · Mount | PASS | Mounted the library's Node handler on the Nest Express instance at /auth/*rest with Nest bodyParser disabled initially; added the JSON parser after the handler. Signup/login POST bodies worked, /health returned 200, readiness with DB down returned 503. Used the official Express handler directly; no community Nest adapter dependency. |
| B · Prisma | BLOCKED | Created the adapter factory with the repo-generated client and PostgreSQL provider. Existing region delegate present. The adapter resolves Prisma model delegates and fields; modelName and fields map library entities to Prisma names, with Prisma @map/@@map for physical SQL names. Need user, account/credential, session and verification models. Keep required boolean emailVerified consistent with our timestamp; define an atomic mapping or adapt the schema. The 2.1 client alone has no auth delegates. CRUD, UTC mapping, case folding and transactional consumption against migrated Postgres are unverified. |
| C · Cookies | PASS for configuration | Two real login responses showed configurable prefix, Secure/non-Secure, HttpOnly, SameSite=Strict, Path=/, Domain=localhost and Max-Age=1800. Options came from the spike, not implemented env vars. For real localhost prefer omitting Domain. The probe explicitly forwarded the masked session cookie on subsequent Node requests; browser acceptance, private SSR and production domain policy remain unverified. |
| D · Hashing | Confirmed in official docs | Default scrypt. Retaining it reduces custom integration but needs explicit owner acceptance, configuration review and operational benchmarks. Argon2id aligns with the earlier ADR recommendation but requires reviewed hash/verify callbacks, vetted dependency, cost benchmarking and a rehash/migration plan. Spec §11B gives an example rather than a mandatory algorithm. No hash policy chosen. |
| E · Tokens and MailPort | FAIL | Both links arrived through our injected send callbacks. Expired verification 401, expired reset 400; first reset 200 and replay 400. With callbackURL removed, first verification 200 and repeat 200. Installed verify-email route returns success for an already verified user. This is an idempotent result; it does not demonstrate the required one-use rejection or a second privileged action. No auto-session on verification. Require a reviewed, atomically consumed server-side challenge and exclusive endpoint path, then rerun expiry, sequential and concurrent tests. |
| F · Session lifecycle | PARTIAL / BLOCKED | Listed two sessions, revoked the second and saw its /me return 401. With revokeSessionsOnPasswordReset enabled, reset invalidated the remaining session. Memory test proves the HTTP sequence only. Suspension was a deny switch in our guard, not a database status update. Denial of fresh login and immediate revocation via a persisted suspension remain unverified. |
| G · TOTP and recovery | Documented | Official two-factor plugin supports TOTP and backup codes. Staff-only enrolment, factor recovery and protected route enforcement still require application policy. No plugin mounted and no staff flow exercised. |
| H · Origin and CSRF | PASS for tested write | Credentialed localhost Origin was reflected; denied origin returned no allow-origin header. Cookie-authenticated sign-out from the denied Origin returned 403. Nest/browser writes must independently require an exact trusted Origin and session-bound CSRF controls per ADR-006. Test missing Origin and non-browser clients before sign-off. CORS response headers alone cannot enforce writes. |
| I · Throttle | PASS in one process | Explicit memory rule on list-sessions returned 429 after two allowed calls in the window. Official options include memory, database and secondary/custom storage. Memory counters reset on restart and are independent across replicas. No Redis or shared-limit guarantee. |
| J · Hooks | PARTIAL | databaseHooks.session.create.after fired on successful sign-ins. Use request hooks for denials and reset requests, before-session checks for account status, durable writes for security events; fail closed where required. Hook execution alone does not establish transactionally complete audit or log hygiene. |
| K · Nest authority | PARTIAL / BLOCKED | Global Nest guard resolved library sessions for /me: anonymous 401, valid 200, deny switch 401. Public health remained available. Production design reloads active, verified user and later memberships/grants from OUR database each request, independent of posted IDs or cached roles. Raw Express mounts bypass Nest guards; use a narrow guarded Nest-facing facade and prevent direct alternate access to restricted library endpoints. Persisted status/permissions and the complete deny-by-default boundary remain unverified. |
| L · Dependency delta | PASS for audit delta | 19 new entries, all MIT per lockfile. Full audit stayed 1 low, 18 moderate, 3 high; omit-dev stayed 3 high. No differences in package/severity/underlying advisory IDs. No forced changes or overrides. Existing high findings remain tracked in doc 22. |
| M · Maintenance | Active; production suitability conditional | Releases 1.7.26–1.7.30 appeared 18 Nov–7 Dec. Public security advisories include prior OAuth and plugin findings, including GHSA-9hm7-xhfp-cx58. The public list does not prove absence of undisclosed issues. No new advisory appeared in this candidate's live audit. Check release/advisory feeds and all transitive patches again before selection. Production gate remains closed. |

## Package inventory

Publication dates are UTC from the public npm registry, checked 9 December. Age is completed days at the check. 1.7.28 was the latest stable candidate at least two weeks old. Its ranges resolved three newer cryptographic dependencies; acceptance requires a separate review. The additional adapters are dependencies of the package; only memory was used for auth storage and the Prisma factory was inspected.

| Package | Version | Licence | Published | Days |
|---|---|---|---|---:|
| @better-auth/core | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/drizzle-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/kysely-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/memory-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/mongo-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/prisma-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/telemetry | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/utils | 0.5.1 | MIT | 2026-10-24 | 45 |
| @better-fetch/fetch | 1.3.3 | MIT | 2026-10-24 | 45 |
| @noble/ciphers | 2.5.0 | MIT | 2026-12-08 | 0 |
| @noble/hashes | 2.5.0 | MIT | 2026-12-06 | 2 |
| better-auth | 1.7.28 | MIT | 2026-11-24 | 14 |
| better-call | 1.4.6 | MIT | 2026-11-18 | 20 |
| jose | 6.3.1 | MIT | 2026-12-08 | 0 |
| kysely | 0.29.9 | MIT | 2026-11-12 | 26 |
| nanostores | 1.5.5 | MIT | 2026-10-06 | 63 |
| rou3 | 0.9.2 | MIT | 2026-08-11 | 119 |
| set-cookie-parser | 3.2.3 | MIT | 2026-11-16 | 22 |
| zod | 4.6.7 | MIT | 2026-10-12 | 57 |

## Retry or change direction

First choice: rerun with disposable Compose PostgreSQL and a designed single-use verification mechanism; demonstrate atomic consumption including concurrent requests, revoked/expired/suspended sessions and durable audit. Confirm whether returning generic success on a consumed link is acceptable only after proving there is no second consumption or side effect. Do not relax the current acceptance test without owner approval.

**Auth0** can manage credentials, verification and staff factors. Nest must still own its session, verification policy, status/permission checks and revocation. Validate replay semantics, tenant region, recovery and cost; a hosted integration is a separate approved task. **Thin custom layer** increases ownership of token consumption, session rotation, CSRF, throttling, audit and secure recovery. Use established password and random-token primitives; require independent review and the same tests. Neither fallback is selected.

Official references checked 9 December 2026: [Nest integration](https://better-auth.com/docs/integrations/nestjs), [Express handler and parser ordering](https://better-auth.com/docs/integrations/express), [Prisma adapter](https://better-auth.com/docs/adapters/prisma), [model and field mapping](https://better-auth.com/docs/concepts/database), [cookie configuration](https://better-auth.com/docs/reference/options), [hashing and Origin controls](https://better-auth.com/docs/reference/security), [email/password](https://better-auth.com/docs/authentication/email-password), [session controls](https://better-auth.com/docs/concepts/session-management), [TOTP and recovery](https://better-auth.com/docs/plugins/2fa), [limits](https://better-auth.com/docs/concepts/rate-limit), [hooks](https://better-auth.com/docs/concepts/hooks), [releases](https://github.com/better-auth/better-auth/releases), [published advisories](https://github.com/better-auth/better-auth/security/advisories), [npm release metadata](https://registry.npmjs.org/better-auth). Other package dates use the same registry URL with the URL-encoded package name. Runtime behaviour above refers to the tested pin.

## Spike v2 · STOP · 9 December 2026

**Mandatory gate J failed.** A successful login normally wrote a session and its audit event. When a test constraint rejected just the login event, the HTTP handler returned 500 with zero Set-Cookie headers, yet the PostgreSQL session count increased by one. This proves a committed state change without its required event. No session token was observed reaching the requester on that failure. The conclusion applies to this integration of Better Auth 1.7.28, transaction-enabled Prisma adapter and session.create.after hook. It is not a claim about every possible integration. The authorized retest is complete. No production code or migration was advanced.

| Row | Verdict | Observed evidence and limits |
|---|---|---|
| B · Prisma | PASS | Generated client 7.10.1 and Nest 12.4.0 on Node 24.18.0. Real user/account/session rows inserted; sessions read, challenge and user rows updated, revoked sessions deleted. Prisma delegates use the library's field names and @@map for auth_user, credential, auth_session and auth_verification. The application adds auth_challenge, emailVerifiedAt, status and audit_event. The library boolean and our UTC timestamp are updated together. Our forward-only Prisma migration, including custom SQL, applied from empty and over seeded 2.1 data. A second deploy applied nothing. No library schema push. |
| E · Strict consumption | PASS in the spike | Test mail produced a frontend URL with an opaque token in the fragment. Only a Nest POST exchanged it; the native verification GET returned 404 and left the challenge usable. Both verification and reset had one success under 10 concurrent requests, nine rejects, one event and zero cookies. Sequential replay, expiry and persisted suspension rejected both purposes. Subsequent replay left the captured user, credential and session rows unchanged. |
| F · Sessions and suspension | Functional denial demonstrated; error mapping needs repair | Two sessions listed, owner revocation returned 200, revoked session returned 401. After a persisted suspension, an existing session got 401 on its next request. A fresh login was denied with 500 from the library boundary; a production facade needs a safe intentional authentication error. Reset left zero sessions; the old cookie got 401. |
| J · Durable audit | **FAIL** | Three normal successful sign-ins had persisted hook events. UPDATE, DELETE and TRUNCATE were rejected by statement-level triggers. A DB constraint rejected the login event during the after-hook. The response failed, but the new session survived. Adapter transaction support did not bind this hook write and session insertion in one rollback boundary. |
| K · Nest authority | PASS for Reader scope | Global guard permits explicitly designated public handlers, resolves the library session, queries our user row for current status and verification, and derives the subject from that row. Anonymous /me got 401, verified /me got 200, then the same session got 401 after suspension. Only selected Nest endpoints forward to library handlers. Staff/organisation permissions remain deferred. |
| D · Hash | Argon2id used | The installed Node implementation of @better-auth/utils/password used scrypt N=16384, r=16, p=1, dkLen=64 and 16 random salt bytes. This is outside OWASP's listed profiles; at N=16384 it lists r=8,p=5. We did not assume equivalence. Pinned argon2@0.45.2 and supplied both callbacks to Better Auth. Stored verifier identified Argon2id v=19, m=19456 KiB, t=2, p=1. Three local hash/verify pairs took 19/19, 17/17 and 18/17 ms. These are local samples, not capacity measurements. |
| L · Dependency impact | PASS for audit delta | 25 new resolved package entries, 19 from the original candidate and six more with Argon2. Licences and dates below. Full audit stayed 1 low, 18 moderate, 3 high, 0 critical. Production stayed 3 high. No dependency changes retained. |
| A/C/H/I · HTTP boundary | Mount, cookies, Origin and throttle exercised | Selected library endpoints called through Nest, no catch-all native router. Default local session cookie masked in transcript. CORS allowed the exact localhost web origin and omitted it for the rejected port. Foreign-Origin cookie mutation returned 403. Protected session listing reached 429. Counters remain per process. No frontend page, proxy, browser HTTPS or hosted topology was implemented. |

**Transaction tested for challenges.** Store a SHA-256 digest of a high-entropy random token with purpose and expiry. Lock the subject row, require active status, then update the matching unconsumed, unexpired challenge with RETURNING. In that same transaction, set both verification fields or replace the password verifier and delete the user's sessions, then append the purpose-specific event. Rejections issue no cookie. This proved a viable transaction design for challenges; the separate library session after-hook failed the equivalent guarantee for login.

One harness run reached the login rate limit before all independent checks had completed. A fresh synthetic fixture in the same retest used an explicit login-test budget while session-list throttling stayed active. The measured audit failure occurred on the completed run. No third integration or corrective spike was attempted. The proposed fallback is in [the owner brief](27-auth-fallback-brief.md). [Full command evidence](26-pr-2-2a-verification.md).

### V2 package inventory

Days are completed days at the review date. MIT is the installed lockfile licence for every new entry. @noble/ciphers, @noble/hashes and jose were under two weeks old. Review before production even if the audit count is unchanged.

| Package | Version | Licence | Published UTC | Days |
|---|---|---|---|---:|
| @better-auth/core | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/drizzle-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/kysely-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/memory-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/mongo-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/prisma-adapter | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/telemetry | 1.7.28 | MIT | 2026-11-24 | 14 |
| @better-auth/utils | 0.5.1 | MIT | 2026-10-24 | 45 |
| @better-fetch/fetch | 1.3.3 | MIT | 2026-10-24 | 45 |
| @epic-web/invariant | 1.0.0 | MIT | 2023-12-14 | 1091 |
| @noble/ciphers | 2.5.0 | MIT | 2026-12-08 | 0 |
| @noble/hashes | 2.5.0 | MIT | 2026-12-06 | 2 |
| @phc/format | 1.0.0 | MIT | 2020-07-03 | 2349 |
| argon2 | 0.45.2 | MIT | 2026-11-03 | 36 |
| node-addon-api | 8.9.2 | MIT | 2026-08-12 | 118 |
| better-auth | 1.7.28 | MIT | 2026-11-24 | 14 |
| better-call | 1.4.6 | MIT | 2026-11-18 | 20 |
| cross-env | 10.1.0 | MIT | 2025-09-29 | 435 |
| jose | 6.3.1 | MIT | 2026-12-08 | 0 |
| kysely | 0.29.9 | MIT | 2026-11-12 | 26 |
| nanostores | 1.5.5 | MIT | 2026-10-06 | 63 |
| node-gyp-build | 4.8.4 | MIT | 2024-11-19 | 749 |
| rou3 | 0.9.2 | MIT | 2026-08-11 | 119 |
| set-cookie-parser | 3.2.3 | MIT | 2026-11-16 | 22 |
| zod | 4.6.7 | MIT | 2026-10-12 | 57 |

Official references checked 9 December 2026: [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [node-argon2](https://github.com/ranisalt/node-argon2), [argon2 release metadata](https://registry.npmjs.org/argon2/0.45.2), [Better Auth security](https://better-auth.com/docs/reference/security), [Prisma adapter](https://better-auth.com/docs/adapters/prisma), [hooks](https://better-auth.com/docs/concepts/hooks), [database](https://better-auth.com/docs/concepts/database), [options](https://better-auth.com/docs/reference/options). Version dates from the public npm registry for each named package. The first age lookup for a nested lock entry used its directory rather than package name and returned an error; the repeated lookup using node-addon-api succeeded.

## Closeout source recheck — 2026-12-09 UTC

The standing rule now allows unauthenticated official documentation GETs. Re-read official [Prisma adapter](https://better-auth.com/docs/adapters/prisma), [database/model mapping](https://better-auth.com/docs/concepts/database), [options/cookies](https://better-auth.com/docs/reference/options), [security/default scrypt and configurable hash callbacks](https://better-auth.com/docs/reference/security), [session management](https://better-auth.com/docs/concepts/session-management), [TOTP/backup-code plugin](https://better-auth.com/docs/plugins/2fa), [rate-limit storage options](https://better-auth.com/docs/concepts/rate-limit), [hooks](https://better-auth.com/docs/concepts/hooks) and [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html). These upgrade the general documented feature claims, not historical exact-pin runtime evidence. Current adapter docs explicitly require attention to Prisma major compatibility; no upgrade is made.

Still unverified: first-spike PostgreSQL CRUD/atomic mapping, browser cookie acceptance/private SSR/production domains, first-spike persisted suspension and complete authority boundary. Current pages cannot substitute for those unrun historical tests. Exact installed scrypt parameters, hook transaction binding and spike audit delta remain historical local evidence rather than independently verified source guarantees. Upstream GitHub releases, advisory pages and node-argon2 source were not accessed under the standing rule; maintenance/security claims based on those sources are not freshly verified. Current registry audit is separately recorded in docs/32 and does not prove absence of undisclosed vulnerabilities. Hosted Auth0 terms/regions/prices are unverified and irrelevant to this selected thin identity layer.

## Registry inventory recheck — 2026-12-09 UTC

All 25 distinct package/version inventory rows were rechecked with unauthenticated registry GETs: licences and published dates matched the recorded MIT/date entries. Public metadata, exact URLs and check date are in docs/32-registry-recheck.json. No package behaviour or undisclosed-security guarantee follows from matching metadata. Also re-read official Nest integration, Express parser ordering and email/password pages; community Nest integration and handler/body-parser ordering are online-verified general claims. Exact earlier runtime assertions retain their original experimental limits.
