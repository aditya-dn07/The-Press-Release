# Data model and release transitions

Target model for §10 and §§3A–3C, with local implementation status by PR. Region and Industry arrived in 2.1. The physical Reader authentication schema arrived in `6ab99d8`. The ERD includes future organisation, staff, release and reader features.

## Relationships

```mermaid
erDiagram
    USER ||--o| CREDENTIAL : authenticates
    USER ||--o{ AUTH_CHALLENGE : receives
    USER ||--o{ SESSION : holds
    USER ||--o{ STAFF_GRANT : receives
    USER ||--o{ MEMBERSHIP : joins
    ORGANISATION ||--o{ MEMBERSHIP : scopes
    USER ||--o| READER_PROFILE : owns
    USER ||--o{ BOOKMARK : saves
    RELEASE ||--o{ BOOKMARK : identifies
    USER ||--o{ FOLLOW : follows
    USER ||--o| READER_PREFERENCE : configures
    USER ||--o{ CONSENT_EVENT : records
    ORGANISATION ||--o{ RELEASE : owns
    ORGANISATION ||--o{ CONTACT : provides
    RELEASE ||--o{ RELEASE_VERSION : snapshots
    RELEASE_VERSION ||--o{ REVIEW_RECORD : reviewed
    RELEASE_VERSION ||--o{ RELEASE_TAXONOMY : classified
    REGION ||--o{ RELEASE_TAXONOMY : locates
    INDUSTRY ||--o{ RELEASE_TAXONOMY : classifies
    RELEASE_VERSION ||--o{ VERSION_MEDIA : displays
    MEDIA_ASSET ||--o{ VERSION_MEDIA : appears
    RELEASE_VERSION ||--o{ PUBLISH_JOB : schedules
    RELEASE_VERSION ||--o| PUBLICATION : publishes
    PUBLICATION ||--o{ NOTIFICATION : triggers
    ORGANISATION ||--o{ ENTITLEMENT : holds
    PACKAGE ||--o{ ENTITLEMENT : defines
    ORGANISATION ||--o{ PAYMENT : pays
    PAYMENT ||--o{ CREDIT_ENTRY : accounts
    PAYMENT ||--o{ INVOICE : documents
    RELEASE ||--o{ RELEASE_TARGET : requests
    DESTINATION ||--o{ RELEASE_TARGET : identifies
    RELEASE_TARGET ||--o{ DELIVERY : attempts
    DELIVERY ||--o{ PLACEMENT : evidences
    PUBLICATION ||--o{ REPORT : documents
    USER ||--o{ AUDIT_EVENT : acts
```

## Keys, ownership and delivery sequence

Use UUID PKs, explicit FKs and `timestamptz` for every instant. Keep DB sessions in UTC, show NZ times in Pacific/Auckland. Every client-owned row carries non-null `organisation_id`, including version links, media, review, jobs, invoices, reports and organisation notifications/audit. Use composite FKs to unique parent `(organisation_id,id)` so a child cannot cross tenants. Global events and personal reader records have separate scope; never infer personal ownership from organisation membership.

| PR / table | Key fields and constraints |
|---|---|
| 2.1 Region · implemented | Database-generated UUID, two-character country, slug, name, createdAt and updatedAt (timestamptz). Unique country/slug. Seed 16 NZ values. |
| 2.1 Industry · implemented | Database-generated UUID, unique slug, name, createdAt and updatedAt (timestamptz). The two fixtures use placeholder- slugs and [Placeholder] names. The earlier proposed is_placeholder field is outside this PR's model. |
| 2.2a auth_user / credential · implemented | UUID, canonical unique email, name, status, emailVerifiedAt and createdAt. One password verifier per user keyed by userId. |
| 2.2b organisation · first increment | UUID, name, creation time and verification status (pending by default). Verification operations, public newsroom fields, closure and their audit requirements remain planned. |
| 2.2b organisation_membership · first increment | Composite organisation/user primary key, Client Owner or Contributor role, creation time and nullable revocation time. Both foreign keys restrict deletion. The scoped lookup returns active rows only. Membership admission, last-owner rules and submit exceptions remain planned. |
| 2.2b staff_assignment · first Administrator | One assignment per user, with an FK to auth_user and a UTC creation timestamp. The current SQL CHECKs permit only administrator and pending_mfa. A partial unique index permits a single first_admin_bootstrapped action across the append-only audit history. Staff MFA, other grants and named publish exceptions remain future work. |
| 2.2a auth_session / auth_challenge · implemented | Unique keyed digests, user FK and expiry. Sessions store creation time and are deleted on revocation. Each challenge has a purpose and nullable consumedAt. Session MFA assurance is proposed for 2.2b. |
| 2.3 release | Organisation, creator, slug unique in public namespace, status, private editable content, revision counter, current approved/public version references, created/updated, withdrawn_reason, withdrawn_by, withdrawn_at, public removal mode. Withdrawal fields required together. One stable article ID is the release PK. |
| 2.3 release_version | Organisation/release, immutable snapshot of submitted headline, summary, body, language/type, byline, contact, boilerplate, categories, media, SEO, declarations and proposed date. Unique release/version number. Insert on submit/resubmit in same transaction as state change. DB grants/trigger prevent UPDATE/DELETE of submitted snapshots through application roles. |
| 2.3 review_record | Organisation, reviewed version FK, reviewer, assignment, checklist, action, reason/comments, client response link, UTC event time. Append subsequent comments/responses; reject/request-changes requires a reason. |
| 2.3 contact / media_asset / version_media | Organisation-owned contact library, media contact details and boilerplate. Asset has storage key unique, MIME, size/dimensions, caption/alt, uploader, rights and validation state. Version/asset pair unique, ordered. Preview grants lock to one private revision and expire/revoke. |
| 2.3 release_taxonomy | Organisation/version plus industry, region or future topic/tag/place reference. Unique version/target, valid FK for target type. Country/region/city hierarchy, topic and tag catalogues are managed references; city belongs to region. |
| 2.3 reader_profile / reader_preference | One per user. Optional avatar/location, visibility controls; topic choices and alert frequency. Newsletter consent is tracked separately. No required phone or business fields. |
| 2.3 bookmark / follow | Private bookmark unique (user_id, article_id), saved_at. Follow unique (user_id, target_type, target_id), created_at. Target types company, industry and place; enforce a real target via typed FKs or target registry. Retain withdrawn bookmark tombstone with no story body. |
| 2.2a audit_event · implemented | UUID, nullable actor and object UUIDs, action and createdAt. The PostgreSQL trigger rejects UPDATE, DELETE and TRUNCATE. |
| 2.3 consent_event / expanded audit coverage · proposed | Immutable consent purpose, notice version, choice, subject and time. Extend audit coverage to later domain actions as they arrive. Adviser to decide attribution on erasure. |
| 2.4 integration fixtures | Repeat 2.1 reference seed and add synthetic multi-organisation, permission, lifecycle and reader test scenarios; validate isolation, integrity and health. No live reader data. |
| P6 publish_job / publication | Organisation, approved revision, UTC due time, entered timezone, job key unique, lock/attempt/error/cancellation fields. At most one live job per release. Publication records one outcome per idempotency key and one current public revision per release, permalink, time and status. |
| P4–6 notification | Recipient, organisation for client events, triggering event, channel/template, send state, attempts/error/sent_at. Unique logical recipient/event/channel. Reader-only notices are user-scoped. |
| P7 package / entitlement | Global versioned package/limits/GST configuration. Organisation entitlement links package version and validity. Commercial terms remain open. |
| P7 payment / credit_entry / invoice | Organisation, provider reference and unique event reference, state, currency/amount; append-only credit movements for purchases/reservations/use/refunds/expiry; invoice number, buyer, line items, tax and credit-note links. Reconcile within transaction. |
| P8 destination / release_target / delivery / placement / report | Global approved destination/agreement state; organisation-owned release selection and entitlement; unique delivery attempt/reference, response/status/retries; confirmed URL/method/check time; report reconciles evidence. P6 receipt comes directly from publication. |
| Later reading_list / reading_list_item / reading_history | Private user-owned named collection and unique list/article items. Optional user-controlled history has clear/disable controls. Defer collection and retention design. |

## Database enforcement in V3

**Superseded by V3:** the earlier root-app migration executor. The ERD, tenant boundaries, versioned approval and privacy rules above carry forward. PostgreSQL remains the final consistency boundary for concurrent writes.

| Location | Constraints and responsibility | Verification in the relevant PR |
|---|---|---|
| `backend/prisma/schema.prisma` | UUID primary keys, nullability, enums, `@db.Timestamptz(6)`, ordinary indexes, composite unique keys, FKs and explicit deletion behaviour. Declare unique country/slug, organisation/member, release/version and bookmark user/article. Use composite (organisation_id,parent_id) relations to matching tenant-qualified parent keys. Review records reference the exact submission version. | Migrate from empty and inspect the resulting constraints. Reject duplicates and cross-organisation/version mismatches using DB writes. |
| Schema plus reviewed SQL | For polymorphic follows use three nullable typed FKs (company/industry/location), a discriminator and a SQL CHECK enforcing exactly the matching FK. Use one partial unique (user, typed target) index for each type. Together they enforce uniqueness of (user, type, target) without orphan targets. Use the same discipline on typed taxonomy links. | Reject duplicate follows under concurrency, dangling targets and invalid combinations. |
| Hand-edited migration SQL | CHECK withdrawal reason/actor/time as a unit and required in withdrawn state. Partial unique indexes for one active schedule/current publication. Guard immutable submission versions and append-only audits with privileges and database triggers; separate runtime and migration roles. Commit SQL with generated migrations and review drift against a recreated database. | Attempt UPDATE/DELETE with runtime role; reject invalid withdrawal, duplicate live schedule and a second current publication. |
| NestJS service transaction | Resolve actor and tenant, lock release/expected revision, verify entitlement and state, snapshot content on submit/resubmit and append a versioned review/audit/outbox event in the appropriate transaction. Enforce last-owner transfer, published-only public access, personal reader scope and chosen schedule at execution. | Exercise simultaneous transitions, rollback and retries across two organisations. Verify unapproved bytes never reach public endpoints. |

### Delivery order

PR 2.1 delivered the local scaffold and reference schema. PR 2.2a delivered identity, credentials, sessions, challenges and the audit base. PR 2.2b proposes organisations, memberships and named staff permissions. PR 2.3 adds release versions, reviews, media, private reader data and their audit coverage. PR 2.4 owns wider integration fixtures, CI and first isolated staging deployments. [Implementation plan](05-implementation-plan.md)

## State machine

The service verifies the current session, organisation, role, verification and expected revision under a row lock (or conditional versioned write). Write review/approval, audit and notification intent atomically with status. The database supplies FK/unique/check constraints and immutable snapshots; a service authorises actors and evaluates timing/policy using current records. No generic status-edit endpoint. Public queries expose only the approved revision after successful publication.

| From → to | Actor | Required check or effect |
|---|---|---|
| New → Draft | Owner / assigned Contributor | Active membership, even pending verification. Private create/save/preview only. Fresh draft after rejection gets a new ID. |
| Draft → Submitted | Owner / member with can_submit | Administrator-verified organisation, valid fields, media and declarations. Freeze snapshot and enqueue once. |
| Submitted or Resubmitted → In Review | Assigned Editor / Administrator | MFA, assignment, current snapshot and eligible review state. |
| In Review → Changes Requested | Reviewer | Attach mandatory comments to exact version. Client edits private copy. |
| Changes Requested → Resubmitted | Owner / member with can_submit | Verified organisation, same release, new immutable version and response; preserve previous review. |
| In Review → Rejected | Reviewer | Reason mandatory. Terminal for this release. |
| In Review → Approved | Reviewer | Checklist complete, current reviewed snapshot, recorded approval and actor. |
| Approved → Scheduled | Administrator | Future valid UTC instant, timezone and live approval. Prevent duplicate active jobs. |
| Scheduled → Approved | Administrator | Cancel schedule; invalidate old job under lock. Rescheduling replaces the job after revalidation. |
| Approved → Published | Administrator / named Editor with explicit publish grant | Revalidate approval, revision and visibility in publish transaction. |
| Scheduled → Published | Authorised worker | Due UTC instant, active job, exact approved revision; atomic deduplication. |
| Published → Withdrawn/Unpublished | Administrator | Record reason, actor, time and removal mode. Invalidate article, caches, search, RSS, sitemap and listings. Normal public result is minimal HTTP 410/noindex without the article body. Legal removal suppresses even the public notice; private bookmark says Withdrawn. |

Edits after approval cannot silently replace an approved snapshot. Post-approval revision/re-review policy needs owner approval before introducing additional transitions. Withdrawn and Rejected have no outgoing transition here.

## Physical schema at `6ab99d8`

The team moved the audit base forward from 2.3 so registration, session and credential changes could share a transaction with the audit record. Prisma declares primary keys, user relations, digest and email uniqueness, and UTC-capable `timestamptz` fields. Reviewed SQL combines ordinary email uniqueness with a CHECK requiring lowercase, trimmed storage. Other CHECKs restrict account status and challenge purpose. An append-only trigger protects audit events. Session revocation deletes the row. A conditional challenge update checks purpose, expiry and consumption under an account lock within the action transaction.

The Better Auth after-hook failure belongs to the archived spike. The fallback regression now demonstrates rollback of the inserted session on audit failure. [Prisma schema](../backend/prisma/schema.prisma) · [Reviewed migration](../backend/prisma/migrations/202612090002_auth_core/migration.sql) · [Verification](26-pr-2-2a-verification.md)


## PR 2.2b increment 2 · physical changes

Forward migration `202612090005_permission_boundary` preserves accepted bootstrap records. `staff_assignment` gains composite `(userId,role)` primary key, nullable `granted_by` (legacy out-of-band bootstrap has no user actor), UTC `granted_at` backfilled from creation, and nullable UTC `revoked_at`. Prisma declares the composite key, subject/grantor FKs and timestamp types. Reviewed SQL permits Administrator/Editor only, bounds revocation after grant and preserves the pending_mfa CHECK and permanent bootstrap audit index. No role mutation endpoint is added.

`auth_session.mfa_verified_at` is nullable UTC assurance metadata. Prisma declares its type; reviewed SQL bounds a non-null value to session creation/expiry. Staff grants newer than assurance cannot use it. No endpoint writes assurance. Factor secrets/backup codes have no table because Task 4 is blocked. Org roles remain on membership. [Migration](../backend/prisma/migrations/202612090005_permission_boundary/migration.sql)


## Increment 3 · publisher activation

Migration `202612090006_publisher_activation` renames the existing enum value pending to **pending_verification**, preserving rows. Organisation adds nullable createdBy/creationKey (legacy fixtures lack these), and verificationBy/verificationAt/verificationNote. Prisma declares creator/verifier FKs, UTC timestamp and creator/key uniqueness; reviewed SQL requires each metadata group to be all-null or complete. Notes are free text only, never copied to audit. No evidence categories or rules are stored. Creation uses an account row lock, unique session-user/idempotency-key pair, nested Owner membership and audit in one transaction. Verification locks the target organisation and commits status, verifier, UTC time, note and audit together.


## Increment 4 · team storage and constraints

Migration `202612090007_organisation_team` adds membership can_submit, default false; Prisma declares boolean/default and reviewed SQL limits a true exception to Contributor. Org roles remain on membership. Membership writers lock the organisation, then reload the Owner and tenant permission. This serialises concurrent last-Owner checks; no ownership-transfer or role-demotion endpoint exists.

Prisma declares organisation_invitation UUID PK, organisation/inviter FKs, unique keyed digest, canonical email, purpose, UTC creation/expiry/consumption/revocation, and org/email lookup index. Reviewed SQL enforces canonical email, contributor_invite purpose and consumption/revocation times. Expiry has **no default** because invitation lifetime is open. This schema/acceptance supports fixtures; issuance/delivery is not enabled. Acceptance matches verified session email and exact organisation, checks current inviter Owner authority, and atomically consumes, admits a Contributor with can_submit=false and appends audit. An invite never overwrites active membership or demotes an Owner. Re-admitting a revoked Contributor clears prior submit authority.

AuditEvent gains nullable organisationId with Prisma/SQL FK. New organisation/team events populate it, with actor/object/action/time only; legacy append-only events remain untouched. No email, note, token or digest enters audit. No factor/backup-code table is introduced.

## Increment 4 closeout — invitation issuance

Implemented in migration 202612090008_invitation_issuance. Prisma declares invitation_rate (organisation FK/PK, UTC window start, count); hand-written reviewed SQL adds nonnegative count and the partial UNIQUE organisation_invitation_active_email on (organisationId,email) WHERE consumedAt IS NULL AND revokedAt IS NULL. PostgreSQL time-dependent expiry is deliberately not an index predicate: expired unused rows occupy the slot until reissue retires them. Migration preserves rows, deterministically revoking older duplicate slots by createdAt/id. Expired tokens still fail acceptance independently.

Issuance locks actor then organisation, reloads Owner authority, updates DB-backed organisation budget, retires every previous unconsumed/unrevoked token for that email, inserts only the new keyed hash and audits in one transaction. Rollback restores old token on audit failure. Expiry is set from startup-validated configuration, no database default. Issued/reissued/revoked/accepted audit events contain actor, organisation and invitation UUID only. Mail is handed to local MailPort after commit; no durable external-delivery guarantee is claimed.

## Increment 5 schema and cryptographic boundary

Migration 202612090009_staff_mfa adds Prisma-declared auth_session.restricted and assurance_level plus existing mfa_verified_at. It resets preparatory fixture-written assurance on upgrade and restricts sessions belonging to unrevoked staff. Reviewed SQL CHECK couples password assurance to null MFA time and mfa assurance to nonnull time/unrestricted state; prior MFA timestamp bounds remain. Rotation binds createdAt and mfaVerifiedAt to the same millisecond instant to respect PostgreSQL microsecond ordering constraints, preserves original expiry, inserts a fresh digest and deletes the old session atomically.

| Table | Prisma constraints | Reviewed hand-written SQL |
|---|---|---|
| mfa_credential | UUID PK; user FK with cascade; unique user_id/state (one pending and one active); encrypted_secret; UTC created_at/activated_at; BigInt last_accepted_step | state pending/active only; v1 envelope prefix; nonnegative-or-minus-one step; activation/state/timestamp consistency |
| mfa_backup_code | UUID PK; credential FK/cascade; unique credential_id/digest; nullable UTC used_at | Atomic UPDATE WHERE used_at IS NULL RETURNING for use, in the factor/session/audit transaction |
| mfa_attempt | Pseudonymous keyed-digest PK; kind; UTC window_started_at; failed_count | user/ip kind allowlist and nonnegative count; ordered row locks plus conflict-safe insertion implement shared fixed-window counters |

MFA secret is an AES-256-GCM v1 envelope, not a plaintext field. IV and tag are per-record envelope values; AAD binds user and credential UUIDs. Backups are domain-separated SHA-256 hashes of independent 128-bit CSPRNG values. User locks serialize factor mutations and concurrent backup use. Pending restart deletes only pending; successful replacement deletes old active credential/codes, invalidates other sessions and clears confirming-session assurance. Staff assignment's legacy pending_mfa state is retained; effective staff means an unrevoked assignment, and active factor/session assurance are separate runtime requirements, not a new role-grant policy. Rotation/key-retirement tooling is not built.
