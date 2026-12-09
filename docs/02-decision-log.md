# Decision log

## PR 2.2b continuation · 9 December 2026

Owner accepted `74ba308` without reset and authorised local backend continuation. The standing local-only rule prohibits remotes, cloud services, platform pull requests and merges. Current instructions supersede earlier broad defaults: staff-role/exception grantors/revokers and Super Admin/Admin vs Administrator; single-operator approvals; staff recovery proof/reviewers; and fresh-MFA actions/window all remain **open**. No new bootstrap, staff invites/grant/revoke endpoint or recovery workflow is authorised. Existing bootstrap is historical, not expanded.

Permissions live in reviewed code mirrored by docs/13, with no enabled staff grant/recovery permission while authority is open. Pending drafting and per-member Contributor submit are authorised by the current task; submission requires verification. Invitation lifetime and verification evidence policy stay open. Task 4 stops because thin NestJS has no TOTP/backup-code support. [Current scope](28-pr-2-2b-scope-and-decisions.md)

## PR 2.2b owner approval · 9 December 2026

The owner approved the recommended defaults in the [2.2b decision pack](28-pr-2-2b-scope-and-decisions.md) and authorised local backend work from `3198029`. Product Owner remains accountable until reassigned. The following open choices require a further owner decision.

| Area | Approved default | Still open |
|---|---|---|
| First Administrator | Single-use local operator command for an explicitly identified, verified account, with an empty-admin check and transactional audit. Require completed MFA before privileged use. | Name operator, witness and reviewer. |
| Staff grants | Product Owner designates named Administrators. Prohibit self-elevation. Prefer independent approval of Administrator grants when two authorised people are available. A named Editor publication exception confers neither scheduling nor withdrawal. | Identify grantors and revokers for each role and exception, the approval chain and the single-operator contingency. |
| Staff MFA and recovery | Verified email and TOTP enrolment before staff access. Single-use recovery codes and supervised re-enrolment for total factor loss. Revoke affected sessions and audit recovery. | Recovery proof, authorised reviewers, assurance lifetime and operations requiring a fresh challenge. |
| Organisations | Link the existing verified Reader to a pending organisation. Administrator verification is separate. Additional members require explicit Owner invitations. Transfer ownership atomically or approve closure before removing the last Owner. | Closure authority, transfer authorisation and admission to multiple organisations. |
| Invitations | Bind to the intended verified address, role and applicable organisation. Reissue invalidates its predecessor. Use the test mailbox locally. | Invitation lifetime, reissue authority and live delivery channel. |
| Operations | Designate an operations owner and deputy, establish factor-key custody, rotation, audit review and emergency escalation. | Named operators, custody and review procedures. Hosting regions, retention, production mail, domain topology and shared throttling remain deployment decisions. |

## Current owner decisions · PR 2.2a

| Decision | Status and effect |
|---|---|
| Thin NestJS auth, Argon2id and one PostgreSQL transaction per sensitive action and audit event | Owner approved. Implemented locally in `6ab99d8`. The two Better Auth evaluations are closed. |
| Length for new passwords | **Owner approved, 12–256 inclusive** for registration, password change and reset confirmation. Existing-password checks at login and change use a separate input validator. This approval supersedes the proposed status in the backend README at `6ab99d8`. |
| Staff and organisation controls | The PR 2.2b approval above supersedes the original proposal. Product Owner holds recovery, grants and operations until reassigned. |

[Rollback evidence](26-pr-2-2a-verification.md) · [Ranked owner decisions](28-pr-2-2b-scope-and-decisions.md)

## PR 2.1 provisional decisions

These scoped decisions supersede the corresponding Phase 0 recommendations and Phase 1 open questions below. Unaddressed policy and vendor choices retain their prior status.

| Decision | Rule for design and implementation | Status |
|---|---|---|
| A1 · Pending publishers | May create, save and privately preview drafts. The submission service must refuse until an Administrator verifies the organisation. | Provisionally approved – pending owner confirmation |
| A2 · Contributors | Create/edit drafts within their assignment, upload media and view organisation receipts. A Client Owner can explicitly grant or revoke can-submit per member of their organisation. | Provisionally approved – pending owner confirmation |
| A3 · Editorial authority | Editors approve, reject or request changes. Administrators publish, schedule and withdraw. An Administrator may grant publish permission to a named Editor; scheduling and withdrawal remain Administrator operations. | Provisionally approved – pending owner confirmation |
| A4 · Shared account deletion | Pending state during deletion. Transfer ownership or close the organisation before deleting a sole Owner. Published releases stay with the organisation. Audit-record personal data awaits adviser guidance. | Provisionally approved – pending owner confirmation |
| A5 · Withdrawal | HTTP 410, noindex, minimal notice with no article body. Remove from listings, search, RSS and sitemap. Existing bookmark reads Withdrawn. Administrator may choose full public removal for legal reasons. | Provisionally approved – pending owner confirmation |
| A6 · Reference data | Seed all 16 NZ regions as admin-managed records. The owner supplies industries. Seed clearly labelled test-only industry fixtures until then. | Provisionally approved – pending owner confirmation |
| B · Earlier foundation | **Superseded by V3.** The Sydney default, Drizzle and the prototype-hosted database layer survive in the archive only. | Superseded by V3 |
| C · Accountable authority | Product Owner until reassigned for company verification, membership grants, staff permission grants, recovery, privacy/retention and operations. Exercise these responsibilities through the appropriate named role. | Provisionally approved – pending owner confirmation |

**Superseded by V3 (PR split only).** The first PR proposed in document 05 included identity and memberships. Phase 2A narrows PR 2.1 to reference tables, local seed, environment, health and tests. Identity moves to 2.2. The 2.4 seed milestone adds richer fixtures and integration checks to the reference seed already required in 2.1. Earlier speculative wireframe restrictions on pending clients and receipt access yield to A1–A2. Section 14 governs decisions; Section 15 governs routes. Rejection remains terminal, and the Phase 6 owned-site receipt meets publication confirmation until Phase 8.

Source: specification §14, including all twelve table rows, six named risks and the reader-privacy addendum. The Website Flow and §§3A–3C establish guest access, shared identity and database-backed private saves as target requirements. Approval here covers the operating choices needed to implement them. Phase 1 uses the provisional decisions below. The owner still needs to confirm them. Each remaining question has its own status.

## V3 architecture and owner gates

| Decision | Scope | Status |
|---|---|---|
| V3 topology | Next.js on Vercel in `frontend/`; NestJS REST on Render in `backend/`. The frontend renders and calls the API. NestJS owns sessions, permissions, data access, health and business actions. Independent roots, manifests and locks. Costs and plans pending. | Provisionally approved – pending owner confirmation |
| V3 persistence | Render PostgreSQL + Prisma, reviewed forward SQL migrations. Region, restore capability and plan need sign-off. | Provisionally approved – pending owner confirmation |
| V3 background work | Render Key Value + BullMQ + separate backend worker. Design only during foundation. Reconcile staging scope below. | Provisionally approved – pending owner confirmation |

A1–A6 and C above remain provisionally approved. C assigns accountability while organisation owners exercise A2 grants within their own membership. Individual permissions still require a named, authorised actor.

| Open decision | Options and recommended starting point | Blocks | Status |
|---|---|---|---|
| Domain control | Confirm registrant, DNS operator, production/staging hosts. Prefer same-site custom hosts if controlled; otherwise test a same-origin proxy. | Hosted session topology | Needs business approval |
| Plans and cost | Price separate Vercel and Render environments. Compare an eligible paid Render service with a single controlled migration job. Approve backup/restore capability and budget before provisioning. | Staging, pre-deploy and recovery | Needs business approval |
| Acceptable data regions | Adviser to review actual available regions, subprocessors, support, backups and latency. Approve a service-by-service location or reopen hosting. | Hosting and live personal data | Needs business approval |
| Reader authentication | Owner selected the thin NestJS fallback. Staff controls are scoped separately. | PR 2.2a implemented locally | Approved |
| Timing of frontend move | Rehearse isolated staging first; approve merge and, if live, a separate production cutover window with rollback owner. | Move and backend scaffold | Needs business approval |
| Dependency remediation order | Separate PR before relocation (recommended to isolate verification); or move first and set a remediation gate before exposure. | Order of next PRs | Needs business approval |

**Spec conflicts.** §12 omits CI/first staging from its brief Phase 2 list; §11D includes both. Propose PR 2.4. The §11A tree is a destination; the current root app requires a rehearsed move. §11C's service inventory and §11D staging mention a worker/queue; §11D puts execution/retries in Phase 6. Seek explicit agreement on staging scope. The closing reference to §15 means the decision table in §14. Verify both hosts' change filters with real staging commits before enabling skips. The example hostnames and prior AU default do not settle ownership or residency. [Section comparison](00a-spec-v3-delta.md)

## Provisional scope and remaining boundaries

| Decision | Phase 1 disposition | Status |
|---|---|---|
| Launch reader scope (§3A, R05) | Register/login, profile, save/unsave, follow company/industry/location, news preferences, dashboard and Become a Publisher. Reading lists, history and personalised feeds are later. The dashboard may show the reader's own saved and followed items. | Provisionally approved – pending owner confirmation |
| Launch role roster (D04) | Client Owner, Client Contributor, Editor/Reviewer and Administrator, alongside Guest and Reader access. Finance/Support deferred to Phase 7. | Provisionally approved – pending owner confirmation |
| Editorial outcomes (D06) | Rejected permanently closes that submission. A fresh draft has a new submission identity. Changes Requested allows a new revision of the same release. | Provisionally approved – pending owner confirmation |
| Reader privacy controls (D11, R02–R04) | Reading is public. Saving uses an account without requiring phone or company details. Newsletter opt-in defaults off and is separate from sign-up. Export and delete are self-service. | Provisionally approved – pending owner confirmation |
| Commercial timing (D07–D08) | Pricing and checkout deferred to Phase 7. Wireframes omit prices. | Provisionally approved – pending owner confirmation |
| NZ location list (D01) | A6 approves the 16 admin-managed regions. Which cities launch and how should ambiguous names be shown? Blocks P2 taxonomy and P3 filters. | Needs business approval |

### Source reconciliation

- The closing note points to §15 for decisions. Use §14 for decisions and §15 for the existing-route baseline.
- The Website Flow groups revision and rejection. Under D06 a change request returns to the same release. Rejection closes it permanently. Starting again creates a new draft.
- The flow requests a report on publication. Under D09 the five-field owned-site receipt in Phase 6 fulfils that need until Phase 8 reporting.
- §3A and the Phase 0 stories include a simple interest feed at launch. The Phase 1 direction defers personalised feeds. The proposed dashboard summarises saves, follows and preferences without ranking stories.
- Legal wording and retention remain open. Use **[Legal copy – pending approval]** wherever legal text would appear. D05 verification evidence and appeals remain open. A1 and C assign verification authority.

## Business decisions

| ID · question | Realistic options | Recommended default and reason | What it blocks | Status |
|---|---|---|---|---|
| D01 · Which country launches? | NZ only or include Australia. | New Zealand only. Retain country in the model to allow a later Australian launch. | P1 navigation, P2 taxonomy model, P3 filters | Provisionally approved – pending owner confirmation |
| D02 · Which public sections launch? | Four discovery sections with a separate detail template, or another grouping. | All/Latest, Featured, Industry and Location. Article detail has its own template. | P1 page map, P3 discovery | Provisionally approved – pending owner confirmation |
| D03 · Which content type launches? | Press releases only or multiple formats. | Press releases only. | P1 editor, P2 release model, P4 intake | Provisionally approved – pending owner confirmation |
| D04 · Who can grant roles, activate client membership and handle recovery? | Core roles with explicit grants, or delegated organisation administration within approved limits. Finance/Support are deferred to Phase 7. | Keep guest and reader access, organisation-scoped Owner/Contributor and named MFA Editor/Admin. Agree who may grant client membership during onboarding, suspend/restore accounts and handle recovery. Consider optional client MFA. This sets testable access boundaries. | P1 panel map, P2 identity/RBAC, P4–5 operations | Needs business approval |
| D05 · How is company representation verified and by whom? | Staff review against business-defined evidence, or an approved verification service with staff escalation. Choose timing, owner and appeal route. | Keep verified email as required. Represent company verification as pending until a designated approver records a decision. Evidence and thresholds remain open. A1 defines permitted actions while pending. | P2 status/ownership design, P4 activation, P5 checks, paid launch | Needs business approval |
| D06 · What editorial policy governs decisions? | Central editor or delegated reviewers with escalation. Define prohibited content, mandatory checks, response targets, override authority and rejection/re-entry rules. | Use an approved versioned checklist, reasons and named decision-maker. Keep turnaround promises unpublished until staffed. The closed-rejection decision below governs re-entry. | P1 journey, P2 audit/version model, P4–6 workflow | Needs business approval |
| D07 · What does an NZD package buy? | Single release, credit bundles or both. Agree GST display, prices, credits, reservation/consumption, expiry, refunds, add-ons, word/media/target limits. | Defer selling until the catalogue and accounting treatment are signed off. Version entitlements so later price changes preserve historical invoices. No numbers proposed. | P1 pricing copy, P4 entitlement validation if enabled, P7 billing | Needs business approval |
| D08 · How will customers pay and finance reconcile? | Hosted NZD checkout via an approved gateway, or approved invoicing/manual settlement as an initial commercial process. Specify methods, receipts, refunds and accounting integration. | Compare hosted options against merchant and accounting requirements. Keep transactions out of the first foundation PR. | P7 checkout and reconciliation, paid launch | Needs business approval |
| D09 · What distribution and publication evidence launch? | Owned-site publishing with a receipt or a broader evidenced service. | Stage 1 owned site only. The Phase 6 receipt records live URL, publish time, status, categories and newsroom link. It satisfies publication confirmation until Phase 8. | P1 copy, P3 public content, P4 destination choices, P8 distribution | Provisionally approved – pending owner confirmation |
| D10 · Which publication times and changes are permitted? | Staff-managed schedule or entitlement-limited client requests. Agree lead time, hours, holidays, post-approval edits and emergency cancellation authority. | Store UTC, display explicit timezone with Pacific/Auckland as NZ default. Propose fresh review for substantive edits and invalidate obsolete jobs. Operating windows and exceptions stay open. | P2 version/time model, P4 requests, P5–6 publishing | Needs business approval |
| D11 · Which privacy, data access and media-rights policies apply? | Restrict collection to launch features or extend specific fields/purposes after review. Agree notice, rights evidence, retention, deletion, marketing consent and any journalist contact access. | Have a named privacy owner approve a purpose and access matrix before live collection. Defer private media directories. Resolve R01–R05 below. | P1 forms/legal, P2 model/security, P3–4 live data, P8 outreach | Needs business approval |
| D12 · Who owns day-to-day operations and escalation? | Named internal leads/backups or a contracted operator with explicit responsibilities. | Assign accountable people for support, moderation, privacy requests, payment exceptions, failed jobs, security alerts and backup restoration. Test handoffs before enabling the relevant service. | P2 environment and recovery ownership, P5–8 operations, launch | Needs business approval |

## Reader privacy choices

| ID · question | Realistic options | Recommended default and reason | What it blocks | Status |
|---|---|---|---|---|
| R01 · How long is each reader record retained? | Purpose-specific periods, inactivity-triggered review, or deletion on closure with approved exceptions. Include backups, logs, consent evidence and optional future history. | Approve a retention schedule by record class, owner and deletion trigger. Collect launch data only. Leave periods and exceptions for review. | P2 schema/jobs, P3 live reader data | Needs business approval |
| R02 · How will access, export and deletion work? | Self-service is provisionally approved. Decide reauthentication, fulfilment and exceptions. Address shared publisher identity, company records and restoration from backup. | Provide a self-service request path and track completion. Scope exports to the requester. Decide what is erased, anonymised or retained, who approves exceptions and how a sole owner transfers responsibility. | P2 identity lifecycle, P3 profile controls | Needs business approval |
| R03 · Which confirmation, wording and withdrawal procedure will apply? | Separate explicit opt-in with recorded consent, optionally confirmed by email, or defer newsletters. | Off by default and separate from registration. Record purpose, time and withdrawal, and suppress queued marketing sends after opt-out. Agree notice version and confirmation method. | P2 consent schema/email, P3 preferences, P8 sending | Needs business approval |
| R04 · Which optional fields and visibility controls launch? | Optional photo and/or location, or omit both initially. | Support name and verified email, keep optional profile fields voluntary and minimise visibility. Reading/saving needs no phone or company details. This reduces collection and export scope. | P1 profile design, P2 schema, P3 profile | Needs business approval |
| R05 · What alerts, frequencies and later activity tracking are allowed? | User-selected alerts or deferred email alerts. Personalised feeds are deferred. Later collections and opt-in history require separate scope. | Keep reader-controlled topics/frequency and a separate marketing preference. Defer named lists, history and advanced ranking. Approve clear/disable/retention controls before history collection. | P3 preferences, P8 delivery, P9 enhancements | Needs business approval |

## Decisions prompted by §14 risks

The specification requires approval before publication, organisation isolation, auditable billing, timezone safety and upload rights confirmation. The choices below concern implementation and operating responsibility within those requirements.

| ID · question | Realistic options | Recommended default and reason | What it blocks | Status |
|---|---|---|---|---|
| K01 · Who clears distribution claims? | Manual evidence register or an entitlement catalogue backed by checked agreements. | Require evidence owner and review date per channel. Show pending/failed attempts separately from confirmed placements. This supports each claim in a report. | P1 copy, P4 targets, P8 delivery | Needs business approval |
| K02 · Who can authorise publication and exceptions? | Designated editor approves with separate publish permission, or require an additional authorised publisher. | Tie approval to an immutable revision. Both server and worker recheck it. Record who may publish, amend and withdraw. This prevents stale approval after editing. | P2 permissions, P5–6 decisions/jobs | Needs business approval |
| K03 · How will tenant isolation be enforced and reviewed? | Organisation-scoped server access with integration tests, optionally reinforced by database row policies. | Require membership checks on every private read/write, two-organisation tests and distinct personal reader scope. Decide who can exercise exceptional access. | P2 data access, P3–5 panels | Needs business approval |
| K04 · How are credit discrepancies resolved? | Staff reconciliation queue or automatic matching with staff review of exceptions. | Require a ledger, unique provider events and reversible, attributed adjustments. Duplicate callbacks must never create duplicate credit. Finance approves the reconciliation owner. | P7 payments, refunds and release of paid services | Needs business approval |
| K05 · How are ambiguous local times and failed jobs handled? | Reject ambiguous input or ask users to choose an explicit offset. Assign recovery to editorial operations or technical on-call. | Display timezone/offset and require clarification for ambiguous times. Test both NZ clock changes, cancellation and repeat execution. | P1 controls, P2 time representation, P6 scheduling | Needs business approval |
| K06 · Who handles rights disputes, corrections and withdrawal? | Authorised editorial handling or specialist escalation with documented interim action. | Capture rights confirmation on upload. Record reason, revision and actor on correction/withdrawal. Agree whether the old URL returns an unavailable response or a minimal withdrawal notice. | P4 media, P5 policy, P6 withdrawal | Needs business approval |

## Phase 0 approval agenda (historical)

For each item, record the decision-maker, approved scope or explicit deferral, and affected phases. The current statuses above supersede this original agenda. The phase columns above identify when implementation actually depends on an answer.

1. Launch market, location hierarchy and content types (D01, D03).
2. Public discovery sections, panel journeys and launch/later boundary for reader features (D02, R05).
3. Shared identity, role grants, mandatory staff MFA and organisation isolation (D04, K03).
4. Company onboarding, approval authority and publisher activation (D05).
5. Editorial decisions, version ownership, rights, correction and withdrawal (D06, K02, K06).
6. Reader fields, retention, access/export/deletion, consent and privacy owner (D11, R01–R05).
7. Stage 1 owned-site scope, claim approval and the minimum publication receipt (D09, K01).
8. Timezone and scheduling rules, edit/cancellation authority and DST handling (D10, K05).
9. Foundation hosting, database/ORM, auth, private media, transactional email and operational owners (D12 and [technical options](04-tech-options.md)). Decide queue operating constraints now and its provider before P6.
10. Commercial boundary for Phases 2–6. Approve package/GST, payments and ledger policies when ready, or explicitly defer commercial execution and unapproved offers to P7 (D07, D08, K04).

## Phase 2B · local layout approval

The owner approved the move into frontend/ on a local branch and a backend scaffold conditional on the Part 1 checks. The local move is committed. Merging, pushing and the Vercel Root Directory change remain with the owner. The five tracked .idea/ files stay at the repository root untouched.

Whether to untrack .idea/ is a separate, later decision.

## Phase 2C · dependency remediation, 7 December 2026

| Decision | Evidence and action | Status |
|---|---|---|
| Apply the scoped dependency repairs locally | Four commits update the production frontend, Nest CLI and lint tooling. The frontend production audit fell from one critical, four high and one moderate finding to zero. The backend CLI high finding cleared. | Implemented on the local remediation branch |
| Backport the frontend production repair to main | Main retains the original root lockfile. The Windows Next.js production invocation meets a critical advisory’s prerequisites. Confirm the deployed serving mode and approve a dedicated hotfix independently of the monorepo merge. | Needs owner approval |
| Carry the Prisma production findings | The three high npm rows share one Effect advisory. Prisma's exact transitive pin blocks the fixed version. Track a compatible upstream release and assign an owner before deployment. | Needs owner approval |
| Track remaining development findings | There are 18 moderate and one low backend package finding and one low frontend finding. Review upstream Jest/coverage changes and the recent matcher patch. The package-level register records each chain and next step. | Needs owner approval |
| Set the PR 2.4 dependency policy | Confirm the triage owner, review cadence and the rule for exceptions to a production high/critical CI gate. | Needs owner approval |

See the [Phase 2C advisory and verification register](20-dependency-triage.md).
## Phase 2D · promotion and PR 2.2 decisions, 9 December 2026

| Question | Evidence or proposed owner default | Status |
|---|---|---|
| Promote the main security backport? | Local hotfix/next-security-main at bc2c83b contains only the two root npm files. Group A matches exactly. Production audit has zero critical/high and one moderate. No conflicts in the aborted trial onto 5d5092b. Recommend hotfix first. | Prepared locally – needs owner approval to promote |
| Change the frontend build root and promote the stack? | First confirm live status, branch, plans and previous deployment. Test a separate project before changing the production root. Preserve the pure-rename commit. | Needs owner approval |
| Accept the Prisma advisory? | Clean runtime trace showed zero loads of either affected package on startup/liveness/degraded readiness. The CLI loaded both. Wait for a fixed compatible pin before production or require a written, expiring risk exception. | Needs owner approval; no exception granted |
| ADR-002 identity choice | Proposed Better Auth in Nest with DB sessions and individual invited staff after compatibility and recovery tests. Hosted Auth0 is the alternative if operational, residency and plan requirements favour it. | Open – owner must choose before PR 2.2 |
| ADR-006 domain and cookie topology | Owned sibling hosts for browser-side private data. Prefer a fixed same-origin proxy if private SSR is needed or a custom domain is unavailable. Approve staging and test email separately. | Open – domain ownership unconfirmed |
| Who is accountable? | Product Owner until reassigned for company verification, membership and staff grants, account recovery, privacy/retention and operations. Confirm delegated boundaries, staff MFA/recovery and the owner of the security exception process. | Provisionally approved – pending owner confirmation |

[Promotion plan and hotfix checks](21-promotion-plan.md) · [Prisma evidence](22-prisma-advisory-analysis.md) · [Proposed PR 2.2 decisions and tests](23-pr-2-2-decision-pack.md).

## Historical PR 2.2a library evaluation · provisional owner defaults

| Decision | Status |
|---|---|
| Better Auth only if the mandatory spike gates pass; alternatives are Auth0 or a thin integration of established primitives. | Provisionally approved – pending owner confirmation |
| Localhost web/API on different ports, configurable cookies. Domain choice and staging/production topology remain open under ADR-006. | Provisionally approved – pending owner confirmation |
| Require verified email before login or session issuance, stronger than the spec's privileged-access minimum. | Provisionally approved – pending owner confirmation |
| Test-only capture behind MailPort, rejected at production startup; defer Resend. | Provisionally approved – pending owner confirmation |
| Defer staff TOTP, invitations, first administrator, roles and organisations to 2.2b. | Provisionally approved – pending owner confirmation |
| Every verified active user is a Reader. Client and staff capabilities require future membership or grants. | Provisionally approved – pending owner confirmation |
| Product Owner holds recovery, role grants and operations until reassigned. | Provisionally approved – pending owner confirmation |

**Spike outcome · STOP.** The conditional approval has not taken effect. Require PostgreSQL-backed evidence for B/F/K and a reviewed verification-token consumption design for E. The existing reset behaviour and audit delta alone do not clear the gate.

## Historical PR 2.2a library retest · owner defaults

| Decision | Status |
|---|---|
| Exactly one Better Auth retest. Any further spike requires owner direction. | Provisionally approved - pending owner confirmation |
| Both verification and reset require a PostgreSQL-recorded atomic consumption. Reject sequential and concurrent replay, expiry and suspension. No duplicate state, session or audit effect. | Provisionally approved - pending owner confirmation |
| Email opens a web page; token consumption requires POST. The library verification GET must remain inaccessible. | Provisionally approved - pending owner confirmation |
| Accept the library default scrypt only if actual parameters meet current OWASP guidance. Otherwise configure and benchmark Argon2id. V3 §11B gives Argon2id as an example. | Provisionally approved - pending owner confirmation |
| Use distinct localhost ports. Staging/production topology remains open under ADR-006. | Provisionally approved - pending owner confirmation |
| Verified email and active status are mandatory before issuing any session. | Provisionally approved - pending owner confirmation |

**Historical Better Auth decision · STOP.** The PostgreSQL challenge tests passed, but the failed audit insert left a session. This closed the candidate. The subsequent owner selection and fallback result appear above.


## Increment 3 implementation choices

Organisation status uses the task's pending_verification spelling through a forward enum rename. Duplicate create means replay of the same session-user/Idempotency-Key/body, not a business claim that names identify legal entities. No evidence rules are selected; verification records a free-text note only. The current endpoints decide initial pending verification; reopening or re-verifying is not implemented and needs a separate decision. The four owner-open decisions above remain open. Pending release submission is denied in a tested reusable policy, not a new release endpoint.


## Increment 4 partial scope

Invitation lifetime remains open; no issuance/reissue or delivery endpoint is enabled and no value is borrowed from auth challenges. Acceptance tests use explicit fixture expiries. Owner can grant/revoke Contributor submit and revoke scoped memberships under the current task's authority. Last Owner removal is prevented, including concurrent attempts; ownership transfer and role demotion remain out of scope. The four named staff decisions stay open. Selected identity has no TOTP/backup codes, so Task 4 remains blocked rather than replaced with custom MFA.

## Phase 2E-c owner decisions — 2026-12-09 UTC

This continuation supersedes old increment-4/5 stop reasons; historical results remain historical.

| Decision | Scope | Status |
|---|---|---|
| A | Invitation lifetime 7 days; configurable startup-validated TTL, at most one active organisation/email invite; atomic reissue invalidation. Proposed technical validation bounds: 60–2,592,000 seconds (1 minute–30 days), not new policy. | Provisionally approved - pending owner confirmation |
| B | TOTP RFC 6238 on existing thin NestJS layer, evaluated maintained library, separate encryption key, hashed single-use backup codes. No disable/reset/recovery endpoint or applied recent-MFA window. | Provisionally approved - pending owner confirmation |
| C | Supplied V3 and V3_1 paths are literal placeholders; neither identifies two available files. PDF diff not run: files not available. | Unverified; no inferred specification equality |

Still open: (1) staff role/exception grant/revoke authority and Super Admin/Administrator mapping; (2) single-operator approvals; (3) staff recovery proof/reviewers; (4) fresh-MFA actions/window; (5) organisation verification evidence/reopening. No staff-invite, staff-role mutation or recovery workflow is authorised. MFA technical proposals and key custody remain subject to owner review, not invented operating policy. Bootstrap findings and mixed historical approval wording are in docs/30; no bootstrap fix is made.

## Increment 5 technical proposals — 2026-12-09 UTC

MFA_OPTIONS centralises proposed implementation constants (docs/31): SHA-1/six digits/30 seconds, one adjacent step each way, 20 secret bytes, ten-minute pending validity, ten independent 128-bit backup codes, five user and twenty IP failures per five minutes. These are technical proposals, not business policy. Dedicated MFA key is mandatory locally as well as in production to prevent ephemeral-key data loss. Confirm consumes a step and clears session assurance; verify separately rotates the cookie. Original session expiry is retained. Key custodian/rotation operational approval remains open; no rotation tooling/recovery is inferred.
