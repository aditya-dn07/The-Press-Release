# NestJS REST API conventions

## PR 2.2b · local membership read

`GET /me/organisations` uses the existing session guard and returns the signed-in Reader's active memberships, ordered by organisation ID. Each entry contains `role` and an `organisation` object with `id`, `name` and `verificationStatus`. A Reader with no active memberships receives 200 and an empty array. The response is private and uncached. An absent or invalid session receives 401. The query derives identity from the session and never uses a user or organisation ID supplied by the caller. Membership assignment, staff access and recovery are separate work.

Recommendations for §§11A–D. The health and Reader authentication routes are implemented locally. Other module and domain contracts below remain proposals.

## Module ownership

| NestJS modules under backend/src | Responsibility and first consumer |
|---|---|
| auth, users, organisations, roles, permissions | Establish session subject, verified email, memberships, grants, staff MFA and recovery. All panels use the same person. |
| readers, bookmarks, following, search | Private profile/preferences and per-user relationships; public discovery searches only approved published revisions. |
| press-releases, reviews | Drafts, immutable submitted versions and review outcomes bound to a version. |
| publishing, scheduling, jobs | Publish/withdraw authority, dates, cancellation, durable idempotency and worker boundary. Worker execution in Phase 6. |
| media, packages, payments | Organisation-scoped asset authorisation. Commercial modules are future boundaries. |
| distribution, reports, notifications | Stage 1 owned-site publication receipt, later evidence-based reporting, transactional notifications and consent separation. |
| audit-logs, health | Proposed protected security events. Implemented public liveness under /health and dependency readiness under /health/ready. |

## Requests, identity and responses

Propose a versioned `/v1` API prefix for domain resources, with `GET /health` unversioned on the API host. Use consistent JSON and ISO-8601 UTC instants, with Pacific/Auckland the default NZ display. Preserve old clients during independent deployments by adding optional fields and rolling out new versions before removing contracts. Assess OpenAPI contract changes in CI.

| Concern | Proposed behaviour and acceptance |
|---|---|
| Authentication | Opaque Secure/HttpOnly cookie, verified session and staff MFA. Guards resolve current capabilities; services scope each query to the session user or authorised organisation/assignment. Reject caller-supplied identity as proof of permission. Public articles remain readable anonymously. |
| Validation | Validate body, path and query against explicit DTOs before service calls. Reject unexpected fields, invalid IDs, unknown filters, out-of-range page sizes and impossible state transitions. Repeat domain and FK checks transactionally. |
| Errors | Return stable code and safe message, optional field-level validation codes and opaque request reference. Suggested statuses: 400 malformed input, 401 missing/expired session, 403 forbidden, 404 unknown or unavailable private resource, 409 stale revision/transition, 429 throttled and 503 temporarily unavailable. Exclude stacks, raw inputs and personal information from diagnostic logs. |
| Public/private data | Only the published approved revision has a public body. Withdrawal removes all public index entries; return a minimal 410/noindex without body content from the article, or suppress the notice on authorised full removal. Private bookmark shows Withdrawn. Send private, no-store responses for personal, draft and session data. |
| Pagination | Public latest uses descending (published_at, id). Apply the same published-only predicate, search, taxonomy and sort before and after each cursor. An opaque validated cursor carries the last sort tuple and filter/sort identity, optionally an upper-bound snapshot for stable traversal. Cap limit, return items and nullable nextCursor; reject changed filters or malformed cursor. Use a unique tie-breaker on every supported sort. Recheck withdrawal on every page. |
| Save/unsave | Propose PUT and DELETE /v1/me/bookmarks/{articleId}. Derive user from session. PUT checks published visibility and uses DB uniqueness (user, article) with conflict-safe insertion; replay returns the confirmed saved state. DELETE scoped to the user succeeds even when already absent, including a withdrawn marker. Confirm only after transaction commit. |
| Resume save | Guest receives a safe first-party return target and short-lived save intent tied to the article. After login/registration resolve session, validate target and visibility again, execute the idempotent save and return to the article. Expired intent or withdrawal yields an actionable failure. Publisher activation preserves the same user and bookmarks. |
| CORS/CSRF | Allow exact approved origins for credentialed requests, include credentials at both ends and vary on Origin as applicable. No wildcard or broad preview suffix. Require a session-bound CSRF token and trusted Origin on unsafe methods. A transparent proxy preserves the same API checks. See ADR-006 for SSR and cookie scope. |
| Operational health · implemented | GET /health always returns 200 {"status":"ok"} while the service is responding. GET /health/ready performs a bounded database check and returns 200 {"status":"ok"} or 503 {"status":"degraded"}. Both return Cache-Control: no-store. The owner split the earlier single-probe proposal to distinguish process liveness from database readiness. |

Test direct API access, tenant and reader isolation, concurrent writes, stale transitions, pagination ties and withdrawal between pages. Run browser tests for cookie delivery and a resumed guest save after the origin design is approved. [Permission matrix](13-permission-matrix.md) · [Session topology](adr/ADR-006-cross-origin-sessions-and-domains.md) · [NestJS validation](https://docs.nestjs.com/techniques/validation)

## Implemented authentication endpoints at `6ab99d8`

| Access | Method and path | Result |
|---|---|---|
| Public | POST /auth/register, /auth/verification/resend, /auth/password-reset/request | Valid requests return a generic 202 regardless of whether the address exists. |
| Public | POST /auth/verify-email, /auth/password-reset/confirm | One-use, purpose-bound token. Success returns 204. Reuse, expiry or ineligible account returns 400. GET never consumes the challenge. |
| Public | POST /auth/login | Verified active credentials return 200, a cookie after commit and a CSRF token. Invalid or ineligible credentials return 401. |
| Session | GET /me, GET /auth/sessions | Own Reader identity and CSRF token, or own active-session summaries. |
| Session | DELETE /auth/sessions/:id, POST /auth/logout, POST /auth/logout-everywhere | Successful revocation returns 204. The browser cookie is cleared when its session is revoked. |
| Session | POST /auth/password/change | Current password and a new password. Success returns 204 and invalidates sessions. |

Registration, change and reset confirmation enforce the approved 12–256 inclusive length on the new password. Writes require the configured Origin. Session-authenticated writes also require a matching session-bound CSRF token. The Nest error response uses code, message and requestId. Auth and protected responses use no-store. [Controller](../backend/src/auth/auth.controller.ts) · [Rollback proof](26-pr-2-2a-verification.md)


## PR 2.2b increment 2 · permission boundary

Global SessionGuard followed by PermissionGuard retains default-deny authentication, exact Origin/CSRF checks and no-store. @RequirePermission resolves current PostgreSQL status, memberships/staff assignments; organisation checks bind the exact route ID and are repeated by services. Non-member and missing tenant return the same safe 404 model. Unknown staff-grant/recovery keys deny. No new write endpoint exists in increment 2. Staff permissions deny without MFA assurance; no endpoint can create that assurance while Task 4 is blocked. GET /me/organisations remains session-scoped regardless of query IDs.


## Increment 3 · organisation endpoints

| Route | Contract |
|---|---|
| POST /organisations | Verified Reader; strict {name}, UUID Idempotency-Key header; 201 {id,name,verificationStatus:pending_verification}. Same user/key/name returns the existing result; conflicting name returns 409. Distinct keys are independent requests; no name uniqueness or multiple-organisation policy is inferred. |
| GET /organisations/:id | Active member with org.profile; 200 summary, otherwise private 404. Invalid ID is also unavailable. |
| GET /me/organisations | Existing session-owned active membership summaries, unaffected by caller query IDs. |
| POST /admin/organisations/:id/verify | org.verify and session assurance; strict {note}; 201 summary. Store verifier/time/note and audit atomically. Self-verification is 403. |
| POST /admin/organisations/:id/reject-verification | Same checks; marks denied, returns 201 summary. |

Verification endpoints decide a pending organisation once; repeated or competing decisions return 409. Reopening/reverification is not implemented. Notes may be empty free text, bounded to 4000 characters for input size, not evidence policy. Missing/invalid idempotency key or unexpected body fields returns 400. 409 is code conflict with a safe message. All protected writes retain trusted Origin and session CSRF requirements. No endpoint accepts a caller-supplied actor/user ID. Private notes and creation keys are not returned. Fresh-MFA policy remains unapplied.


## Increment 4 · team endpoints (partial)

| Route | Contract |
|---|---|
| POST /organisations/:id/invitations/accept | Verified session; strict {token}; matching canonical session email, organisation, purpose and unexpired/unconsumed/non-revoked token; active inviter Owner. 204 once; invalid/expired/reused/wrong-email/wrong-organisation token gives generic 400. Missing session 401. No membership needed before acceptance. |
| PATCH /organisations/:id/members/:userId/submit-grant | Current Owner, membership.submitGrant, strict {can_submit:boolean}. Exact tenant and active Contributor target. 204; no target 404, Owner target 409. Only target identity comes from route; actor is always session. |
| DELETE /organisations/:id/members/:userId | Current Owner, org.invite. Empty body; exact tenant and active target. 204; no target 404; last Owner 409. |

Invitation issue/reissue endpoint and MailPort invitation delivery are **not built** pending owner-approved lifetime; no default duration is inferred. All protected writes retain Origin/CSRF and no-store. No public invitation details or account-existence response. Membership role changes and ownership transfer are out of scope. The can_submit exception resets on revocation/re-admission. Private-reader ownership is unaffected.

## Increment 4 closeout contracts

| Method/path | Contract |
|---|---|
| POST /organisations/:id/invitations | Owner/org.invite; strict {email,role:"client_contributor"}; canonical email. 202 {accepted:true} for existing/absent accounts alike, without account lookup. A second issue replaces the token atomically. 429 at proposed organisation budget. |
| GET /organisations/:id/invitations | Same Owner scope; latest 100, ordered createdAt DESC/id DESC. Fields id,email,createdAt,expiresAt,consumedAt,revokedAt only. No digest/token/account lookup. |
| DELETE /organisations/:id/invitations/:invitationId | Same Owner scope; empty body; 204 for an unconsumed/unrevoked invitation, otherwise private 404. |

Cross-tenant/missing organisation both 404; own Contributor 403. Strict unexpected fields/other roles 400. Origin/CSRF/no-store unchanged. Mail links point to the proposed frontend path documented in docs/15; backend acceptance stays POST with existing safe 400 errors. A seven-day TTL is an invitation expiry, not a retention rule. List pagination beyond the latest 100 remains unbuilt and is flagged, not silently promised.

## Increment 5 MFA endpoints and errors

All four routes require a current verified/active session, an unrevoked staff assignment, exact Origin and session CSRF; no-store. Public reading remains anonymous. GET /me additionally returns session {restricted,assuranceLevel,mfaVerifiedAt}, never factors/codes. A restricted session otherwise reaches only /me, logout and these routes.

| POST route | Strict input and response |
|---|---|
| /auth/mfa/enrol/begin | Empty object; 200 {otpauthUri} once. Replaces only pending enrolment. Existing active factor requires MFA-assured session (403 otherwise). |
| /auth/mfa/enrol/confirm | {code: six numeric characters}; 200 {backupCodes} once. Existing active factor again requires assurance. Activates pending factor, replaces old active/codes, invalidates other sessions and restricts the confirming session. |
| /auth/mfa/verify | Exactly {code: six numeric characters} OR {backupCode: 22 base64url characters}; 200 {csrfToken}, fresh Set-Cookie after commit, old token invalid. Records mfa assurance and UTC timestamp; original DB expiry is preserved. |
| /auth/mfa/backup-codes/regenerate | {code: six numeric characters}; MFA-assured session plus unused valid current-window TOTP; 200 {backupCodes} once, entire old set invalidated. |

Invalid format/unexpected fields: 400. Missing/expired session: 401. Staff/replacement/assurance/Origin/CSRF denial: 403. Wrong, expired, replayed, used-backup or throttled factor attempts all share 401 unauthorized/Authentication required with fresh requestId, no detailed reason. DB/audit unavailability remains safe 500 with no elevated cookie or committed success state. No disable/reset/recovery route exists. Confirming a code consumes that time step; a subsequent verify needs a later permitted step or unused backup code. No recent-MFA policy/window is applied.
