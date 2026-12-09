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

## Phase 2 · V3 technical foundation

**Superseded by V3:** the root-app first PR and the earlier implementation sequence. The archive holds that experiment. Apply this sequence to the docs-only base after the owner decides whether remediation goes first.

| Order | Proposed work | Exit evidence |
|---|---|---|
| Before 2.1 | Approve remediation order, rehearse the move to frontend in staging, then approve relocation. | Route/assets and diagnostics match the pre-move baseline; prior deployment and root settings available for rollback. [Migration plan](16-monorepo-migration-plan.md) |
| 2.1 | Scaffold an independently buildable NestJS backend, app-local package/lock and validated private configuration. Add Prisma schema/migration for region and industry only. Choose exact compatible pins. No auth or business UI. | Clean backend install/build/typecheck/test; empty DB migrates, replay has nothing pending, constraints reject duplicate natural keys. Frontend builds from its own root without backend inputs. |
| 2.2a / 2.2b | Reader auth core delivered locally. Named staff, MFA and tenant grants proposed for 2.2b. | Retain the login rollback regression and test cross-tenant isolation, grant revocation and MFA before privileged operations. |
| 2.3 | Add release/version/review/media/audit and reader schema, transaction boundaries and scoped persistence. Define the REST contract, published-only reads, idempotent saves and follow constraints. | Two-tenant and two-reader fixtures; concurrent duplicates, immutable versions, invalid transitions, failed writes and staff default-denial; rollback leaves coherent data. |
| 2.4 | Add repeatable reference and integration seeds, health and enabled-integration probes, independent CI and first Vercel + Render staging deployments on develop. Exercise migration executor and backup restore. | 16 NZ regions; labelled placeholder industries; rerunning seed preserves admin edits and counts. Healthy/degraded probe, builds, lint/typecheck/test outcomes, verified skip matrix, compatible rollout and restore rehearsal recorded. No production data. |

§12's short Phase 2 entry and §11D's release checklist differ. Proposed exit includes CI and first staging frontend/API deployments. Agree whether staging queue infrastructure is needed now; working worker, retries and scheduled publication remain Phase 6. Test browser flows as their endpoints arrive. A gate cannot be signed off on design evidence alone. Separate lint debt and dependency remediation from path moves. All data integrations need privacy approval before live personal data.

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

## Local progress · 7 December 2026

Part 1 relocated the frontend on phase-2/monorepo-move and reproduced its original diagnostics and production route count. Part 2 implements the PR 2.1 scaffold and reference tables on the stacked phase-2/backend-scaffold branch, including a small repeatable seed and local liveness/readiness checks. These baseline probes and seed values arrived early at owner request. PR 2.4 still owns broader integration fixtures, CI and staging. Identity, organisation membership and sessions remain PR 2.2 work. No deployment or merge is recorded. [Verification](19-phase-2b-verification.md)

## Revised PR 2.2 split

**2.2a delivered locally at `6ab99d8`.** Reader registration, verified-email login, PostgreSQL sessions and challenges, Argon2id, test mail and durable auth audit passed the local verification. Audit history started in 2.2a. The rollback regression is a continuing exit check. [Evidence](26-pr-2-2a-verification.md)

**2.2b started locally.** The first increment added organisation and membership tables and a session-scoped membership list. The next increment adds a single-use local command to bootstrap one Administrator pending MFA. Staff MFA, invitations, membership writes and privileged actions remain future increments. Resolve outstanding recovery and grant decisions before enabling the corresponding flows. PR 2.3 retains releases, private reader records and domain-specific audit coverage. [Scope and acceptance](28-pr-2-2b-scope-and-decisions.md)


## PR 2.2b continuation from 74ba308 · 9 December 2026

The owner accepted the existing tip, including its historical bootstrap. Continue backend-only with permission catalogue/guards, pending publisher creation/verification, and Contributor team control. Add no bootstrap, staff invitation/grant/revocation or factor recovery. Four owner decisions remain open in docs/28. Task 4 stops because the selected thin NestJS identity layer has no TOTP/backup-code support; the rejected library spike cannot supply it. Invitation lifetime and verification evidence policy remain open. No PR 2.3 work is started. [Evidence](29-pr-2-2b-verification.md)


## Increment 3 delivery boundary

Local activation/verification endpoints and pending-release predicate are added without release persistence. PR 2.3 must reuse the predicate with draft assignment/revision checks. Publisher creation preserves the existing Reader ID and credential/profile/session records. Idempotency handles request retries without imposing company-name uniqueness. Verification evidence and any reopen/reverification policy remain open; only initial decisions are exposed. Staff MFA remains blocked by Task 4's selected-layer condition.


## Increment 4 partial delivery and remaining gates

Team acceptance, per-member submit grant, revocation and last-Owner invariants are implemented locally. Invitation issuance/reissue and MailPort invitation delivery wait for an owner-approved lifetime (a question was sent during this run). Test-only expiries do not approve policy. Ownership transfer/demotion is out of scope. Task 4 remains stopped because the landed identity layer lacks TOTP/backup codes; no factor enrolment, challenge, restricted enrolment-only session, backup-code consumption, reset or recovery workflow is implemented. These blockers do not block client membership logic or staff default-denial tests. No PR 2.3 is started.

## Phase 2E-c increment 4

Owner authorised a seven-day invitation lifetime on the current local branch. Issuance/reissue/list/revoke plus local MailPort delivery now complete the Contributor invitation flow. Acceptance remains backend POST. No staff invitation, staff-role mutation, ownership-transfer UI, recovery, release workflow or PR 2.3 work. Verification: docs/32; identity/bootstrap report: docs/30.

## Increment 5 implementation and scope

The provisionally authorised MFA increment adds TOTP/backup codes to the existing thin NestJS layer, with no identity replacement. Four protected endpoints, encrypted secrets, atomic backup use/replay/session rotation/audit and shared failed-MFA counters are implemented. RFC/audit qualification and operational limits are in docs/31. First Administrator must enrol and verify before privileged access; actual flow replaces test-written assurance. No disable/reset/recovery endpoint or recent-MFA window. No staff invites, role mutation, ownership-transfer policy, release schema or PR 2.3 work. The five owner decisions stay open.
