# Proposed NestJS REST API conventions

Recommendations for §§11A–D. The two health endpoints below were verified locally in Phase 2B. Domain endpoints remain proposals. The target frontend renders pages and calls the API. The backend owns persistence, sessions, authorisation, business transitions and health.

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

## Proposed 2.2a contracts · pending gate

Public POST /auth/register, /auth/verification/resend, /auth/password-reset/request return generic acknowledgements independent of account existence. POST /auth/verify, /auth/login and /auth/password-reset/confirm validate opaque secrets and expiry; verification must precede issuing a session. Session-required POST /auth/logout, /auth/logout-everywhere, /auth/password/change, GET /auth/sessions, DELETE /auth/sessions/:id and GET /me operate on the server-derived subject. Validate every body and ensure ownership before session revocation. Apply Origin/CSRF checks to cookie mutations and uniform throttling to public auth endpoints. Use the error envelope above; do not pass through arbitrary library errors or expose its router as an unguarded alternate API. Only /health and /health/ready currently exist in this backend.

## Amended identity contract after v2

Proposed POST /auth/verify-email consumes an application-owned, purpose-bound challenge. A web GET may display a page; the backend must not expose a native GET that consumes a token. Apply the same single-use database rule to reset confirmation. Require current active status, expiry and atomic consumption together with the mutation and audit event. Return a uniform invalid-challenge error on consumed, expired or ineligible tokens. The throwaway Nest facade verified these exchanges; the shipped scaffold has no auth routes.
