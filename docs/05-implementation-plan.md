# Implementation plan · Phases 1–6

This proposal follows specification §12 and its V2 reader addendum. The Website Flow supplies the end-to-end journeys. Each phase has a demonstrable exit. Phases 1 and 2 require separate authorisation after Phase 0. Commercial terms, external distribution and later reader features stay on the [decision log](02-decision-log.md).

## Phase 1 · UX and information architecture

| Order | Task and dependency | Exit check |
|---|---|---|
| 1.1 | Following Phase 0 approval, confirm launch market, four discovery sections, content types, role matrix and which unresolved items are deferred. Assign owners to legal, editorial and operational decisions. | Business signs the route map, role boundaries, Stage 1 scope and outstanding decisions with their downstream gates. |
| 1.2 | Map guest search/read → save → login/register → resume, reader dashboard, privacy controls and same-account publisher activation. | Walk both new and returning readers through success, cancellation, unavailable article and denied activation. No forced registration to read. |
| 1.3 | Map client draft, preview, submit, feedback and resubmit. Map staff queue, review, schedule, publish, withdrawal and client confirmation. Resolve rejection/re-entry and receipt timing. | Walk a clean approval and a changes-requested path from submission to publication, plus a rejection and a cancelled job. Each screen names the next permitted action. |
| 1.4 | Prototype role navigation and responsive layouts with empty, saving, failed, success and permission-denied states. Reconcile public copy with approved scope and route legal text for review. | Sign off mobile and desktop wireframes, keyboard journeys, responsive design system, policy owners and testable [user stories](03-user-stories.md). |

**Phase exit.** Approved page map, role-based journeys and responsive prototypes, with decision owners for implementation.

## Phase 2 · Technical foundation

| Order | Task and dependency | Exit check |
|---|---|---|
| 2.1 | After Phase 1 and database/ORM approval, establish isolated environments, server-only config and the first versioned schema migration. See first PR below. | Empty test DB migrates. Seed fixtures persist, constraints hold on repeat runs and configuration failure identifies the missing setting without exposing a secret. |
| 2.2 | After identity approval, add one account system, identity-to-user mapping, verified email, login/logout, reset and session expiry. | Two active sessions map to the same internal user. Suspended, expired and logged-out sessions cannot access private operations. |
| 2.3 | Add server authorisation shared by all panels, organisation membership/assignment checks, MFA for staff, and audited role grants/revocation. | Direct request tests cover reader, owner, contributor, editor and admin. Cross-organisation requests and staff operations without MFA fail. Revocation takes effect under the approved session policy. |
| 2.4 | Add owned reader profiles, bookmarks, follows, preferences and consent events. Introduce stable release IDs, revision/status references and a published-only read contract with synthetic fixtures. | Session-derived user scope, unique bookmark/follow keys, UTC timestamps and idempotent concurrent save/unsave pass against the actual test DB. Private records remain inaccessible to default staff. |
| 2.5 | Define shared server input validation, error responses, rate limits, audit events and structured logs. Integrate approved private object storage and transactional email in non-production. | Private upload/read authorisation and test-recipient delivery pass. Unauthorised access fails. Logs trace events while protecting credentials and private reader data. |
| 2.6 | Establish CI, backup/restore and health monitoring. Address baseline lint errors in reviewable changes, review warnings, and decide how CI obtains the root layout’s fonts. | Run migrations on a fresh test database, restore fixtures from backup, pass TypeScript, lint, build and foundation tests, and demonstrate failures/alerts for missing integrations. |

**Phase exit.** Demonstrate secure login, role and ownership checks, persistent test data and verified integration health in an isolated environment. Obtain privacy approval before collecting live reader data.

### Phase 2 first PR proposal

**Title:** Introduce the application database and organisation membership constraints.

**Prerequisites.** Phase 1 sign-off, approved database/ORM and test environment, identity subject mapping design, role/grant matrix and an accountable database operator. Use the installed Next.js version’s bundled guides for server-only modules and environment access before editing code.

**Contents.** Add the approved server-only DB connection and migration tooling, stable application users, unique external identity issuer/subject mapping, organisations and unique user/organisation memberships. Model allowed role grants according to D04. Add a test-only fixture with two users, two organisations and a multi-role user. Include a command to run the migration and integration checks against a disposable DB. Keep public routes and production data out of this slice. Authentication, the Reader UI, editorial workflows and billing have their own later tasks.

**PR verification.**

1. Migrate an empty test database, re-run with no pending changes, then seed twice. Verify stable identities and memberships, valid foreign keys and expected counts.
2. Reject a duplicate identity mapping and duplicate membership under concurrent writes. Roll back a failed multi-record operation without leaving an orphan. Allow one user to hold the approved combination of roles.
3. Recreate the disposable DB from migrations and repeat. Verify config validation with missing credentials and ensure the client bundle/logs contain no connection secret.
4. Run the new DB tests, the existing TypeScript check, scoped lint on touched code and a production build. Compare repository-wide lint against the recorded 35 errors/25 warnings, identify any difference and require no new diagnostics. Close legacy lint debt by the Phase 2 exit.

**Acceptance boundary.** This PR proves the data constraints with synthetic identities. Session-derived access control and staff MFA require tasks 2.2–2.3 and their own direct-request tests.

## Phase 3 · Public website and Reader Panel

| Order | Task and dependency | Exit check |
|---|---|---|
| 3.1 | On the Phase 2 read contract, implement published revision lookup, stable slugs, active company newsrooms and taxonomy relationships. Use seeded approved/published revisions in test. | A known slug resolves to one article/company. A matrix of other statuses yields no public body, media, metadata or list entry. |
| 3.2 | Replace home/archive/featured arrays and wire all cards, pagination and taxonomy URLs. Add search/filter/sort, canonical/social metadata and Article data. | Same published fixture appears consistently across relevant views. Featured is curated. Search/filter URLs reproduce results and invalid/empty/error states work. |
| 3.3 | Build public auth entries, save/follow controls and reader dashboard, saved, following, preferences and profile pages. Implement consent/withdrawal and approved access/export/deletion process. | Guest resumes intended save after login. Replays create one bookmark. A second device sees saves and unsaves. Privacy tests cover cross-reader denial, optional fields, opt-out and unavailable articles. |
| 3.4 | Repair internal links, support form and responsive navigation. Publish business-approved public content and reviewed legal material as each becomes available. | Traverse all discovery paths with keyboard and mobile browser. Contact submission has validated delivery/failure states, no placeholder actions survive, and no unsupported package or distribution claims appear. |

**Phase exit.** Demonstrate reading from each supported discovery entry point and cross-device Reader Panel actions using the same data store. Publication fixtures support this phase before the live publisher exists.

## Phase 4 · Client portal

| Order | Task and dependency | Exit check |
|---|---|---|
| 4.1 | Build publisher activation on the existing identity, approved verification workflow, organisation/team/contact and newsroom settings. | Create or join the correct organisation. Grants follow approved authority. User ID, saves and reader panel survive activation. Pending and cross-organisation access tests pass. |
| 4.2 | Add dashboard, My Releases and versioned draft editor with explicit saves, contact selection and server-side field/entitlement validation. | Reopen a saved draft, simulate a failed save and conflicting edits, and verify the last saved version. Assigned contributors cannot access billing or unrelated work. |
| 4.3 | Add private media with rights declaration, validation and caption/alt. Add classifications, SEO, authorised preview and secure preview sharing. | Private previews open only with authorised access. Invalid uploads/links fail clearly. The preview uses the article template and only available destinations are selectable. |
| 4.4 | Implement submit/resubmit locking, declarations, client status timeline and notification intent. | Duplicate submission creates one queue item and locked snapshot. Verify a versioned feedback fixture can be answered without losing history. |

**Phase exit.** A verified client can complete and track a valid submission through the portal without staff database access.

## Phase 5 · Editorial and admin operations

| Order | Task and dependency | Exit check |
|---|---|---|
| 5.1 | Build permission-scoped queue, assignment, filters, checklist, version comparison and verification view for Phase 4 submissions. | Each submission appears once in the correct queue. Assigned MFA staff can inspect the correct version and assets. |
| 5.2 | Implement request-changes, client response/resubmission, approval, rejection and escalation. Link audit records and in-app/email notifications to the revision. | Exercise two review cycles and a rejection. Missing reasons, stale decisions and concurrent conflicting decisions fail. Approval alone leaves public visibility off. |
| 5.3 | Add role-limited organisation/user operations, taxonomy, newsroom moderation, featured controls and reader management. | Suspend and recover a test account. Review aggregates against fixture counts and inspect privileged-access audit events. Default reader history/bookmark inspection is denied. |
| 5.4 | Exercise administrator/editor/contributor boundaries and significant old/new audit values. | Named staff reconstruct the complete history from submission through decision. Editors cannot grant global roles or modify billing. |

**Phase exit.** Authorised staff decide a submission with reproducible revision history, feedback and private approval state.

## Phase 6 · Scheduling and owned-site publication

| Order | Task and dependency | Exit check |
|---|---|---|
| 6.1 | Adopt the approved durable scheduler. Record approved revision, UTC target, entered timezone, active schedule identifier, cancellation and actor. | Reject past targets, handle skipped/repeated Auckland local times, and prove rescheduling invalidates the old job. |
| 6.2 | Implement one publication operation for publish-now and the due worker. Recheck approval/revision, due time and cancellation, then commit publication and notification intent atomically. | Duplicate, early, stale and cancelled jobs expose nothing prematurely. Crash/retry tests yield one publication and canonical URL. |
| 6.3 | Update/invalidate public caches, emit publication confirmation and generate the proposed minimal owned-site receipt (URL, timestamp, status, categories and newsroom). Track delivery failures for retry. | Archive, slug, newsroom and receipt agree. A failed email retries without republishing or duplicating the logical receipt. Client can open the confirmed link. |
| 6.4 | Implement authorised correction, withdrawal, cancellation, failed-job alerts and manual recovery with audit reason. | Test withdrawal across listings, search, media, cached pages and the old URL. Replaying a prior job cannot resurrect content. Operations can locate a failed job and recover it once. |
| 6.5 | Run the Website Flow end to end with real browser sessions against test services, including anonymous and two-device reader journeys. | Run permissions, concurrency, DST, failure/retry, accessibility, TypeScript, lint, production build and automated suites. Retain results and verify only approved Published releases are public. |

**Phase exit.** A reviewed release goes live once on the owned site at its chosen time. The client receives publication evidence and staff can withdraw it with a complete history.

**Later dependencies.** §12 assigns checkout, GST invoices and credit reconciliation to Phase 7, fuller owned/distribution reports, exports and separately enabled channels to Phase 8, and advanced reader features to Phase 9. Phase 10 covers launch readiness and recovery rehearsal. Reach, third-party placements and paid entitlements require their own evidence and sign-off. Schedule and cost estimation await confirmed scope, providers and commercial terms.
