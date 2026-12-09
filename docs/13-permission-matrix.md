# Proposed server permissions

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

## PR 2.2a boundary

Currently the two health endpoints are public. Reader session and account checks are proposed. The target Nest default-deny guard resolves the session, reads the current user status on every protected request, rejects suspended or unverified identities, and supplies the verified Reader subject. No posted identity or role is authoritative. A mounted Express auth router can bypass Nest guards: expose only the approved contracted operations and perform required Nest/service checks there. Staff MFA, grants, organisation-scoped membership, staff invitations and first-admin provisioning remain 2.2b.

**V2 evidence:** the throwaway Nest guard resolved the session and loaded the current user from PostgreSQL on /me. Persisted suspension denied the next request. Session creation did not roll back on an audit-hook failure. Gate J stopped the implementation; permissions in the shipped scaffold remain as previously recorded.
