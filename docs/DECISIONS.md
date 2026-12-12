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

## Phase 4B owner decisions

Each row is APPROVED by owner for local dev; revisit before launch.

| Decision | Approved local implementation |
|---|---|
| 1 Roles | Owner/Contributor may work on any own-organisation draft; assigned-drafts wording in spec §8 is deliberately deferred. Only Owner submits, recalls and deletes; historical Contributor submit grants do not apply. |
| 2 Organisation state | Unverified/Pending/Rejected may draft. Only Verified submits, otherwise organisation_not_verified. Suspended is read-only. Verified email is mandatory. |
| 3 Status | One state module lists all ten statuses and reviewer/publisher transitions. Client endpoints expose only Draft→Submitted, Submitted→Draft and Changes Requested→Resubmitted. There is no client status setter. |
| 4 Limits | Single shared placeholder config: headline 150, summary 300, body 50–800 words, byline/location 100, industries 1–3 (existing many-to-many schema), one region/optional city, topics 5, tags 10 of 30 characters, SEO 70/170, drafts 50, organisation submissions 5/rolling 24h. Language en-NZ and type press release are fixed. Tags normalise to lowercase ASCII letters/digits/hyphens. |
| 5 Body | Restricted Markdown-like blocks, no stored raw HTML: paragraphs, bold/italic, h2/h3, lists, attributed quotes, https/mailto links. Shared server allowlist renderer is used by preview and public ArticleContent. Legacy demo paragraphs remain valid. |
| 6 Copies/versions | Working-copy edits increment revision without versions. Submit/resubmit snapshots content, taxonomy, SEO, slug, requested UTC time, contact, boilerplate and declaration. Transactions serialise on the organisation and stale revisions return 409 with the current scoped state. Existing immutable SQL trigger is retained. |
| 7 Save | Explicit Save draft plus 1.8-second dirty-only debounce. Saved/saving/failed status, manual retry, conflict banner and unsaved warning; failed/conflicting saves retain text. Autosave pauses after failure until an edit or explicit retry. |
| 8 Slug | First headline save generates a collision-suffixed slug; explicit edits allowed until the first submission. Global uniqueness uses the existing DB constraint plus a transaction advisory lock. Organisation reserved list is reused. |
| 9 Requested time | Optional advisory Pacific/Auckland input, converted with one shared helper; gaps/overlaps are rejected, future required at submit. It creates no schedule/job. |
| 10 Contact | One current library contact is required at submit; per-release boilerplate starts from the library and is editable. Both are private and snapshotted. Deleted library contacts require reselection on unsubmitted working copies. |
| 11 Declarations | release-declarations-v1-placeholder contains all four owner-supplied statements. Snapshot stores version, user, time and submitted version number. Wording needs legal review. |
| 12 Distribution | Read-only owned-site/newsroom/RSS description. No external selection, placement or reach claim. |
| 13 Entitlements | One Launch placeholder Package/Entitlement with no price or credits; shared config is authoritative. New organisation activation and draft writes provision it; dev seed applies it idempotently to existing organisations. Entitlement GET remains read-only. |
| 14 Actions | Duplicate copies own release content/classification into an independent Draft with a new slug, no versions/history. Owner may hard-delete only never-submitted Drafts. Recall retains existing versions and is audited. |
| 15 Notifications | Submitted/recalled/resubmitted use the existing Owner in-app and escaped best-effort post-commit mail mechanism. No queue or sending retry job. |
| 16 Preview | Current organisation members only, same ArticleContent as public article, Preview - not published banner, noindex and no-store. Unknown/cross-organisation IDs are 404. |
| 17 Security | Membership-derived scope, whitelist bodies/queries, CSRF, 120 draft writes/min/user and 5 submit attempts/hour/user, plus unchanged transport limits. Audit old/new headline/slug/status/classification/requested time; no body text. |
| 18 Retention | No purge. Draft retention and abandoned-draft handling are open launch decisions. |

Word counting is defined once: link destinations are excluded, then Unicode letter/number runs are words, with internal apostrophes and hyphens retained in one word. Formatting markers do not count. Plain URLs follow the same token rule. String bounds use JavaScript/HTML UTF-16 length consistently. Quote blocks use an attribution line. The renderer always escapes text, including legacy rows that predate API validation.

**ASSUMED - needs approval.** Private release lists use 12-item forward cursors ordered by immutable createdAt DESC/id DESC; the database resolves cursor timestamps exactly. Creation is an explicit POST from the New release route, never a GET/prefetch side effect. Empty drafts initially receive an untitled-release slug, regenerated on their first headline save unless the client chooses one. Draft caps count Draft and Changes Requested, including recalled drafts; recall refuses if capacity is full. Submission caps count immutable version timestamps. Local rate counters remain process-local and charge domain attempts; invalid DTOs remain covered by the unchanged transport limiter. Summary remains optional (maximum 300) as in the nullable existing model. Draft body storage has a 30,000-character technical ceiling in the shared config; the submission word range remains authoritative. Release boilerplate keeps the existing 1500-character bound. Shared pure policy lives under backend/src/releases and is imported by the frontend; Turbopack root is the repository, not the home directory. selectedContactId has no FK so library deletion remains available; same-organisation existence is rechecked at submit.

Before 4C: approve media rights declarations, supported types/size/count limits, private upload/public delivery policy and safe preview-link expiry/revocation. Publisher/release declarations, privacy, retention, abandoned drafts, organisation closure/transfer and support processes still need human legal/operational review. Terms and Privacy page texts are unchanged.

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
# Phase 4C owner decisions

10 December 2026. The owner authorised all six 4C packages. Package 1 completed first; the authoritative Run 2 scope below subsequently authorises Packages 2, 3 and 5 without share links. Historical DEFERRED labels in the initial table describe the Package 1 boundary; current implementation status is recorded below and in STATUS.md.

| Decision | Record |
|---|---|
| 1 · Formats/limits | APPROVED by owner for local dev; revisit before launch: JPEG/PNG/static WebP; 5 MiB input, 6000 per axis, 24 MP; release minimum 600×315, logo minimum 128×128; 6 release images, 100 organisation assets, 200 MiB processed storage, 30 uploads/hour/user. Numeric configuration is backend/src/media/policy.ts; LOCAL_UPLOAD_MAX_BYTES may lower the input cap. |
| 2 · Processing | APPROVED by owner for local dev; revisit before launch: full decode, orientation, sRGB, all metadata stripped, raw not retained; release thumb/hero/social and logo variants as specified. |
| 3 · Transport | APPROVED by owner for local dev; revisit before launch: multipart, one file, streaming size enforcement and early Content-Length rejection; CSRF; cleanup on failure. Bounded memory is used, with no raw temporary files. |
| 4 · Metadata | APPROVED by owner for local dev; revisit before launch: alt required at submit, 250 maximum; caption 200 and credit 100; plain text rendered escaped; no decorative mode. |
| 5 · Rights | APPROVED by owner for local dev; revisit before launch: media-rights-v1-placeholder, accepted at each upload, recorded with actor and UTC timestamp. PLACEHOLDER: “I own this image or have permission to use it for this release, and anyone identifiable in it has agreed where required.” Legal review required. |
| 6 · Hero/order | APPROVED by owner for local dev; revisit before launch: one hero, first uploaded default; persisted ordering, accessible up/down controls in the later UI package. |
| 7 · Working copy/version | APPROVED by owner for local dev; revisit before launch: existing revision locks all media state; submissions snapshot it; referenced assets cannot be client-deleted; new asset on replacement; never-submitted deletion removes rows/files. |
| 8 · Public origin | APPROVED by owner for local dev; revisit before launch: only media in the currently Published snapshot passing the shared public scope, opaque identifiers, approved variants/headers, identical 404. DEFERRED to Package 2. Origin withdrawal will be immediate, but caches may serve up to five minutes; launch CDN purge/takedown procedure required. |
| 9 · Private media | APPROVED by owner for local dev; revisit before launch: current own-organisation members only, no-store/private, unknown/foreign IDs 404. |
| 10 · Logo | APPROVED by owner for local dev; revisit before launch: Owner-only upload/replace/remove, same pipeline, no verification reset, audited. Logo API and public rendering DEFERRED to Package 3; staff takedown policy remains open. |
| 11 · Video | APPROVED by owner for local dev; revisit before launch: one optional HTTPS YouTube/Vimeo URL, exact configured hosts, no credentials/custom ports, 300 characters, canonical stored URL; text link only, no outbound request or embed. Rendering DEFERRED with public/UI packages. |
| 12 · Social | APPROVED by owner for local dev; revisit before launch: own image, defaults to hero; public image metadata only when an eligible image exists; demo noindex. Public metadata DEFERRED to Package 2. |
| 13 · Rendering | APPROVED by owner for local dev; revisit before launch: hero, remaining figures/captions, text video link; thumb cards, neutral fallback, explicit dimensions/alt/loading/decoding; local origin only. DEFERRED to Package 2. |
| 14 · Share previews | APPROVED by owner for local dev; revisit before launch: 32-byte tokens, only SHA-256 hash stored, shown once, PostgreSQL expiry 24/72/168 hours, cap three; scoped current working copy, roles, no private contact/boilerplate, noindex/no-store/no-referrer, 30 guesses/min/client, lastAccessedAt only. DEFERRED to Package 4. |
| 15 · Entitlements | APPROVED by owner for local dev; revisit before launch: existing price-free Launch placeholder includes media allowances, enforced server-side. |
| 16 · Security/audit | APPROVED by owner for local dev; revisit before launch: membership-derived organisation, strict whitelists, scoped IDs, no storage/filename/uploader/rights in public DTOs; safe audited media actions without bytes or tokens. Public and link portions remain deferred. |
| 17 · Retention/launch | APPROVED by owner for local dev; revisit before launch: no purge jobs. Decide orphan/abandoned upload and share-link retention, storage growth, malware scanning, takedown/CDN purge, video embeds and legal rights text before launch. Decode/re-encode reduces risk but is not a malware scanner. |
| Duplicate follow-up | APPROVED by owner for local dev; revisit before launch: duplicates start with no images, keep the video URL, consume no copied-asset allowance and inherit no versions/rights references. |

Technical choices: sharp 0.35.6/libvips 8.18.8 ran natively on Windows; outputs use static WebP quality 85. Public identifiers generated by the application contain 192 random bits. Legacy asset rows are preserved as processed=false and cannot be served or submitted without re-upload. VersionMedia adds database-enforced immutable asset references; no existing version bytes are modified. Processed-file removal follows the successful database commit; a machine crash/storage failure can leave an orphan, covered by the unresolved retention/reconciliation procedure. No automatic purge or scanner is claimed.

No new price, commercial entitlement, verification document requirement or legal retention duration was assumed. Packages 2, 3 and 5 are now complete under Run 2. Share links remain explicitly deferred to a separately approved run. Decide the operational media takedown and legal-review items before launch. No Phase 5 feature is authorised by this work.

## Phase 4C Run 2 authoritative scope

APPROVED by owner for local dev; revisit before launch: implement Packages 2, 3 and 5 without share links. Package 4 is deferred completely; no token model, API, preview page, token media route, management UI or placeholder is introduced.

Decision 8 is extended with If-None-Match/304 support after a fresh visibility check. The nullable Published-version pointer fails closed; it is not inferred from the latest submission. Migration 17 makes no automatic association. The local seed creates a new immutable demo version and VersionMedia rows and explicitly associates only that demo snapshot. This is fixture preparation, not an editorial/publish interface.

Decisions 10–13, 15–16 remain APPROVED by owner for local dev; revisit before launch as restated in Run 2. Logos reuse the pipeline, are Owner-only, audited and do not reset verification. Video is text-link-only. Social defaults to hero; no-image releases use a summary card. All image DTOs are whitelists and all image metadata is escaped on rendering. No remote image requests are made.

Launch items: origin withdrawal is immediate but cached images can survive five minutes; operational takedown and CDN purge remain unresolved. Absolute media URLs require a reachable same-origin proxy or API domain. The development rewrite alone is insufficient; local production-mode route-handler tests do not verify a production deployment. Legal rights wording, retention, malware scanning, storage growth and video-embed decisions remain open. No share-link work is authorised in this run.

Current Run 2 implementation: decisions 8, 10–13, 15 and the public portion of 16 are implemented and tested. All original 17 decisions retain the exact local-development approval status above. No new business or legal rule was assumed in Run 2. The duplicate confirmation uses the approved exact note: “Images are not copied. Add images to the new draft.” Terms and Privacy were not changed. The share-link portion of decision 16 and decision 14 remain deferred; no placeholder is shown.

## Phase 4C Run 3 share previews

12 December 2026. Each decision below is APPROVED by owner for local dev; revisit before launch. This supersedes the earlier share-link deferral for this run only.

| Decision | Approved implementation |
|---|---|
| 14a | APPROVED by owner for local dev; revisit before launch. Owner/Contributor may create for Draft, Submitted, Changes Requested and Resubmitted. Other statuses deactivate without deleting; returning to an eligible status reactivates an unexpired/unrevoked link. ASSUMED - needs approval: Resubmitted is treated like Submitted, explicitly authorised in this run. |
| 14b | APPROVED by owner for local dev; revisit before launch. 32 CSPRNG bytes, base64url; only unique SHA-256 hash stored; one-time creation response; PostgreSQL-clock expiry 24/72(default)/168 hours; three active links under the organisation transaction lock. No labels. |
| 14c | APPROVED by owner for local dev; revisit before launch. Owner revokes any, Contributor own only; idempotent. Removal/leave revokes the Contributor's active links in the membership transaction, audited. Draft deletion cascades links. |
| 14d | APPROVED by owner for local dev; revisit before launch. Dynamic signed-out minimal SSR page shows current rendering fields only through existing ArticleContent; no contact, boilerplate, internal/SEO/slug data, logo, account, search, save/follow or editor controls. |
| 14e | APPROVED by owner for local dev; revisit before launch. Token-scoped current attachments using existing opaque publicId; thumb/hero/social only, validated MIME, nosniff, sandbox CSP, generic inline name, no-store and no-referrer. |
| 14f | APPROVED by owner for local dev; revisit before launch. All unavailable token/asset cases share one generic 404 body; 429 is generic with Retry-After. No token echoed in errors. |
| 14g | APPROVED by owner for local dev; revisit before launch. Page/API no-store, noindex nofollow headers/meta, no-referrer; no third-party resource, analytics or discovery listing. |
| 14h | APPROVED by owner for local dev; revisit before launch. Token only in dedicated read URL paths, never cookie/session, header/query credential or authenticated/write authority. |
| 14i | APPROVED by owner for local dev; revisit before launch. Thirty token lookups/minute/client; ten creation attempts/hour/user; process-local. Durable Redis limits are a launch item. |
| 14j | APPROVED by owner for local dev; revisit before launch. Only lastAccessedAt, page loads only, at most once/minute using PostgreSQL clock. No IP/UA/count/referrer storage. |
| 14k | APPROVED by owner for local dev; revisit before launch. Safe create/revoke/automatic-revoke audits contain actor/link/release/expiry/scope, never token/hash. No notification/mail. |
| 14l | APPROVED by owner for local dev; revisit before launch. Management panel on detail/step 7; expiry select; URL in component state once, copy/select fallback, exact warning, metadata-only list and confirmed revoke; cap/ineligible/loading/error states; no localStorage. |
| 14m | APPROVED by owner for local dev; revisit before launch. One additive ReleaseShareLink migration with composite ownership FK, unique hash, user/timestamp fields and indexes; clean and seeded 18→19 verification. |
| 16 | APPROVED by owner for local dev; revisit before launch. Existing membership-derived client scope, strict DTOs/CSRF/rate/role guards retained; safe audit and no private media fields in share DTOs. |

ASSUMED - needs approval: client means network IP; visitors behind the same NAT share a quota. A custom local Next entry server overwrites internal client-address headers from the actual socket and signs them with an ephemeral process key so direct Next CLI usage fails closed for share routes. Backend trusts the forwarded address only from loopback. Local processes with backend access remain inside that trust boundary; production topology/firewall/trusted-proxy policy requires review. Neither address nor signature is persisted. Raw capability paths and 43-character capability values/64-hex digests are redacted from application stdout/stderr as defence in depth, including chunked lines; full request/fetch/browser logging is disabled in Next. Operator infrastructure outside these processes needs a matching production logging policy.

ASSUMED - needs approval: duplicates inherit no share links or access history; they are independent drafts. The entry server's safe response DTO is held under a random per-request ticket only until render completion and removed in finally; there is no cross-request cache or persistence. Malformed paths fail before rendering so Next's error serialization cannot echo the token. The default fetch logger remains disabled (no fetch logging configuration is enabled).

Production packaging is a launch item: the Node entry and shared privacy-log module must be included and used. Next standalone/serverless hosting and external proxy logging have not been validated. Case-insensitive backend route matching is included in the share quota/error scope; malformed frontend capability paths are rejected before the framework error renderer.

All share expiry/cap/quota/last-opened numeric placeholders are centralised in shareLimits beside the other 4C limits in backend/src/media/policy.ts and reused by the UI. The only expiry input remains the three approved options; there is no TTL environment override or development endpoint.

ASSUMED - needs approval: share creation/revocation also reuse the existing ClientService write budget (30/min/user); creation additionally uses its approved 10/hour quota. A shared-budget refusal is translated to generic 429 with Retry-After, preserving the existing guard rather than bypassing it.


## Phase 5 and 6 owner instruction

12 December 2026. The owner instructed completion of Phases 5 and 6 plus checks/fixes across every page. This supersedes the earlier Phase 5 stop boundary. See [PHASE_5_6](PHASE_5_6.md). No deployment, provider, pricing, legal wording or retention period was chosen.

Implementation defaults within that authorised scope: Administrators publish; assured Editors review assignments or claim unassigned submissions; active client membership or creation blocks self-review; escalation returns to the Administrator queue. Approval binds a submitted version/revision. Changes/rejection require reasons; internal notes remain staff-only; client responses remain version-linked. Checklists record accuracy, rights, safety and classification together with the guidance revision (zero means inherited guidance).

Schedules require a future time with an explicit offset and IANA zone that round-trip. Publication rechecks eligibility under the organisation lock. Invalidated scheduled work returns to review. Reopening revokes approval and cancels pending jobs. Public images now use max-age=0 with must-revalidate, superseding the five-minute local cache convention. External caches/proxies still need deployment verification.

Provisional worker settings: two-second reconciliation, up to 1,000 pending jobs ordered by due time, four processors, five BullMQ attempts with exponential backoff, and reconciliation after failure. Queues are isolated by database. Notifications use a five-minute lease, five attempts and exponential delay starting at one minute. Publication and notification intents are atomic/idempotent; mail delivery is at least once across a crash. These numbers and operational ownership require launch review.

Reader management shows aggregates by default. Account lookup/export requires a reason and records access; exports contain identity/status/membership roles, not bookmarks/history. Staff recovery and last-Administrator safeguards remain authoritative. Taxonomy slugs stay stable; guidelines retain immutable revisions; Owners cannot clear staff newsroom suspension.
