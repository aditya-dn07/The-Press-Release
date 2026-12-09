# Staff MFA design and library evaluation

Checked 2026-12-09 UTC. Decision B: **Provisionally approved - pending owner confirmation**. Existing thin NestJS identity remains; no third-party identity replacement. This is backend-only. No MFA disable/reset, staff recovery, staff invitation or role grant/revoke endpoint; no recent-MFA window applied anywhere.

## Library evaluation first

One candidate evaluated (the authorised maximum is two): OTPAuth. Exact metadata from unauthenticated [npm registry](https://registry.npmjs.org/otpauth), with [exact release](https://registry.npmjs.org/otpauth/9.6.0), checked 2026-12-09. The README retrieved from this official registry documents TOTP, generate, validate, configurable timestamp/window/afterCounter and otpauth URI serialization. No upstream GitHub repository/release/advisory URL was accessed.

| Criterion | Candidate evidence |
|---|---|
| Pin/licence | otpauth 9.6.0, MIT, exact direct pin. |
| Maintenance/publish age | Published 2026-11-02T14:50:21.286Z, 36 completed days at the check. Registry shows successive 9.5.0/9.5.1/9.5.2/9.6.0 releases during 2026; evidence of ongoing release activity, not a guarantee of future support. |
| Dependency | Exact @noble/hashes 2.4.0, MIT, published 2026-08-27T13:02:42.588Z; official [registry metadata](https://registry.npmjs.org/%40noble%2Fhashes), checked same date. Engine declaration >=20.19.0. |
| Native build | Neither published package has install/postinstall/prepare scripts; pure JS published entry points/types. Installation uses --ignore-scripts; no native build added. |
| Audit qualification | Baseline full 1 low/18 moderate/3 high/0 critical; production 3 high. Candidate must add no high/critical; actual after-install comparison and entry delta are recorded below after execution. |
| RFC qualification | All 18 RFC 6238 Appendix B combinations (SHA-1/256/512 across six times) must match, including validation and URI round trip. Actual test output recorded below after execution. |

Selection is conditional on the vector/audit results, not merely this table. No custom TOTP algorithm is planned. [RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) and [RFC 4226](https://www.rfc-editor.org/rfc/rfc4226) are authoritative standards; checked 2026-12-09. Library API behaviour is checked against the pinned declarations and executed tests, not memory.

## Technical proposals and session boundary

The following values are implementation proposals, not approved operating policy: SHA-1 TOTP, six digits, 30-second period, validation drift at most one adjacent step in each direction, 20 random secret bytes, pending enrolment usable for ten minutes, ten backup codes of 16 independent random bytes each, failed-MFA budget five per user and twenty per socket IP in a five-minute fixed window. Constants live in one MFA options module. RFC 6238 describes 30 seconds as the default and bounded clock drift; accepting a step also stores it and rejects the same or an earlier step. No recent-MFA lifetime is selected.

Every unrevoked staff assignment (including legacy pending_mfa) makes a password-only session restricted. Restricted sessions may call only /me, logout and MFA routes. They receive no Reader or organisation capabilities. Public reading remains anonymous. A live factor challenge rotates to a new opaque session token, deletes the previous session, and records assuranceLevel=mfa and mfa_verified_at in the same transaction as success audit. Staff permissions still require a current unrevoked assignment granted no later than the assurance; revocation denies the next request.

Begin and confirm both require existing MFA assurance when an active factor exists. Restart replaces only pending enrolment. Confirm activates the new factor, replaces backup codes, invalidates other sessions and restricts the confirming session until separate verification; confirmation cannot silently elevate a password-only session. Replacing a factor therefore also invalidates old assurance. Backup-code regeneration requires assured session plus an unused valid current-window TOTP. All routes use existing Origin/CSRF checks. No secret/backup-code getter is exposed.

## Secret and backup storage

MFA_ENCRYPTION_KEY is an independent 32-byte base64url key, validated at startup, required in production (and local runs to avoid ephemeral-key data loss); equality with AUTH_SECRET is rejected. Never reuse the auth/session key. node:crypto AES-256-GCM uses a fresh random 12-byte IV, 16-byte tag, and a v1 prefix. User UUID and credential UUID are bound as additional authenticated data. Only encrypted base32 secret enters PostgreSQL. [Node crypto documentation](https://nodejs.org/docs/latest-v24.x/api/crypto.html), checked 2026-12-09; setAAD/getAuthTag/setAuthTag and randomBytes APIs verified there.

Backup codes use CSPRNG 128-bit random values, displayed once. An independent guess has at most 10/2^128 probability against a full set before the separately enforced online throttle; hashes do not make low-entropy user-chosen codes acceptable. SHA-256 domain-separated by credential ID is stored; plaintext codes never persist. Atomic UPDATE WHERE used_at IS NULL RETURNING plus account lock ensures one use. Regeneration replaces the entire set in one transaction. There is no resend/read endpoint for prior codes.

Failed-MFA counters live in PostgreSQL, with fixed-window rows and row locks shared across instances. User/IP bucket identifiers are purpose-separated HMACs; raw IPs are not retained or logged. Counters and failed audit commit before the uniform 401 is thrown. Success state, replay step, backup use and session rotation roll back together on audit failure. The legacy process-local password-route limiter remains a separate review finding.

## Future key rotation procedure (documented, not built)

Approve key custodian, storage, access and rollback plan first. Preserve v1 key while any v1 rows remain; provision a distinct new version/key in an approved secret store. A separately reviewed migration must decrypt each row with its old version and original IDs/AAD, re-encrypt under a new random IV and new prefix, verify decryption, and commit safely with compatible readers. Verify restored backups under controlled access before retiring old keys. This increment accepts v1 only; it does not implement a key ring, rotation command or new key custodian policy. Never overwrite the only old key and strand live credentials.

## Operational consequence and open decisions

A staff member who loses both the device and all backup codes is **locked out** until owner-approved recovery policy exists. Password reset cannot replace or remove the active factor. There is no disable/reset/recovery endpoint. The recent-MFA helper accepts a future caller-provided window and is applied nowhere. Staff authority/title mapping, single-operator approvals, recovery proof/reviewers, fresh-MFA actions/window and organisation verification evidence/reopening all stay open. Key custody and proposed technical thresholds need owner review before hosted use. No legal text or retention duration is invented.

## Selection result

Selected **otpauth@9.6.0** after qualification. Before any production MFA code was written, the candidate-only Jest invocation passed all 18 RFC 6238 vectors, including validation/replay-counter and URI round trips. Installation added exactly two lock entries (otpauth 9.6.0, @noble/hashes 2.4.0), no existing version change. Full/production online audit severity counts and underlying advisory IDs are unchanged; no new high/critical. No second candidate or custom TOTP implementation needed. Remaining production work is operational review, not a claim that this local build is approved for hosting.

```text
npm.cmd install --save-exact otpauth@9.6.0 --ignore-scripts --offline=false --registry=https://registry.npmjs.org --no-fund --no-audit
added 2 packages in 3s
node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch **/test/mfa-crypto.spec.cjs
Test Suites: 1 passed, 1 total
Tests:       18 passed, 18 total
before full: low 1, moderate 18, high 3, critical 0
candidate full: low 1, moderate 18, high 3, critical 0
before production: high 3, critical 0
candidate production: high 3, critical 0
```
