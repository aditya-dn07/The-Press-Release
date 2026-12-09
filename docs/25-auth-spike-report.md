# Better Auth spike · STOP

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
