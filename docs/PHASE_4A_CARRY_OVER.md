# Phase 4A carry-over review

## PostgreSQL interruption

The retained 4A log ends in PostgreSQL SQLSTATE 57P01, "terminating connection due to administrator command", on the fixture's idle pg Client. At that time container inspection showed newly recreated Postgres/Redis containers and concurrent manual app processes. This identifies an administrative environment interruption, rather than an exhausted application pool. The responsible external process cannot be identified retrospectively. Source inspection finds no terminate-backend, forced DROP, restart or reconnect manipulation in the app or browser harness. Normal fixture cleanup ends the pg Client and child API processes before a non-forced DROP DATABASE; that statement cannot terminate an open client.

There was a harness defect: its idle Client lacked an error listener, turning that environmental interruption into an uncaught Node error. The fixture now records its disposable database name, postmaster start time and connection-error code, and exposes a failure check to the runner. The runner waits for child close before checking/cleanup. No automatic retry was added. fixture-lifecycle.e2e.cjs deliberately terminates only its own disposable client through a second local connection, reproduces 57P01, asserts the diagnostic and verifies normal cleanup. No application reconnect change was justified by this evidence.

## Existing test files changed during 4A

Comparison: 2fafe3a..9ecf0bf. These are all four pre-existing assertion files changed; client.spec.ts was new.

| File / assertion or fixture | Old | New | Approved 4A decision |
|---|---|---|---|
| backend/test/auth.e2e.cjs – creation fixture | Body contained name only | Adds acceptTerms:true | 1, explicit versioned publisher terms |
| auth.e2e.cjs – activation status | pending_verification | unverified | 1, organisation starts Unverified |
| auth.e2e.cjs – staff decision setup | Newly created organisation directly reviewed | Owner first requests Pending; staff-MFA checks unchanged | 3, Unverified/Rejected request Pending |
| auth.e2e.cjs – independent organisation fixtures | Same Owner creates another organisation | Separate verified Owner creates it | 2, one organisation per user |
| auth.e2e.cjs – concurrent Owner self-removal | Responses [204,409], one active Owner | Responses [409,409], both Owners retained | 5, Owner cannot remove self; transfer/closure deferred |
| auth.e2e.cjs – decision history | Six staff decisions | Seven records: Owner request plus the same six staff decisions | 3, append-only request/decision history |
| backend/test/publisher-smoke.e2e.cjs | Name-only activation, starts Pending, immediate staff approval | Terms accepted, starts Unverified, Owner request precedes the same staff-MFA approval assertions | 1 and 3 |
| backend/test/public-discovery.e2e.cjs | Newsroom detail exact keys: items/next/previous/slug/name/isDemo | Adds only description/website/socialLinks; release and directory allowlists unchanged | 8, explicit three-field public extension |
| frontend/test/public-discovery.spec.ts | Submit Release href /how-it-works | /client/start | 11, approved CTA repoint |

The runner change added isolated desktop/mobile client batches and a disposable DB URL for the CLI harness. It did not remove an existing check. No original Reader or public-pages assertion changed.

## Browser coverage map

Both desktop and mobile projects execute frontend/test/client.spec.ts, test "Publisher setup, shared CLI verification, newsroom, team, notifications and accessibility".

| Requested 4A scenario | Coverage inside that test |
|---|---|
| Full Owner/Contributor journey | account helper registers, reads local outbox, verifies and logs in; creates publisher; requests Pending; dev CLI calls shared decision; configures newsroom; invites and accepts with a second browser context; Contributor adds a contact; Owner reads/marks notifications |
| Signed-out and Reader guards | /client redirects to login; verified Reader without membership redirects to /client/start |
| Contributor Owner-only guards | Restricted nav omits Team; direct team/newsroom/organisation/verification navigation returns to /client |
| Public newsroom visibility | Pending activation is still 404 (added in 4B carry-over); deactivated Verified is 404; activated Verified renders |
| Escaping | Script-like organisation name and description are text; window.clientInjected never exists |
| Axe and bare links | accessible helper runs at /client/start and all seven portal routes, WCAG 2/2.1 A/AA, zero hash links; both projects run |
| New release controls | Separate releases.spec.ts covers 4B; existing 4A assertions remain |

The final single-command whole-suite result and every development retry are recorded in STATUS.md. The command retains isolated fixture batches to preserve the existing auth quotas. There are no Playwright retries.

## Whole-suite isolation correction in 4B

The first complete 4B browser command passed 50 checks before the third desktop release journey hit the unchanged identity transport quota. A diagnostic reproduction returned rate_limited from /api/me. Default execution now discovers all 54 tests and gives every private journey/project a fresh fixture; public template tests remain grouped. No guard threshold or assertion was relaxed, no tests are omitted, and Playwright retries are zero. See STATUS.md for the final single-command result.
