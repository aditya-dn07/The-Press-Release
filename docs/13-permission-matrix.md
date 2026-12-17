# Proposed server permissions

The matrix below describes target grants. The first 2.2b increment builds on the Reader authentication boundary at `6ab99d8`. A signed-in Reader can list their own active organisation memberships. Listing a membership grants no staff or publication permissions. [PR 2.2b scope](28-pr-2-2b-scope-and-decisions.md)

G = Guest, R = Registered Reader, O = Client Owner, C = Client Contributor, E = Editor/Reviewer, A = Administrator. ✓ is a default grant in scope; * is an explicit per-member or named grant. A dash denies. Client roles share their personal Reader identity. Staff can use their own reader account if entitled; staff privileges never grant access to someone else's bookmarks, follows or history.

| Permission | G | R | O | C | E | A | Scope and sensitive audit event |
|---|---|---|---|---|---|---|---|
| public.read | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Approved published version, active newsroom or withdrawal notice. |
| reader.profile/edit, bookmark.write, follow.write, preference.write | — | ✓ | ✓ | ✓ | — | — | Session subject only; record consent changes privately, avoid recording reading choices in general logs. |
| reader.export, reader.delete | — | ✓ | ✓ | ✓ | — | — | Reauthenticate subject; export.request/completed, deletion.pending/completed; check sole-owner transfer/closure. |
| publisher.activate | — | ✓ | ✓ | ✓ | — | — | Same user, no new identity; membership.request. |
| org.profile, org.invite, membership.submitGrant | — | — | ✓ | — | — | — | Own organisation; org.updated, member.invited, submit.granted/revoked with grantor and recipient. |
| org.verify | — | — | — | — | — | ✓ | Named Administrator, org.verified/denied. Evidence rules pending. |
| release.create/edit, release.preview, media.upload | — | — | ✓ | ✓ | — | — | Active organisation, assigned drafts for Contributor, editable version. Allowed pending verification; record draft edits and asset/preview grant. |
| release.submit/resubmit | — | — | ✓ | * | — | — | Owner may grant C per membership. Require verified organisation, lock revision; release.submitted/resubmitted. |
| receipt.read | — | — | ✓ | ✓ | — | ✓ | Own organisation, or separately authorised operational need for Administrator. Log privileged access. |
| release.review, release.approve, release.reject, release.requestChanges | — | — | — | — | ✓ | ✓ | Named MFA staff, assigned/authorised release and version. review.assigned/decided/escalated; attach version and reasons. |
| release.publish | — | — | — | — | * | ✓ | Administrator grants to named Editor only; grant/revoke and publication events. Exact approved version. |
| release.schedule/cancel, release.withdraw/legalRemove | — | — | — | — | — | ✓ | Approved revision or live publication, reason for withdrawal, record old/new schedule, removal mode and actor. |
| release.feature, taxonomy.manage | — | — | — | — | — | ✓ | Published item for feature/unfeature; record taxonomy and curation changes. |
| reader.aggregate, reader.suspend/restore | — | — | — | — | — | ✓ | Aggregate view by default, targeted account action with reason, reader.suspended/restored. No private reading records. |
| staff.grant/revoke, account.recover, audit.read | — | — | — | — | — | ✓ | Named operator, explicit operational need, MFA. Audit grant, recovery, privileged access/export. |

**Superseded by V3:** the shared frontend/server enforcement model. The frontend can hide disabled actions. NestJS is the authority for every operation.

**Enforcement points.** NestJS authentication and permission guards resolve the session, verify current staff MFA when required and reject absent capabilities on protected controllers. Services apply organisation-scoped predicates on every private read/write inside the relevant transaction, including previews, exports and signed media. Worker entry points call the same services with a restricted service identity. Derive personal user ID from session. For client data verify the active membership, exact organisation ID on parent and child, assignment and permission; ignore caller-supplied owner IDs as evidence. Global taxonomy and public reads use public visibility filters. Elevated cross-organisation staff work requires an explicit staff scope, assignment/operational permission and a recorded actor. Worker uses a scoped service identity and rechecks revision, approval and cancellation at execution. Private failures avoid exposing whether another tenant's ID exists.

Suspension, grant changes, owner transfer and revocation take effect on subsequent protected operations. Use transactions for ownership invariants and audit. Tests in later PRs must cover two organisations, expired sessions, revoked grants, unverified submit, stale revisions and default-denied staff access to private reading data. Product Owner until reassigned oversees grants and recovery, using the corresponding named role.

## Implemented Reader boundary at `6ab99d8`

Nest's global guard requires a current database session for unannotated routes and resolves an active, verified subject on each protected request. Public entry points cover health and the registration, verification, sign-in and reset flows. The owner of a session can inspect or revoke their own sessions. The service scopes mutations to that subject. An internal suspension action revokes sessions and outstanding challenges. Staff-facing suspension, staff MFA, role grants and tenant permissions remain future work. A Reader's private data stays scoped to that Reader when roles are added. [Auth tests](../backend/test/auth.e2e.cjs)


## PR 2.2b increment 2 · runtime enforcement

[Code catalogue](../backend/src/permissions/catalogue.ts) is the canonical runtime source, mirrored here rather than seeded: defaults travel with guards and cannot drift through an unapproved role-edit API. The earlier matrix describes targets; this section narrows current grants.

| Identity/role | Exact default permission keys |
|---|---|
| Personal Reader identity | reader.profile, reader.edit, bookmark.write, follow.write, preference.write, reader.export, reader.delete, publisher.activate |
| Own active Client Owner membership | org.profile, org.invite, membership.submitGrant, release.create, release.edit, release.preview, media.upload, release.submit, release.resubmit, receipt.read |
| Own active Contributor membership | org.profile, release.create, release.edit, release.preview, media.upload, receipt.read; submit/resubmit only with the forthcoming per-member flag |
| Assured Administrator | publisher.manage, article.manage, org.verify, receipt.read, release.review, release.approve, release.reject, release.requestChanges, release.publish, release.schedule, release.cancel, release.withdraw, release.legalRemove, release.feature, taxonomy.manage, reader.aggregate, reader.suspend, reader.restore, audit.read |
| Assured Editor | release.review, release.approve, release.reject, release.requestChanges |

public.read describes anonymous public access. Unknown keys deny. staff.grant, staff.revoke, account.recover and named Editor publication exceptions are deferred while owner decisions remain open. Contributor has no billing/admin/invite authority. Staff grants confer no private Reader/bookmark/history permissions; the person's own Reader identity is separate. Existing private-reader APIs beyond /me are not present. Receipt operations still require future operational scoping for staff.

After the default-deny session guard, the global permission guard reloads current status, session, memberships and staff assignments from our database on **every protected request**. @RequirePermission checks actions and exact route organisation. Services must repeat client scope with PermissionService.organisation, which returns an organisationId predicate and active membership; missing/non-member/revoked scope returns 404. Caller identity is never authority. Release tables, draft assignment and operational scope enforcement remain later work.

Staff actions require session MFA assurance. Only disposable test fixtures can currently populate it: Task 4 is blocked, so this is **not** a delivered MFA flow. The recent-MFA helper takes a future caller-supplied policy window and is applied to no endpoint.


## Increment 3 · organisation enforcement

POST /organisations requires publisher.activate on a verified current Reader. GET /organisations/:id requires exact active membership and org.profile in guard and service; non-member/absent gives 404. GET /me/organisations is session-scoped. Verification/rejection requires org.verify with current staff assurance, rechecked in the transaction. A creator or current Client Owner cannot verify their own organisation, even if a fixture also assigns Administrator. Evidence policy remains open. Staff assurance is fixture-only while Task 4 is blocked.

PR 2.3 must apply allowsClientRelease together with tenant, assignment and revision checks. Pending Owner/Contributor may create/edit/save/privately preview; pending submit/resubmit denies even with can_submit. Verified Owner or explicitly granted Contributor may submit when the later domain checks pass. No release table or endpoint is introduced.


## Increment 4 · team enforcement now

Owner-only org.invite gates member revocation; membership.submitGrant gates the per-Contributor can_submit change. Both exact-tenant guard and service checks reload current membership. Revocation and submit changes take effect on the next operation; no session token role cache is trusted. Last Owner removal returns 409, including concurrent self-removals. Role demotion/ownership transfer is out of scope, not an alternate bypass.

Invitation acceptance needs a verified signed-in session whose canonical email matches the purpose-bound token for that organisation. It checks the inviter is still an active, verified Owner. No Caller userId is accepted. The future issuance endpoint and MailPort invitation delivery remain blocked by the open lifetime decision; all acceptance tests use fixture invitations with explicit test expiries. No account-existence result or public invitation lookup endpoint is exposed. Contributor flag only permits verified-organisation submit/resubmit in the future release policy, never billing, admin or invites.

## Increment 4 closeout — enforced now

POST and GET /organisations/:id/invitations and DELETE /organisations/:id/invitations/:invitationId require org.invite and exact active Client Owner membership in guard and service. Contributor gets 403; nonmember and absent tenant share 404. Issuance accepts only client_contributor and queries no account existence. Acceptance remains a verified-email-bound backend POST. No staff invite or role write is exposed. Initial 100 most-recent invitation rows are returned to the Owner, without token/digest; pagination is a separately flagged limitation.

## Increment 5 enforced session permissions

Every unrevoked staff assignment, including bootstrap pending_mfa, requires real MFA. Password login creates restricted=true/password assurance. Dynamic checks also restrict a pre-existing Reader cookie if a staff fixture assignment is added afterward. Only GET /me, POST /auth/logout and the four MFA POST endpoints allow a restricted authenticated session. Reader, organisation, session-list and staff actions deny; public reading remains anonymous. These exceptions are explicit route metadata, not a permissive /auth prefix.

Enrolment confirm does not elevate the session. Successful /auth/mfa/verify rotates the token, invalidates the old row and writes mfa assurance/time. Current role revocation is loaded on the next operation; a grant newer than assurance requires another challenge. Begin AND confirm require existing MFA assurance if an active credential exists. Backup regeneration additionally requires a valid unused TOTP. Password reset leaves the factor intact and cannot establish staff assurance. No staff invite/grant/revoke, factor disable/reset/recovery or recent-MFA action/window is implemented. The reusable recent-MFA helper remains unapplied.

## Approved Phase 4B override

Owner alone submits, resubmits, recalls and deletes. Owner and Contributor may duplicate and work on any own-organisation draft; assigned-draft restrictions are deferred by owner approval. Historical can_submit flags remain stored/audited for compatibility but confer no submission permission in the canonical runtime catalogue. See DECISIONS.md.
