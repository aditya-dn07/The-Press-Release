# PR 2.2b · staff access and organisation membership

## Current Phase 2E-c closeout · 2026-12-09 UTC

This section supersedes prior incremental stop reasons below. Backend-only closeout continues from b3a15d2 on the existing local branch. Decisions A (seven-day invitations/configurable TTL/atomic reissue) and B (TOTP and hashed backup codes on thin NestJS, separate encryption key) are **Provisionally approved - pending owner confirmation**. Contributor invitation issue/reissue/list/revoke/delivery and real staff MFA are implemented; pre-commit verification passed 76 unit/43 e2e. [Final verification](32-pr-2-2b-closeout-verification.md) · [MFA design](31-mfa-design.md)

Five decisions remain open:

1. Staff role/exception grant/revoke authority and Super Admin (11B) versus Administrator (8/14) mapping.
2. Single-operator approvals.
3. Staff account recovery proof and reviewers.
4. Fresh-MFA actions and time window.
5. Organisation verification evidence and reopening rules.

No staff invite/grant/revoke or recovery endpoint, MFA disable/reset, recent-MFA action/window, frontend page or PR 2.3 is built. Loss of both device and backup codes locks out staff pending recovery policy. Current assurance comes from actual factor checks, never test-written session assurance. Test staff assignment fixtures remain the only staff provisioning in HTTP tests. First-Administrator CLI production code is unchanged; its ten-process review and mixed historical approval wording are in docs/30. Decision C paths are placeholders: V3_1 diff **not run: files not available**. Proposed technical limits/key custody remain review items, not invented policy.

## Historical continuation · 9 December 2026

**This section supersedes broader historical proposals below.** Owner accepted `74ba308` without reset. Backend and docs only; “PR” labels local work, not a platform action. Thin NestJS identity remains. No new bootstrap, staff invite issuance, staff-role grant/revoke endpoint, MFA reset or recovery workflow is authorised. The bootstrap already present at the accepted tip remains unchanged.

Four owner decisions remain **open**:

1. Staff role/exception grant and revocation authority, including Super Admin/Admin (§11B p. 18) versus Administrator (§8 p. 12, §14 p. 23).
2. Single-operator approvals.
3. Staff recovery proof and reviewers.
4. Fresh-MFA actions and time window.

**Policies proposed by the assistant, not approved:** historical grantor/reviewer names, single-operator contingencies, recovery procedure and assurance lifetime below remain proposals. None of these four decisions is approved by this continuation.

Increment 2 implements the code catalogue mirrored in docs/13, current-database guards, staff assignment revocation metadata and tenant helper; verified locally: typecheck/lint/build passed, 42 unit and 20 e2e tests passed. Increment 3 adds pending organisation activation and verification. Increment 4 plans Contributor invitations/team control; invitation lifetime remains open and is not borrowed from auth token expiry. Verification evidence policy also remains open.

Increment 5 is **blocked by its explicit stop condition**: the selected thin NestJS identity layer has no TOTP/backup-code support. Better Auth's documented plugin belonged to the rejected spike, not the landed layer. No replacement identity or custom factor flow is built. Staff permissions deny without session assurance, which no endpoint can mint. Reader sessions retain the existing Reader boundary; enrolment-only sessions, real factor checks and until-MFA elevation are not delivered. No recent-MFA window is set or applied. [Verification](29-pr-2-2b-verification.md)

**Historical status · Recommended defaults approved. Local implementation started from `3198029`.** The Reader authentication baseline is `6ab99d8`. Local increments cover membership storage and reads, then the first Administrator bootstrap. The table below retains the exit checks for the full PR. [Decision log](02-decision-log.md) · [Recorded authentication baseline](26-pr-2-2a-verification.md)

## Decisions for the owner, in priority order

The owner approved the recommended starting points below. The [decision log](02-decision-log.md) distinguishes those defaults from the named authorities, recovery rules, grant procedures and deployment decisions that still need approval.

| Rank | Question and options | Recommended starting point and reason | Blocks |
|---|---|---|---|
| 1 | Who may bootstrap the first Administrator? Choose a controlled, single-use operator command for an identified verified account, or a separately controlled provisioning job. Who witnesses and reviews it? | Use a local operator command with an explicit account ID, an empty-admin precondition and an audit record. Require MFA enrolment before the first privileged operation. A second attempt must fail, including concurrent attempts. | Bootstrap and first privileged session |
| 2 | Who may invite staff, assign Administrator or Editor, delegate publication, and revoke grants? May one administrator approve another administrator or their own elevation? | Product Owner designates named Administrators. Prohibit self-elevation. Prefer independent approval for Administrator grants where two authorised people exist. Agree a documented single-operator contingency if needed. Keep the existing named Editor publication exception separate from scheduling and withdrawal. | Staff invitation and permission writes |
| 3 | How should staff enrol, replace or recover TOTP? Choose single-use recovery codes, an operator-assisted process, or both. Who authorises loss-of-factor recovery, and what counts as acceptable proof? | Require verified email and completed TOTP enrolment for every staff account. Propose one-use recovery codes and supervised re-enrolment for total factor loss. Revoke affected sessions and audit recovery. Owner must approve proof, reviewers, assurance lifetime and when a fresh challenge is required. | MFA, recovery and staff-session tests |
| 4 | Who admits a first Client Owner and additional members? Can a verified Reader create a pending organisation directly, or must an operator approve the initial membership? Who can transfer ownership or close an organisation? | Propose linking the same verified Reader to a pending organisation. Keep Administrator verification separate. Use explicit owner invitations for additional members. Require atomic transfer or approved closure before removing the last Owner. Confirm who can authorise closure and whether one user may belong to multiple organisations. | Tenant creation, invitations, last-owner protection and visibility |
| 5 | How should staff and member invitations be bound, expire, be reissued and be delivered during local development? | Bind invitations to the intended verified address, role and applicable organisation. Reissue invalidates the prior invitation. Continue with the test mailbox for local acceptance. Owner sets invitation lifetime and approves reissue authority and channel before live delivery. | Invitation contract and acceptance tests |
| 6 | Who owns TOTP key custody, audit review and emergency recovery? Which production prerequisites require separate sign-off? | Name an operations owner and deputy. Agree custody and rotation for factor-encryption keys, access review and recovery escalation. Keep cross-border processing, retention, sender/domain, production topology and shared rate limiting open for deployment review. | Factor handling before implementation, hosted operations before promotion |

## Proposed work and exit checks

### First Administrator bootstrap · local verification after `a7df306`

The local operator command accepts an explicit active, email-verified user UUID. In one PostgreSQL transaction it serialises writers to the staff assignment table, checks both current Administrators and the permanent bootstrap event, locks the eligible account, assigns Administrator pending MFA, invalidates existing sessions and records the event. The append-only event has a partial unique index. Later removal of the assignment therefore leaves the command closed. [Operator instructions](../backend/README.md#first-administrator--local-operator-command) · [PostgreSQL 17 lock modes, checked 9 December 2026](https://www.postgresql.org/docs/17/explicit-locking.html)

| Disposable PostgreSQL check | Observed result |
|---|---|
| Force the bootstrap audit insert to fail | CLI exited 1. An independent connection counted zero staff assignments and zero bootstrap events. The target's previous session still returned 200 from /me. |
| Release two concurrent operator processes targeting different verified users | The test observed both connections waiting in pg_locks before release. One command exited 0 and one exited 1. Exactly one Administrator pending MFA and one audit event for the winning account persisted. |
| Check the two accounts after commit | The winner's old session returned 401. The other account's session returned 200. A new login for the winner still identified the session as Reader. |
| Try existing Administrator and consumed-bootstrap cases | An existing Administrator closed the command even without a bootstrap event. In the success case, removing the assignment in the fixture and retrying also returned a refusal. |

Typecheck, lint and build passed. Jest passed 27 unit and 18 end-to-end tests. The operator, witness, recovery proof, reviewers and subsequent grant authority remain owner decisions. [Regression test](../backend/test/auth.e2e.cjs) · [Migration](../backend/prisma/migrations/202612090004_first_admin_bootstrap/migration.sql)

### Organisation memberships and remaining scope

**First increment verified locally.** Backend typecheck, lint and build passed, along with 27 unit and 17 end-to-end tests. Disposable PostgreSQL tests migrated an empty database and a seeded 2.1 database upgraded through 2.2a. A verified 2.2a account could log in after the membership migration and initially had an empty list. In separate synthetic organisations, a Reader saw only their own active role, including when the query named another user or organisation. Revocation removed the entry on the next request. Duplicate membership failed at the database constraint. Memberships in these tests were database fixtures. The public API exposes the session-scoped read only. [Membership regression tests](../backend/test/auth.e2e.cjs)

| Order | Proposed backend change | Evidence required for acceptance |
|---|---|---|
| 1. Extend identity | Add reviewed forward-only schema for organisations, unique organisation/user memberships, named staff grants, scoped permission exceptions, purpose-bound invites, staff factors, recovery-code digests and session MFA assurance. Retain the existing user ID. Keep factor secrets encrypted and out of logs, APIs and audit payloads. | Apply from empty and from populated 2.2a. Repeat deploy with nothing pending. Existing verified Reader can still log in. Duplicated membership fails. New timestamps use UTC. |
| 2. Establish staff identity | Propose restricted bootstrap plus invitation issue, accept and revoke operations. Staff enrol and challenge with TOTP. Recovery is a separately authorised operation. Password reset alone cannot establish staff assurance. | Concurrent bootstrap yields at most one first admin. Wrong-account, expired, revoked, repeated and simultaneous invite acceptance cannot add extra grants. Pending enrolment, a Reader-only session, invalid TOTP and a reused recovery code all fail privileged checks. |
| 3. Attach client access | Expose service operations for organisation creation/join, member invite and revocation, ownership transfer and the per-member submit grant. Maintain pending/verified organisation status separately from staff and membership status. | One Reader ID remains after activation. Exercise Owner and Contributor in two organisations. A caller-supplied organisation or member ID cannot cross tenants. The final Owner survives concurrent removals or transfers. Private Reader data stays personal. |
| 4. Enforce current authority | Nest guards resolve session, active status and staff MFA. Services load current membership, role and named exceptions in the requested scope. Gate future actions through those predicates. | Owner can grant submit only within their organisation. Contributor lacks submit by default. Pending verification blocks submit even with a grant. Only an Administrator can verify. An Editor with a named publish grant still lacks schedule/withdraw authority. Exercise these predicates without implementing releases. Revocation or suspension takes effect on the next protected operation. |
| 5. Preserve atomic audit | Use the same PostgreSQL transaction for sensitive invitation, membership, grant, bootstrap, factor and recovery mutations and their audit events. Rotate or invalidate affected session assurance when privileges change. | Force an audit insert failure during grant and MFA/session elevation. Independent reads must show the previous grant and session assurance, zero new success events and no elevated cookie. Retry after removing the fault and prove exactly one successful change. Retain the 2.2a login rollback and single-use challenge tests. |

**Review boundary.** Proposed operations cover staff access and organisation authority in NestJS. Public or panel UI, actual submission/review/publication, bookmarks, commercial features, external mail, hosted topology and deployments belong to their respective phases. A named staff role confers no access to another Reader's bookmarks or history. Organisation verification evidence, privacy retention periods and legal wording remain open. Run backend typecheck, lint, build, unit and disposable PostgreSQL end-to-end tests before declaring any proposed capability implemented.

[Permission matrix](13-permission-matrix.md) · [Data model](12-data-model.md) · [Privacy](14-privacy-data-map.md) · [Session topology](adr/ADR-006-cross-origin-sessions-and-domains.md)


## Increment 3 progress

Publisher activation, member-only read, and initial verification/rejection endpoints verified locally: typecheck/lint/build passed, 48 unit and 24 e2e tests passed. Same Reader ID becomes Client Owner, preserving Reader records and /me. Request idempotency prevents duplicate replay, including concurrent requests. Verification requires current assured org.verify and denies self-verification. Pending submit policy is unit-tested for PR 2.3; no release schema is added. Evidence policy and reopening/reverification remain open. No MFA enrolment/challenge workflow is claimed.


## Increment 4 partial progress and increment 5 stop

Team acceptance, Contributor submit flag, revocation and last-Owner protection are verified locally: typecheck/lint/build passed, 48 unit and 30 e2e tests passed. Invitations are currently fixture-only: issuance/reissue and MailPort invitation delivery remain blocked by the open lifetime. Acceptance checks purpose, current verified matching email, inviter authority, exact organisation, expiry, revocation and atomic single use. Ownership transfer/demotion is out of scope. No invitation lifetime is inferred from 2.2a.

Task 4 / increment 5 remains stopped: no selected-layer TOTP or backup-code support. Consequently no enrolment-only restricted session, actual wrong/replay/expiry-code tests, backup-code race tests or until-MFA login elevation can be claimed. There is no HTTP MFA disable/reset/recovery endpoint. No TOTP secret is collected or encrypted; no backup code is generated. The assurance field/helper and privileged default-denial are preparatory permission work only. All four owner-open decisions remain open.

## Closeout recheck — 2026-12-09 UTC

The current owner continuation provisionally authorises 7-day invitation issuance and real TOTP/backup codes on thin NestJS; older stop reasons above are historical, superseded only for these authorised tasks. Five decisions stay open: staff role/exception authority and Super Admin mapping; single-operator approvals; recovery proof/reviewers; fresh-MFA actions/window; verification evidence/reopening. No staff invitation/role mutation/recovery endpoint is added. Decision C placeholders prevent the two-PDF check. Bootstrap approval wording is reported in docs/30, not silently interpreted as named operating authority.

Official [PostgreSQL 17 explicit locking](https://www.postgresql.org/docs/17/explicit-locking.html) re-read 2026-12-09: table lock conflict modes and row locks support the described serialization. Ten-process bootstrap behaviour is locally proved in docs/30/32; official docs alone do not establish application atomicity. Future workflow table rows are proposals, not implemented claims.

## Increment 4 closeout progress

Invitation issuance/reissue, list, revoke and MailPort delivery implemented and locally tested. Seven-day lifetime comes from decision A; prior lifetime stop is superseded. Ten concurrent accepts yield one success. DB index enforces one unterminated slot per organisation/email; TTL and per-organisation shared budget are documented technical settings. 52 unit/33 e2e passed before commit. Scope remains backend-only; no frontend invite page or staff issuance. The five decisions listed in the closeout recheck remain open. MFA results will be recorded separately.
