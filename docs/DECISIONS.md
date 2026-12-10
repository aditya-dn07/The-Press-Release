# V3 decisions and open approvals

10 December 2026. Use this file alongside [the existing decision log](02-decision-log.md), [the 2.2b closeout](32-pr-2-2b-closeout-verification.md) and [the staff decision pack](28-pr-2-2b-scope-and-decisions.md). Later dated decisions in those records supersede historical proposals.

## Decisions already in force

| Topic | Effective decision / evidence |
|---|---|
| Execution scope | Phase 2 foundation approved on the existing local feature branch. Phase 3 and later require separate approval. Remote operations and live providers remain outside scope. |
| Architecture and layout | Actual roots match §§11/11A. Keep independent frontend/backend locks, Next/Nest, PostgreSQL/Prisma, current modules and migrations. The historical move is complete at `1a79ca1`. The proposed internal folder names are guidance for new features. |
| Auth deviation from a packaged identity provider | Keep the owner-approved thin Nest server-session design using established Argon2id and TOTP primitives. Transactional audit rollback was a deciding requirement. See [the auth ADR](IMPLEMENTATION_PLAN.md#auth-adr-for-this-plan) and [the original selection](27-auth-fallback-brief.md). |
| Local implementation differences from the hosting blueprint | PostgreSQL runs in Compose. The original in-memory adapter remains available to tests. The local operator outbox and private file storage are implemented, alongside exact-origin CORS and the development same-origin proxy. Payment and partner records are inert. |
| Launch assumptions supplied by the owner | NZ only, press releases only, Latest, Featured, Industry and Location. Visitor and Reader, Client Owner, Client Contributor, Editor and Administrator. Finance and Support can receive staff invitations for local development. Their operational permissions await approval. Stage 1 includes owned publication, newsrooms, feeds and local notifications. Store UTC and display in the user's timezone, defaulting to Pacific/Auckland. |
| Baseline implementation choices in this branch | Package the existing three typefaces locally at locked npm versions. Retain prototype routes and their content for reconciliation. Add a Chromium production-build smoke at desktop and mobile sizes; it intercepts external resources before requests leave the browser. |

## Phase 2 owner decisions

| Decision | Status | Local implementation |
|---|---|---|
| Staff provisioning | APPROVED by owner for local dev; revisit before launch | Existing one-time bootstrap. Only an Administrator invites any of Administrator, Editor, Finance or Support. The verified recipient accepts. Audit old/new grants, changes and suspensions. Finance and Support receive no additional domain permissions in Phase 2. |
| Fresh MFA | APPROVED by owner for local dev; revisit before launch | Ten minutes by default, configurable through FRESH_MFA_SECONDS. Sensitive permission checks and mutations use current session assurance. Stale sessions receive step_up_required. Data exports have a permission gate and no endpoint in this phase. |
| Staff recovery | APPROVED by owner for local dev; revisit before launch | A different Administrator with fresh MFA must initiate password recovery or MFA reset. Revoke all target sessions. A local DB operator can run the audited last-Administrator CLI outside production. Password-only recovery keeps the enrolled factor. Resetting a factor also invalidates the old password before re-enrolment. |
| Organisation verification | APPROVED by owner for local dev; revisit before launch | Unverified, Pending, Verified, Rejected and Suspended. A fresh-MFA Administrator records the evidence, time and decision; rejection requires a reason. The existing ownership/self-verification guard remains. Submission enforcement at the release API belongs to Phase 4. |

## Phase 3A owner decisions

| Decision | Status | Application |
|---|---|---|
| NZ taxonomy | APPROVED by owner for local dev; revisit before launch | Use the seeded industries, regions and cities. Admin editing belongs to Phase 5. Region slugs identify regions; city URLs use city-{region}-{city} to distinguish names such as Auckland. |
| Public visibility | APPROVED by owner for local dev; revisit before launch | One database scope selects Published releases due by database time, with Suspended and Rejected organisations excluded. Verified status and an active newsroom are additional requirements for a newsroom page. |
| Demo visibility | APPROVED by owner for local dev; revisit before launch | Opt in with SHOW_DEMO_CONTENT. Refuse production demo mode. Label demo records, mark demo pages noindex and seed private-status fixtures. |
| Service claims and legal review | APPROVED by owner for local dev; revisit before launch | Publish owned-site capabilities and label planned work. Announce no prices. Human review of Terms must resolve partner distribution guarantees, fees/refunds, submission terms and liability. Review Privacy against local mail handling, data collection, cookies, sharing, rights, contact details and retention before launch. Preserve both legal texts during this phase. |
| Contact | APPROVED by owner for local dev; revisit before launch | Validate the message on the server and deliver to CONTACT_RECIPIENT through the local mail adapter. No database storage of message bodies. |
| Submit Release | APPROVED by owner for local dev; revisit before launch | Route to /how-it-works. Repoint to the client submission entry point in Phase 4. |
| Public media | APPROVED by owner for local dev; revisit before launch | Use a neutral local placeholder for public release artwork. Private files have no public serving route. Revisit public delivery in Phase 4/5. |

**Pagination and dates.** The shareable page parameter encodes direction and the boundary release's UTC publication time (all six fractional digits) and UUID. Compare that tuple exclusively in either direction. This avoids offsets shifting after insertions or withdrawals and keeps equal timestamps deterministic. Each request reapplies live visibility, so withdrawals disappear immediately and newly published stories above the boundary appear on a fresh first page. Search resets the cursor. Default page size 12, maximum 50. Inclusive calendar-date filters use Pacific/Auckland midnight boundaries.

**Development limits and release follow-up.** ASSUMED - needs approval. Discovery permits 900 GETs per socket peer per minute and contact permits five attempts per peer per minute. The SSR process shares a loopback peer in local development. Messages accept a name up to 120 characters, an email up to 254 and 10–4,000 characters of text. RSS returns the newest 50 per feed. Review operational limits and outbox access before launch. The two inherited placeholder industry labels remain in the approved local seed list. Review their public names before launch.

**Before Phase 3B.** Confirm Reader self-service export assurance, profile fields, consent text, deletion/retention treatment of memberships and audit history, and whether the initial dashboard includes chronological followed items. The taxonomy decision above is settled for local development.

## Phase 3B owner decisions

Each decision below is APPROVED by owner for local dev; revisit before launch.

- APPROVED by owner for local dev; revisit before launch. Required display name, read-only verified email, and optional seeded NZ region. Profile photo is deliberately deferred from section 3A to public media delivery in Phase 4/5.
- APPROVED by owner for local dev; revisit before launch. Own JSON export requires password re-entry, uses attachment/no-store headers, permits three attempts per hour per user and writes a content-free audit event. This supersedes the earlier fresh-MFA export proposal for Reader self-service.
- APPROVED by owner for local dev; revisit before launch. Reader-only deletion requires password and the phrase DELETE MY ACCOUNT. Any staff assignment or organisation membership requires support. Atomic removal revokes sessions and removes Reader records and challenges. Historical foreign keys may require an irreversible identity tombstone. Email reuse is permitted.
- APPROVED by owner for local dev; revisit before launch. No automatic purge. Retention of unverified/inactive accounts, audits, consent and future newsletter suppression requires launch approval. Local outbox retention also needs an operator procedure.
- APPROVED by owner for local dev; revisit before launch. Newsletter choice is independent and unticked by default. The version newsletter-consent-v1-placeholder stores the approved placeholder wording. Registration grants and settings changes append source-labelled consent events. Wording requires legal review. Alert frequency is stored without sending mail.
- APPROVED by owner for local dev; revisit before launch. Dashboard uses chronological, deduplicated public releases matching follows or selected topics. The Phase 3A visibility scope and cursor are reused.
- APPROVED by owner for local dev; revisit before launch. Saved private releases retain the bookmark and display a generic unavailable row with a Remove action. Their title, company and slug are withheld. Counts and feed exclude them.
- APPROVED by owner for local dev; revisit before launch. Configurable limits default to 500 saves, 100 follows and 60 Reader mutations per user per minute. Quotas and export attempt counters are local-process controls; evaluate durable multi-process enforcement before launch.
- APPROVED by owner for local dev; revisit before launch. Follow targets are public active Verified company newsrooms and seeded industries/regions/cities. Unknown or private targets receive 404.
- APPROVED by owner for local dev; revisit before launch. Reader data inventory is documented in READER_PRIVACY.md. Human review of legal text is pending.
- APPROVED by owner for local dev; revisit before launch. Publisher activation and its CTA remain Phase 4. Submit Release links to /how-it-works.

Release slugs are the public API's release references. The saved lookup accepts up to 50 such references. Unavailable bookmark/follow removal uses an encrypted opaque reference, scoped by the authenticated user's database predicate. No public DTO is extended with internal IDs.

Before Phase 4, approve company-member/staff deletion procedures, launch legal text and retention rules, upload rights and public media delivery. Publishing/commercial decisions recorded elsewhere remain pending.

## Phase 4A owner decisions

| Decision | Status | Local application |
|---|---|---|
| Become a Publisher | APPROVED by owner for local dev; revisit before launch | A verified Reader creates one Unverified organisation using the existing identity and membership service. Reader records and sessions are retained. Version publisher-terms-v1-placeholder is accepted explicitly and recorded in an immutable audit event. The wording requires legal review. Slugs include a generated collision suffix and reject reserved base names. |
| Single membership | APPROVED by owner for local dev; revisit before launch | Creation and Contributor acceptance lock the user and reject an existing active membership. No unique index is imposed on historical membership data, which already supports multiple organisations. Agencies remain Phase 9. |
| Verification requests | APPROVED by owner for local dev; revisit before launch | Owner-only authority statement up to 2000 characters, website and optional contact. Unverified/Rejected can request Pending. Pending cannot re-request. Three explicit requests per rolling 24-hour window are counted through audit records. Verified identity/website edits require confirmation and return to Pending, hiding the newsroom. |
| Development decision CLI | APPROVED by owner for local dev; revisit before launch | Development and loopback DB only. Calls the shared decision function used by fresh-MFA staff decisions. A disabled, credential-free LOCAL DEVELOPMENT SYSTEM identity satisfies the existing reviewer and verification-record constraints. Its reserved UUID is checked before use. The audit labels the system operator. |
| Team management | APPROVED by owner for local dev; revisit before launch | Owner invites/removes Contributors, lists members and invitations, and revokes invitations. Default CLIENT_MEMBER_LIMIT is 10 including the Owner. Acceptance also rechecks capacity. Owners cannot remove themselves or other Owners. Contributors can leave. |
| Reader deletion interaction | APPROVED by owner for local dev; revisit before launch | Active members and historical Owners must contact support. Former Contributors can delete after leaving/removal. Their invitation recipient addresses are replaced during explicit deletion. Historical foreign keys can require the existing anonymised identity tombstone. |
| Contacts and boilerplate | APPROVED by owner for local dev; revisit before launch | Owners and Contributors manage up to 50 organisation contacts and one 1500-character boilerplate. Contact data remains private. Later per-release exposure requires opt-in. |
| Newsroom settings | APPROVED by owner for local dev; revisit before launch | Plain description up to 1000 characters, https website and up to five https social links. Slug locks after first activation. Public visibility still requires Verified and active. Only description, website and social links extend the existing public DTO. Logo remains deferred. |
| Client authorisation | APPROVED by owner for local dev; revisit before launch | One reusable context guard derives the organisation from current membership. Writes recheck membership under locks. Suspended organisations render a read-only explanation. Staff grants alone give no client access. Defaults are 30 client mutations per user per minute and three activation attempts per hour. |
| Notifications | APPROVED by owner for local dev; revisit before launch | Existing Notification rows store verification/team events for Owners, unread state and mail send state. Existing MailPort delivers fixed escaped templates after commit, best-effort and synchronously. A send failure records failed and preserves the action. Queue delivery belongs to Phase 6. |
| Navigation | APPROVED by owner for local dev; revisit before launch | Submit Release now points to /client/start. Account navigation resolves membership in the browser. Members enter /client and Readers enter setup. Client routes enforce sessions and roles on the server. |
| Retention | APPROVED by owner for local dev; revisit before launch | No purge jobs. Notification retention and verification-request evidence retention require launch policy. |

**Open before 4B.** Ownership transfer, organisation closure and the support procedure for Owner/staff deletion remain unimplemented decisions. Legal review must cover publisher terms, Reader/client privacy, contact use, notification wording and retention. Decide media rights/public image delivery and release entitlement placeholders before the affected editor packages.

**Implementation assumptions.** ASSUMED - needs approval. Verification throttling uses a rolling 24-hour window. Other local request quotas remain process-local. Slugs use an eight-character random suffix. Notification mail has sent/failed/pending states; there is no automatic resend before the queue phase. TEST_OUTBOX_DIRECTORY may isolate the development CLI's messages during local tests. Existing organisation default values and historical multiple memberships are preserved; the new entry points enforce the approved single active membership. Input bounds also limit organisation names to 200 characters, URLs to 500, contact names/roles to 120, emails to 254, phone text to 60 and optional verification contact text to 300. These are local validation bounds requiring launch review.

## Remaining assumptions pending approval

These entries track unresolved policy or proposed behavior from §§3A–3C and 14 and the existing project decisions. They introduce no live settings.

| Topic | Status | Question / effect on future work |
|---|---|---|
| Invitations | ASSUMED - needs approval | Preserve the provisional seven-day configurable default and atomic reissue pending confirmation. Contributor invitations never imply staff access. |
| Launch Reader feed | APPROVED by owner for local dev; revisit before launch | Chronological followed-items and selected-topic feed implemented. Ranked recommendations remain deferred. |
| Editorial/scheduling rules | ASSUMED - needs approval | Approve checklist, correction/withdrawal reasons, rejection/re-entry, overrides, lead times, holidays and post-approval edits. Keep private-by-default content and require approval of the actual version. |
| Reader launch privacy and rights | ASSUMED - needs approval | Local profile, export, deletion and placeholder consent behavior are approved above. Legal wording, retention durations, operational access and staff/member deletion processes require launch review. |
| Reader export assurance | APPROVED by owner for local dev; revisit before launch | Reader self-service export uses password re-entry and the three-per-hour limit. Staff-sensitive export policy is separate. |
| Commercial and contractual terms | ASSUMED - needs approval | Prices, GST, credits, expiry, word/media allowances and refunds are unset. Placeholder plans are local config only. Confirm any later partner agreements before adding channels, pricing or reach claims. |
| Operational ownership and legal text | ASSUMED - needs approval | Name accountable people for support, complaints, moderation, privacy, incidents, backups and recovery. Approve terms/guidelines. Hosting, domains, regions and staging remain future decisions. |
| Local media limits | ASSUMED - needs approval | The configurable 5 MiB ceiling and JPEG/PNG/WebP signature allowlist are development limits. Confirm upload rights and commercial limits separately. The Phase 3A demo and taxonomy decisions above supersede the earlier draft-only seed. |
| Operator identity and infrastructure | ASSUMED - needs approval | Local file access relies on the operator's OS account. The break-glass event records the OS name, supplied operator name and reason. Confirm deployment key custody, recovery proof, reviewers, invitation lifetime, role privileges for Finance/Support and operational evidence retention before launch. |
