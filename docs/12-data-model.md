# Data model and release transitions

Design for specification §10 and §§3A–3C. PR 2.1 implements the local NestJS backend and a reference-only Prisma migration for Region and Industry on the scaffold branch. Later records below are proposals. The shared reader/client identity remains a target. Stage 1 covers owned-site publication.

## Relationships

```mermaid
erDiagram
    USER ||--o{ IDENTITY : authenticates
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
| 2.2 user / identity | User UUID, name, verified email and verification time, account state, registration and last activity. Identity FK user, unique issuer/subject. New organisation access retains the user ID. |
| 2.2 organisation | UUID, stable slug, display/legal name, business details as approved, website/social links, address, region, industry, verification status/decision actor/time, closure state. Active newsroom fields are publicly allowlisted. |
| 2.2 membership / staff_grant | Unique organisation/user; role, membership state, can_submit, grantor and grant time. Staff role and named publish exception independently keyed to user. Last-owner transfer/closure uses a transaction with an organisation lock. |
| 2.2 session | Opaque session reference/hash or provider handle, user, MFA assurance, issued/expiry/revoked instants. Never store raw recovery tokens in logs. Record sensitive grants from 2.2 through an audit boundary; introduce minimal durable security event storage in 2.2 if grants are enabled before the full 2.3 audit table. |
| 2.3 release | Organisation, creator, slug unique in public namespace, status, private editable content, revision counter, current approved/public version references, created/updated, withdrawn_reason, withdrawn_by, withdrawn_at, public removal mode. Withdrawal fields required together. One stable article ID is the release PK. |
| 2.3 release_version | Organisation/release, immutable snapshot of submitted headline, summary, body, language/type, byline, contact, boilerplate, categories, media, SEO, declarations and proposed date. Unique release/version number. Insert on submit/resubmit in same transaction as state change. DB grants/trigger prevent UPDATE/DELETE of submitted snapshots through application roles. |
| 2.3 review_record | Organisation, reviewed version FK, reviewer, assignment, checklist, action, reason/comments, client response link, UTC event time. Append subsequent comments/responses; reject/request-changes requires a reason. |
| 2.3 contact / media_asset / version_media | Organisation-owned contact library, media contact details and boilerplate. Asset has storage key unique, MIME, size/dimensions, caption/alt, uploader, rights and validation state. Version/asset pair unique, ordered. Preview grants lock to one private revision and expire/revoke. |
| 2.3 release_taxonomy | Organisation/version plus industry, region or future topic/tag/place reference. Unique version/target, valid FK for target type. Country/region/city hierarchy, topic and tag catalogues are managed references; city belongs to region. |
| 2.3 reader_profile / reader_preference | One per user. Optional avatar/location, visibility controls; topic choices and alert frequency. Newsletter consent is tracked separately. No required phone or business fields. |
| 2.3 bookmark / follow | Private bookmark unique (user_id, article_id), saved_at. Follow unique (user_id, target_type, target_id), created_at. Target types company, industry and place; enforce a real target via typed FKs or target registry. Retain withdrawn bookmark tombstone with no story body. |
| 2.3 consent_event / audit_event | Immutable consent purpose, notice version, grant/withdraw, subject and time. Append-only audit records store actor or service identity, scope, action/object/revision, safe old/new values, reason, time and correlation ID. Deny update/delete to application roles. Adviser to decide handling of identifiers on erasure. |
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
| `backend/prisma/schema.prisma` | UUID primary keys, nullability, enums, `@db.Timestamptz(6)`, ordinary indexes, composite unique keys, FKs and explicit deletion behaviour. Declare unique country/slug, organisation/member, release/version, issuer/subject and bookmark user/article. Use composite (organisation_id,parent_id) relations to matching tenant-qualified parent keys. Review records reference the exact submission version. | Migrate from empty and inspect the resulting constraints. Reject duplicates and cross-organisation/version mismatches using DB writes. |
| Schema plus reviewed SQL | For polymorphic follows use three nullable typed FKs (company/industry/location), a discriminator and a SQL CHECK enforcing exactly the matching FK. Use one partial unique (user, typed target) index for each type. Together they enforce uniqueness of (user, type, target) without orphan targets. Use the same discipline on typed taxonomy links. | Reject duplicate follows under concurrency, dangling targets and invalid combinations. |
| Hand-edited migration SQL | CHECK withdrawal reason/actor/time as a unit and required in withdrawn state. Partial unique indexes for one active schedule/current publication. Guard immutable submission versions and append-only audits with privileges and database triggers; separate runtime and migration roles. Commit SQL with generated migrations and review drift against a recreated database. | Attempt UPDATE/DELETE with runtime role; reject invalid withdrawal, duplicate live schedule and a second current publication. |
| NestJS service transaction | Resolve actor and tenant, lock release/expected revision, verify entitlement and state, snapshot content on submit/resubmit and append a versioned review/audit/outbox event in the appropriate transaction. Enforce last-owner transfer, published-only public access, personal reader scope and chosen schedule at execution. | Exercise simultaneous transitions, rollback and retries across two organisations. Verify unapproved bytes never reach public endpoints. |

### Delivery order

PR 2.1 creates the backend scaffold and reference schema after the frontend move. PR 2.2 adds identity, organisations, memberships and sessions with minimal security audit evidence for enabled grants. PR 2.3 adds releases, immutable versions, reviews, media, full audit and private reader data. PR 2.4 adds repeatable reference and synthetic integration seeds, health checks, CI and first isolated staging deployments. The §11D worker milestone is discussed in [the plan](05-implementation-plan.md).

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

## PR 2.2a sequence amendment

**Flagged deviation:** the earlier PR table assigns audit_event to 2.3. Its first migration now belongs to 2.2a alongside user, credential, session and verification/reset state, so sensitive auth actions have durable evidence from day one. Consent and release audit coverage still arrive with their features. The following is design only. Map relations, IDs, unique token digests and UTC timestamptz with Prisma. Enforce case-independent unique email through reviewed SQL and forbid UPDATE, DELETE and TRUNCATE of audit_event with database triggers and restricted grants. Store suspension state and emailVerifiedAt explicitly. Where an adapter requires a verified boolean, define atomic synchronisation with the timestamp. Store no password, token, email or raw request in audit metadata. Organisations and membership belong to 2.2b.

### V2 challenge and audit findings (design only)

Proposed verification_challenge belongs to the user and stores unique token hash, purpose (verify_email or reset_password), expires_at and nullable consumed_at (UTC timestamptz). Prisma expresses relations, digest uniqueness and temporal fields. Reviewed SQL covers purpose/status CHECKs, the lower(email) unique index and append-only audit triggers for UPDATE/DELETE/TRUNCATE. Consume with a conditional UPDATE and recheck active status under a user-row lock; commit credential/session change, consumption and audit atomically. The throwaway SQL verified these challenge guarantees. The separate Better Auth session after-hook failed atomicity; the owning service must prove rollback before implementation.
