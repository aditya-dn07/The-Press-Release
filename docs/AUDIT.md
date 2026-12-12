# V3 repository audit

12 December 2026 · local branch `feature/spec-v3-local` · application baseline `b3167b3`.

The [specification](The_Press_Release_EIN_Functional_Development_Specification_V3.pdf) is Version 3.0 dated 7 December 2026. All 25 pages, including §§3A–3C and 11A–11D, were read. The Downloads and repository copies have SHA-256 `08a079cfef9dc66b64507aa060bfcc8648a92d9ba3d0d97a622c4a5259559d40`. The initial audit ended with baseline repairs. The current revision incorporates the authorised Phase 4A, 4B and 4C packages, including share previews. Phase 4 closure is mapped to the exact specification in PHASE_4_CLOSURE.md; remaining broader requirements are explicitly Partial or Missing. The owner subsequently authorised Phases 5 and 6 plus page UI fixes; see PHASE_5_6.md and the current requirement matrix. Earlier phase closeout counts below are historical.

## Differences from the spec's baseline audit

These observations describe the repository at `b3167b3`. The [Phase 2 update](#phase-2-foundation-update) and requirement matrix describe the current branch.

- **Layout and backend.** Git records the frontend relocation at `1a79ca1`. Both app roots already have independent lockfiles. Nest exposes 29 HTTP method/path combinations. PostgreSQL has 15 Prisma models and nine SQL migrations. The seed inserts 16 NZ regions and two explicitly labelled placeholder industries. The deployed environment is outside the evidence.
- **Identity and staff.** The thin Nest session implementation, one-time first-Administrator command, verified-Reader activation, tenant guards, Owner-issued Contributor invitations, TOTP, backup codes and restricted-session rotation are implemented. The headlines in the older backend README and early PR notes lag the code. The [2.2b closeout](32-pr-2-2b-closeout-verification.md) supersedes the earlier MFA blocker. A Contributor invitation does not provision staff.
- **Public site.** The 14 original public URLs still exist. The archive and featured pages contain identical nine-item `allArticles` declarations (SHA-256 `5455a427d39d9b1a6ddfdabce05de7d3b249b33878ae4e2ecda0e508f3bf161b` over the LF-normalized array body). They render cards without article destinations. No release table or public content API backs the stories. Eleven source occurrences of bare-hash links include five in the shared footer. A prototype presented as public news cannot establish the Published-only invariant.
- **Tests and quality.** Jest unit and PostgreSQL/HTTP integration suites now exist. Frontend TypeScript passed at the baseline. Frontend ESLint still reported exactly 35 errors and 25 warnings. Unlike the PDF snapshot, the repository has also recorded historical pre/post-move builds in [the relocation verification](19-phase-2b-verification.md). In this run a local-only baseline build with an empty Google Fonts response fixture exited 1 on all three font imports. See [current verification](STATUS.md) for commands, repairs and results.
- **Plans versus implementation.** The numbered documents, ADRs and HTML wireframes cover many later workflows. They are evidence of decisions, designs or historical runs. A policy predicate, permission key, wireframe, static page or old test transcript alone cannot establish a working product workflow.

## Result after baseline repairs

At the baseline-repair commit the 81 rows comprised **11 Implemented, 25 Partial, 38 Missing and 7 Broken**. These are grouped requirements, not a completion percentage. The separate baseline fix commit `bfb6fb6` closed the lint/build defects and added a local browser smoke. Backend lint, TypeScript, build, 76 unit tests and 43 PostgreSQL integration tests passed. The frontend passed strict lint, TypeScript, production build and 28 Chromium checks. See [current commands and results](STATUS.md).

The seven Broken rows describe observed product behavior: archive pagination, featured selection, article navigation, unsupported distribution/metrics claims, service copy, advertised pricing and the contact form. Parsing the repaired production build found 114 bare-hash links across 14 pages, 99 other fragments without target IDs, and zero links to article details. External prototype photos were blocked in browser verification; obtaining locally usable assets is part of public-site work.

## Phase 2 foundation update

At Phase 2 close the 81 rows comprised 18 Implemented, 33 Partial, 23 Missing, 7 Broken. The baseline counts above are historical. Foundation acceptance covers the database and local services, staff controls and proxy. Product workflows, including release publication, remain separately assessed. The [Phase 2 verification](STATUS.md#phase-2-foundation) records the runs.

## Phase 3A public discovery update

At Phase 3A close, the matrix had 27 Implemented, 37 Partial, 17 Missing and 0 Broken grouped requirements. All seven formerly Broken public controls or claims had been addressed. Broader rows stayed Partial for later curation, media, commercial approval and legal review. See [Phase 3A verification](STATUS.md#phase-3a-public-discovery).

## Phase 3B Reader update

At Phase 3B close, the matrix had 34 Implemented, 34 Partial, 13 Missing and 0 Broken grouped requirements. Reader identity screens and personal data operations are implemented. Retention and company-member/staff account removal require policy decisions. Photo/avatar remains an approved deviation. The [current verification](STATUS.md) and [Reader inventory](READER_PRIVACY.md) describe evidence and boundaries.

## Phase 4A organisation setup update

At Phase 4A close, the matrix had 35 Implemented, 34 Partial, 12 Missing and zero Broken grouped requirements. Client setup, verification requests, team, contacts, newsroom settings and notifications now operate on the existing services. Release editing was pending at that close. See [verification](STATUS.md) and [decisions](DECISIONS.md#phase-4a-owner-decisions).

## Phase 4B draft editor update

The matrix now has 36 Implemented, 36 Partial, 9 Missing and zero Broken grouped requirements. Own-organisation drafts, the media-free guided editor, conflict-safe saves, authenticated preview, immutable submit/recall/resubmit and placeholder limits are implemented. Media/share links remain 4C; review and publication remain 5/6. The [carry-over review](PHASE_4A_CARRY_OVER.md) explains the 4A interruption, assertion changes and browser coverage. See [current evidence](STATUS.md).

## Requirement matrix

Current Phase 5/6 implementation and verification boundaries are in [PHASE_5_6](PHASE_5_6.md) and [STATUS](STATUS.md). Implemented rows describe local Stage 1 behavior; launch/provider/legal gates remain separate.

Implemented means the stated slice exists in the application. Partial identifies the working subset. Missing means the corresponding runtime capability was absent from the inspected controllers, schema or pages. Broken means an exposed control, promise or baseline check failed its purpose. Evidence paths below use `app/` for `frontend/src/app/`, `api/` for `backend/src/`, `tests/` for `backend/test/` and `schema` for `backend/prisma/schema.prisma`. A schema or module entry in a Missing row identifies where absence was checked. Current execution evidence and limits are in [STATUS](STATUS.md). P2–P6 refer to the proposed packages in [the plan](IMPLEMENTATION_PLAN.md).

| Requirement | Spec section | Status | Evidence (file paths) | Action |
|---|---|---|---|---|
| Anonymous public reading without registration | 3, 3A, 3B | Implemented | app/press-releases/[slug]/page.tsx, api/public/discovery.controller.ts | Anonymous detail reads use the public DTO. Reader actions remain Phase 3B. |
| Home with latest/featured, taxonomy entry points, search and submit | 3, 15 | Implemented | app/page.tsx, frontend/src/components/Header.tsx | Latest and curated cards come from the API. Navigation exposes taxonomy, GET search and the approved submission information link. |
| Archive, newest first, stable pagination, empty/error states | 3, 15 | Implemented | api/public/query.ts, frontend/src/components/{Archive,ReleaseList}.tsx, app/error.tsx | Keyset navigation, empty/invalid-filter feedback, navigation progress and retry are present. |
| Combined search over title, body, company and tags with dates, location and industry | 3 | Implemented | api/public/{query,discovery.service}.ts, backend/prisma/migrations/202612100012_public_discovery/migration.sql | Bound PostgreSQL full-text queries, inclusive NZ calendar dates, AND filters and a 50-record cap. |
| Staff-curated featured subset | 3, 5, 15 | Implemented | api/editorial/admin.service.ts, frontend/src/components/ReviewActions.tsx | Audited Administrator feature/unfeature controls for Published releases; the existing featured projection updates immediately. |
| NZ industry and location directory, including country/region/city and stable detail URLs | 3, 15 | Implemented | api/public/discovery.service.ts, app/{industries,locations}/[slug]/page.tsx | Count only visible releases. Qualified city slugs distinguish cities from their regions. |
| Correct card destinations and unique article detail with body, byline, media, related and share links | 3, 15 | Partial | app/press-releases/[slug]/page.tsx, frontend/src/components/ReleaseList.tsx | Cards now open individual canonical articles with issuer, body, related releases and neutral artwork. Published snapshot imagery and social metadata are implemented. The broader article/byline/curation requirements retain their remaining scope. |
| Published-only visibility across every public surface | 3, 6, 9, 10 | Implemented | api/public/{query,discovery.service}.ts, frontend/src/lib/feeds.ts, tests/public-discovery.e2e.cjs | Public endpoints, XML, counts and details use the same live scope. Phase 6 must separately verify approval at execution time. |
| Company newsroom, stable slug, verified/active company, editable and moderated profile, chronological archive | 3, 4, 7 | Implemented | api/editorial/admin.service.ts, api/public/discovery.service.ts, frontend/src/components/AdminPanel.tsx | Owner profile/logo/settings and stable slug are joined by staff moderation/correction. Independent staff suspension gates newsroom discovery and logo delivery. |
| All/category RSS, optional newsletter and lifecycle notifications | 3, 4, 6 | Partial | frontend/src/lib/feeds.ts, app/feed.xml/route.ts, api/auth/local-outbox.ts | All/category RSS and stored newsletter consent exist. Setup and submitted/recalled/resubmitted alerts use local mail; newsletter sending and later lifecycle events remain deferred. |
| Canonical, per-release title/description, social metadata, Article JSON-LD and sitemap | 3 | Implemented | frontend/src/lib/{seo,feeds}.ts, app/press-releases/[slug]/page.tsx, app/robots.ts | Canonical and social metadata, safe Article JSON-LD, RSS, robots and sitemap. Demo views use noindex. |
| Mobile, keyboard and assistive navigation | 3, 13 | Partial | frontend/src/app/discovery.css, frontend/src/components/Header.tsx, frontend/test/public-discovery.spec.ts | Native links, controls, landmarks and focus styles. Browser and axe smoke coverage is documented in STATUS. Full assistive-technology testing is outstanding. |
| Public help, FAQ, terms, privacy, editorial guidelines, complaints | 3, 15 | Partial | app/{contact,faqs,editorial-guidelines,terms,privacy}/page.tsx, docs/DECISIONS.md | Contact is functional. Human review of legal language and policy ownership is outstanding. |
| Registration, verification, login/logout, password recovery API | 3A, 4, 11B, 13 | Implemented | api/auth/{auth.controller,identity.service}.ts, tests/auth.e2e.cjs | Reuse for every panel. Browser forms and operator-accessible mock email remain below. |
| Login/register/reset/verify, account menu, session-aware panels | 3A, 4, 11A, 15 | Implemented | app/{login,register,verify-email,forgot-password,reset-password}/page.tsx, frontend/src/components/{AuthForm,ReaderSession}.tsx | Existing identity APIs drive the browser screens. Reader layouts check cookies server-side. Public account state resolves in the browser. |
| Editable Reader profile, optional avatar/location, privacy controls | 3A, 3C, 10 | Implemented | api/reader/reader.service.ts, app/reader/profile/page.tsx | Approved profile fields implemented. Avatar/photo is deliberately deferred until public media delivery. |
| Bookmark from card/detail, resume after login, confirm after success, retry/unsave, cross-device list | 3A, 3B, 3C, 11B | Implemented | api/reader/reader.service.ts, frontend/src/components/ReaderButtons.tsx, tests/reader.e2e.cjs | Session-scoped, concurrency-safe saves, batched status lookup, explicit guest-resume POST, private unavailable rows and cross-context browser verification. |
| Follow/unfollow company, industry or location | 3A, 3B, 3C | Implemented | api/reader/reader.service.ts, frontend/src/components/ReaderButtons.tsx | Eligible target validation, idempotent mutations and private own list. Target absence and non-public company return 404. |
| Preferences, alert frequency, separate newsletter consent and withdrawal | 3A, 3C | Implemented | api/reader/{consent,reader.service}.ts, app/reader/preferences/page.tsx | Stored topics, frequency and separate opt-in. Consent events append with source and wording version. No sending. |
| Reader dashboard, saved/following/preferences/profile and simple interests feed | 3A, 15 | Implemented | api/reader/reader.service.ts, frontend/src/components/ReaderPanel.tsx | Shared visibility, deterministic chronological feed and saved/followed counts. No tracking. |
| Session management | 3C, 11B | Implemented | api/auth/auth.controller.ts, tests/auth.e2e.cjs | Keep own-session listing, revocation, logout-everywhere and reset invalidation. |
| Account access/export/deletion and retention controls | 3C | Partial | api/reader/reader.service.ts, docs/READER_PRIVACY.md | Password-confirmed self-service own JSON export and Reader-only deletion implemented. Launch retention and staff/member procedures remain undecided. |
| Private named lists, optional clearable history and advanced recommendation/engagement | 3A, 3C | Missing | schema, docs/05-implementation-plan.md | Deferred beyond Phase 6. |
| Same identity becomes a publisher; saved data retained | 3A, 3B, 4, 11B | Implemented | api/organisations/organisation.service.ts, app/client/start/page.tsx, tests/client.e2e.cjs | Same-identity activation retains Reader data and sessions and enforces one active membership. |
| Organisation creation, scoped membership, verification decisions and team administration | 4, 5, 8 | Implemented | api/client/context.guard.ts, api/organisations/{organisation.service,team.service}.ts, tests/client.e2e.cjs | Owner setup, requests and team, Contributor leave and instant revocation reuse the existing services. Administrator decisions retain fresh MFA. |
| Full organisation business profile, contact library/boilerplate, newsroom settings | 4, 10 | Partial | api/client/client.service.ts, schema (ClientContact), frontend/src/components/ClientPanel.tsx | Approved profile/contact/boilerplate/settings are implemented. Logo/media are implemented. Address/business-detail policy and public contact exposure remain outside the approved slice. |
| Client dashboard, my releases, search/status counts, duplicate/edit and reports | 4, 15 | Implemented | api/releases/release.service.ts, api/publishing/publication.service.ts, frontend/src/components/PublicationReport.tsx | Own release workflow, counts and history now include version-linked feedback, immutable version reads and persisted owned reports. |
| Editor steps 1–2, basics and controlled story | 4 | Implemented | api/releases/{release.service,contracts,format}.ts, frontend/src/components/ReleaseEditor.tsx, tests/releases.e2e.cjs | Persistent working copies, shared word count, safe body renderer, contact and boilerplate; explicit and debounced save with revision conflicts. |
| Step 3, media library, captions/alt, type/size/rights and supported video | 4, 10 | Implemented | api/shares/, api/media/, api/releases/, frontend/src/components/{ReleaseEditor,ReleaseMedia,SharePreview}.tsx, tests/shares.e2e.cjs, frontend/test/share-preview.spec.ts | Approved static image processing, streaming/rights/alt validation, per-release metadata/order/hero, text-only video, private/public snapshot serving and server quotas implemented. No video uploads/embeds or scanning claim. |
| Steps 4–6, classification, eligible destinations and SEO/share preview | 4 | Partial | api/shares/, api/media/, api/releases/, frontend/src/components/{ReleaseEditor,ReleaseMedia,SharePreview}.tsx, tests/shares.e2e.cjs, frontend/test/share-preview.spec.ts | Approved taxonomy/tags, owned-site-only panel, slug/SEO/social image and secure share controls implemented. Separate intended audience/social-preview-title fields remain unimplemented as detailed in PHASE_4_CLOSURE.md. |
| Step 7, explicit save/reopen, private share preview, declarations and immutable submission | 4, 9 | Implemented | api/shares/, api/media/, api/releases/, frontend/src/components/{ReleaseEditor,ReleaseMedia,SharePreview}.tsx, tests/shares.e2e.cjs, frontend/test/share-preview.spec.ts | Authenticated and anonymous no-store/noindex previews reuse ArticleContent; hashed expiring links, safe metadata-only management and declarations/immutable submit/resubmit implemented. Editorial processing remains Phase 5. |
| In-app and email submission/review/change/approval/schedule/publication alerts | 4, 5 | Implemented | api/client/notifications.service.ts, api/publishing/worker.ts | Owned lifecycle notification intents, release scoping, delivery leases, bounded retries and truthful local send state. Live mail remains a launch gate. |
| Filtered review queue, assignment, review links/media/verification, compare versions | 5, 9 | Implemented | api/editorial/, app/admin/, frontend/src/components/ReviewQueue.tsx | Scoped queue, assignment/claim, version snapshots, media, company verification, comparison and exact-version checklist are operational. |
| Approve, require changes with comments, reject with reason, escalate and client response | 5, 9 | Implemented | api/editorial/editorial.service.ts, api/publishing/report.controller.ts, frontend/src/components/ReviewActions.tsx | Revision/version checks, immutable reasons/checklists, Administrator escalation and version-linked client responses. Historical views hide mutation controls. |
| Edit metadata, feature/unfeature, archive, withdraw, retry | 5 | Partial | api/editorial/admin.service.ts, api/publishing/publication.service.ts | Feature, withdrawal, cancellation/reopening and publication retry implemented. Broader live metadata amendment/archive policy remains undecided. |
| Client verification/suspension, flags and authorised users | 5, 8 | Partial | api/organisations/organisation.service.ts, api/editorial/admin.service.ts, frontend/src/components/AdminPanel.tsx | Verification/suspension evidence UI and named staff/account management now exist. General case flags and support procedures remain launch decisions. |
| Taxonomy, homepage curation, guidelines and newsroom moderation | 5 | Implemented | api/editorial/admin.service.ts, schema (EditorialDocument, EditorialDocumentRevision), app/admin/[section]/page.tsx | Audited taxonomy, stable slugs, featured selection, immutable guideline revisions/public projection and independent newsroom moderation. |
| Audit of sensitive actions; version-linked reasons, diffs and audit viewer | 5, 8, 10 | Implemented | api/editorial/, api/publishing/, app/admin/[section]/page.tsx | Safe paged audit viewer records access; editorial/publication events include actors, UTC times, versions, status/revision and safe before/after values. |
| UTC storage and display in user timezone, default Pacific/Auckland | 5, 9 | Partial | api/releases/format.ts, frontend/src/components/ReleaseNavigation.tsx, tests/release-editor-policy.spec.cjs | UTC working-copy/snapshot times; user-zone display defaults Auckland. Advisory Auckland input rejects gaps/overlaps including both specified 2027 transitions. Scheduling remains Phase 6. |
| Reader Management, aggregate-first reporting, restricted account search/status, suspend/restore, logged privileged access and exports | 3C, 5, 8 | Implemented | api/editorial/admin.service.ts, frontend/src/components/AdminPanel.tsx | Aggregate-first UI, reason-bound exact lookup/export, fresh-MFA suspension/restore and access auditing. No private reading choices are returned. |
| Stage 1 owned publication and five-field report | 6, 7 | Implemented | api/publishing/, schema (OwnedReceipt), frontend/src/components/PublicationReport.tsx | Atomic owned receipt: URL, UTC publication time, status, categories and newsroom; scoped client report, CSV, print/save-as-PDF and notification state. |
| Factual distribution statements and evidence-based metrics | 6, 7, 15 | Partial | app/{how-it-works,why-us,pricing,faqs}/page.tsx, docs/DECISIONS.md | Removed unsupported public marketing, pricing and metrics. Per owner direction, conflicting claims in Terms and Privacy remain flagged for human review. |
| Destination/agreement, target selection, attempts/errors, placement evidence and status | 6, 7, 10 | Implemented | schema (Destination, DistributionTarget, DeliveryRecord, PlacementRecord) | Data model only. Any real partner operations require later approval. |
| Configurable packages, server entitlements and limits | 4, 7, 10 | Partial | api/releases/{format,entitlements,release.service}.ts, api/seed-launch.ts | Universal Launch placeholder with word/draft/submission enforcement and no price/credits. Launch commercial entitlements remain unapproved. |
| Checkout/webhook, credit ledger, invoices/refunds, finance and package administration | 5, 7, 10 | Partial | schema (Invoice, Payment, CreditLedgerEntry), backend/package.json | Data model only; all commercial operations remain deferred. |
| External outcome report, verified placement, PDF/CSV download, ready notice and consented metrics | 6, 7, 13 | Partial | api/publishing/, frontend/src/components/PublicationReport.tsx | Owned report/CSV/print-ready PDF and ready notification implemented. Partner outcomes and analytics remain outside Stage 1. |
| Named Reader, Owner, Contributor, Editor, Administrator role boundary | 8, 11B | Implemented | api/permissions/{catalogue,permission.guard,permission.service}.ts, api/staff/staff.service.ts | Finance and Support are named, invite-only roles without domain privileges. Verify new domain routes separately. |
| Secure sessions, verified identity, Argon2id, HttpOnly cookies, origin/CSRF checks, rotation, expiry and rate limits | 8, 11B | Implemented | api/auth/{settings,identity.service,http-security}.ts, api/application.ts, tests/{auth.e2e,auth-settings.spec}.cjs | Retain single-instance local throttling and transactional revocation. Shared throttling/proxy trust remain operational decisions. |
| Named first Administrator bootstrap and MFA before staff privileges | 8, 11B | Implemented | api/staff/bootstrap-first-admin.ts, api/auth/{mfa.service,mfa-crypto}.ts, tests/auth.e2e.cjs | Retain one-time local command, restricted session upgrade, TOTP and single-use backup codes. |
| Additional staff invitations/grants, recovery, fresh-factor policy | 8, 11B | Implemented | api/staff/{staff.controller,staff.service,break-glass}.ts, api/permissions/fresh-mfa.ts, tests/{auth,foundation}.e2e.cjs | Retain recipient binding, fresh Administrator authority, individual recovery, CLI restrictions and transactional audit. |
| Tenant restrictions on each read/write, assigned-release access | 8, 13 | Partial | api/permissions/permission.guard.ts, api/organisations/{team.service,release-policy}.ts | Existing organisation resources enforce scope. Add assignment and tenant predicates to release/media/report queries and tests. |
| Enforced lifecycle from Draft to Submitted, In Review, Changes Requested, Resubmitted, Approved, Scheduled, Published, Rejected, Withdrawn | 9 | Implemented | api/releases/, api/editorial/, api/publishing/ | Normal client, reviewer and Administrator entry points enforce the complete local Stage 1 lifecycle with immutable versions and explicit reasons. |
| Publish now, future schedule, cancel, retry, idempotent lock, re-check approval, withdrawal reason and notification | 5, 9, 11, 13 | Implemented | api/publishing/, tests/editorial-publication.e2e.cjs | One locked publication operation for immediate and worker execution. Rechecks approval/version/revision/status/org/due time; cancellation, invalidation, retries, withdrawal and unique intents. |
| User, credential, session, MFA and memberships | 10 | Implemented | schema, backend/prisma/migrations/, tests/foundation.e2e.cjs | Extend existing IDs and FK relationships. Explicit product last-activity reporting remains open. |
| Release, immutable revision, one canonical record shared by all surfaces | 10 | Implemented | schema (Release, ReleaseVersion), api/public/query.ts, api/releases/, api/publishing/ | All public/client/staff surfaces share one release; immutable submissions and exact approved/published pointers bind workflow and public media. |
| Industry/region, country/city, topics/tags and release joins | 10 | Implemented | schema, api/{seed,seed-demo,seed-public}.ts | Current seeded NZ taxonomy is approved locally. Taxonomy administration belongs to Phase 5. |
| MediaAsset, Review, Schedule/PublishJob, Notification | 10 | Implemented | schema (MediaAsset, ReviewRecord, PublishJob, Notification) | Model and constraints implemented. Review/publishing and worker behavior remain outside Phase 2. |
| Package/Entitlement, Payment/Credit ledger and partner target/delivery/placement entities | 10 | Implemented | schema, backend/prisma/migrations/202612100010_phase2_foundation/migration.sql | Inert contracts only. No live charges or delivery claims. |
| ReaderProfile, Bookmark, Follow, ReaderPreference, ConsentEvent | 10 | Implemented | schema, tests/auth.e2e.cjs | P3 must enforce session-derived privacy when it introduces the endpoints. |
| Next/TypeScript/Tailwind frontend, Nest/TypeScript REST API, PostgreSQL/Prisma, independent roots and locks | 11, 11A | Implemented | frontend/package{,-lock}.json, backend/package{,-lock}.json, backend/prisma.config.ts, backend/nest-cli.json | Preserve layout, migration lineage and both applications' independent lockfiles. |
| Single frontend with three protected panels and business logic in Nest | 11, 11A | Implemented | frontend/src/app/, api/editorial/, api/publishing/ | Public, Reader, Client and staff routes share the existing Next app. Nest owns authentication, review, administration, publication and reporting. |
| Local auth mail port, storage/payment adapter boundaries and usable dev outbox | 11, 11A | Partial | api/auth/{mail,local-outbox}.ts, api/media/storage.ts, backend/src/staff/read-outbox.ts | Local operator mail and filesystem storage operate without providers. A payment adapter is outside this approved package. |
| Local PostgreSQL, Redis, BullMQ and independent worker | 11, 11C | Implemented | backend/compose.yaml, backend/package.json, api/publishing/worker.ts | Pinned BullMQ/ioredis, separate worker, database-isolated queues and PostgreSQL reconciliation. Real Redis restart/concurrency integration is included. |
| Health, validated env, secrets on server, app-local examples | 11A–11C | Implemented | backend/.env.example, frontend/.env.example, api/config.ts, tests/foundation.e2e.cjs | Loopback REDIS_URL validated; API readiness checks SQL and Redis PING. Worker settings await P6. |
| Exact CORS, cookie/session security, same-origin proxy and browser acceptance | 11B | Partial | frontend/next.config.ts, api/application.ts, api/auth/http-security.ts, docs/STATUS.md | Real local Next-to-Nest cookie/CSRF round trip verified. Auth UI and hosted browser topology remain unverified. |
| Deployment contract, API/worker roots, separate environments and migration executor | 11C | Partial | docs/15-environments-and-ops.md, backend/{package.json,prisma.config.ts}, docs/adr/ADR-007-deployment-and-environments.md | Draft disabled blueprint/config locally; hosted state unverified and outside this run. |
| Local branch gates, CI/path filters, compatible migrations, health smoke, rollback/backups and promotion | 11D | Partial | .github/workflows/foundation.yml, tests/{foundation,auth}.e2e.cjs, docs/STATUS.md | Manual CI definition present; existing migration head and clean installs tested. Hosted CI, path filters, restore and promotion remain unverified. |
| Auth/MFA, expired/blocked sessions and transaction rollback tests | 13 | Implemented | tests/{auth.e2e,auth-settings.spec,mfa-crypto.spec,publisher-smoke.e2e}.cjs | Run against disposable local PostgreSQL; retain cases for every added grant. |
| Client A/B isolation, Contributor billing/admin denial, Editor global-role denial | 13 | Partial | tests/{permissions.spec,auth.e2e,releases.e2e}.cjs | Actual private release CRUD/preview/submit/recall and tenant tampering are tested. Contributor submission is denied even with a historical flag. Media/share tenant matrices are now tested; future editorial/report endpoints need their own guards. |
| Draft/editor and review tests, transitions, immutable versions, queue appears once | 13 | Implemented | tests/{releases,editorial-publication,editorial-migration}.e2e.cjs, frontend/test/editorial.spec.ts | Existing draft/editor suites retained; normal review/change/resubmit/approve/reject, immutable history, migration, race and browser coverage added. |
| DST, past times, retries, cancellation, unique publication, Approved/Published-only checks, withdrawal | 13 | Implemented | tests/editorial-time.spec.cjs, tests/editorial-publication.e2e.cjs, frontend/test/editorial.spec.ts | Auckland gap/overlap offsets, past/invalid times, cancellation/reopen, real workers/restart, stale approval, audit rollback, publication uniqueness and withdrawal. |
| Combined search/filter, stable pages, invalid/empty/error/mobile cases | 13 | Implemented | tests/public-discovery.e2e.cjs, frontend/test/public-discovery.spec.ts, frontend/src/components/Archive.tsx | Combined search/date/taxonomy, invalid params, empty results, desktop/mobile navigation and deterministic ties. |
| Reader guest resume, private/idempotent bookmarks, two devices, opt-out, unavailable articles, retained data on activation | 13 | Implemented | tests/{reader,client}.e2e.cjs, frontend/test/reader.spec.ts | Reader journeys remain covered and Publisher activation now proves that personal records and sessions are retained. |
| Payments, partner outcomes, report reconciliation including CSV/PDF | 13 | Partial | tests/editorial-publication.e2e.cjs, frontend/test/editorial.spec.ts | Owned receipt reconciliation and CSV/print path implemented and covered. Payment/partner operations and their tests remain deferred. |
| Security, backup/incident, browser/device, accessibility, performance, secret handling | 13 | Partial | api/media/storage.ts, api/permissions/fresh-mfa.ts, tests/{storage.spec,auth.e2e,foundation.e2e}.cjs | Private storage validation, session controls and both break-glass paths tested. Restore, accessibility and performance exercises remain. |
| Strict lint, typecheck, production builds and local automated suites in both apps | 13 | Implemented | frontend/package.json, frontend/test/public-pages.spec.ts, backend/package.json, docs/STATUS.md | Both apps pass the applicable gates after baseline repairs. Feature, accessibility and performance coverage have separate rows. |
| How it works, Why us and FAQs describe actual workflow/reach | 15 | Implemented | app/{how-it-works,why-us,faqs}/page.tsx | Owned-site publication and RSS are live. Copy identifies the submission portal and notification workflow as planned. |
| Pricing shows approved entitlements | 15 | Partial | app/pricing/page.tsx | Owner-approved announcement placeholder replaces unsupported amounts and allowances. Commercial entitlements await approval. |
| Contact submits validated message, consent and success/failure | 15 | Implemented | api/public/contact.controller.ts, app/contact/{ContactForm.tsx,action.ts}, tests/public-discovery.e2e.cjs | Validated and origin-checked local mail delivery, honeypot and rate limit. Dedicated success/error states. No database message body. |
| Public guidelines and staff policy agree; terms/privacy reflect real data practices | 15 | Partial | app/{editorial-guidelines,terms,privacy}/page.tsx, docs/14-privacy-data-map.md | Agree policy/version and obtain owner/legal review. |
| Protected Reader, Client, Admin, editor, queue, reports/settings routes | 15 | Implemented | app/{reader,client,admin,staff}/, api/editorial/, api/publishing/ | MFA staff routes, queue/review, admin panels, client submitted versions/reports and existing settings are implemented with backend authority. |


## Inventory

The appendix enumerates tracked application files at the starting commit. Package lockfiles are the complete per-package, version, integrity and transitive dependency inventories; optional platform packages are included in lock counts. Generated clients, build output, caches and private environment values are excluded.

### Browser routes and inline components

All 14 routes are App Router pages. Home contains NewsCard, ReleaseCard, SidebarCard and, at baseline, unused CubeCard/recentNewsCards. Its other inline data are listLayoutCards, recentReleasesData and sidebarCardsData. Featured and All Press Releases each define a separate NewsCard and allArticles. Industries, Locations and FAQs each have a local array. The remaining pages embed story, policy, price or contact values in markup. Shared components are Header and Footer. Layouts, CSS, images, favicon and converter are listed below. There are no dynamic path segments, public API handlers, client service modules or protected route groups at the baseline.

### HTTP routes in the running backend source

| Controller under backend/src | Methods and paths |
|---|---|
| auth/auth.controller.ts | POST /auth/register, /auth/verification/resend, /auth/verify-email, /auth/login, /auth/password-reset/request, /auth/password-reset/confirm, /auth/password/change, /auth/logout, /auth/logout-everywhere. GET /me, /auth/sessions. DELETE /auth/sessions/:id. |
| auth/mfa.controller.ts | POST /auth/mfa/enrol/begin, /auth/mfa/enrol/confirm, /auth/mfa/verify, /auth/mfa/backup-codes/regenerate. |
| health.controller.ts | GET /health, /health/ready. |
| organisations/membership.controller.ts | GET /me/organisations. |
| organisations/organisation.controller.ts | POST /organisations, GET /organisations/:id, POST /admin/organisations/:id/verify and /admin/organisations/:id/reject-verification. |
| organisations/team.controller.ts | POST and GET /organisations/:id/invitations, DELETE /organisations/:id/invitations/:invitationId, POST /organisations/:id/invitations/accept, PATCH /organisations/:id/members/:userId/submit-grant, DELETE /organisations/:id/members/:userId. The member parameter identifies the target. The actor comes from the session. |

### Dependency inventory at b3167b3

| Root | Runtime dependencies (resolved) | Development dependencies (resolved) |
|---|---|---|
| frontend | next 16.4.5, react and react-dom 19.2.4 | @tailwindcss/postcss and tailwindcss 4.3.0, @types/node 20.19.41, @types/react 19.2.15, @types/react-dom 19.2.3, eslint 9.39.4, eslint-config-next 16.2.6, typescript 5.9.3 |
| backend | @nestjs/common, core and platform-express 12.4.0, @prisma/adapter-pg and client 7.10.1, argon2 0.45.2, dotenv 17.4.2, otpauth 9.6.0, pg 8.23.1, reflect-metadata 0.2.2, rxjs 7.8.2, zod 4.6.7 | @eslint/js 10.0.1, @nestjs/cli 12.0.14, @types/node 24.19.2, eslint 10.15.0, jest 30.5.2, prisma 7.10.1, typescript 5.9.3, typescript-eslint 8.73.0 |

The baseline lockfiles contain 434 frontend and 697 backend package paths excluding the root. The repair adds three @fontsource-variable runtime packages (Inter, Playfair Display and JetBrains Mono at 5.3.1) and @playwright/test 1.63.0 for development. The final frontend lock has 440 package paths. See [frontend lock](../frontend/package-lock.json) and [backend lock](../backend/package-lock.json). npm installation counts only packages installed on this host. Historical vulnerability results in [the closeout](32-pr-2-2b-closeout-verification.md) include three production backend high findings in the Prisma dependency chain. This audit did not refresh registry advisories.

### Tracked paths by directory

Reproduce the complete starting tree with `git ls-tree -r --name-only b3167b3`. The following directory and filename pairs cover all 205 tracked paths, including planning sources that are never registered as runtime routes.

| Directory | Files |
|---|---|
| `./` | `.gitignore`, `AGENTS.md`, `CLAUDE.md`, `README.md` |
| `.idea/` | `.gitignore`, `The-Press-Release.iml`, `modules.xml`, `vcs.xml` |
| `.idea/inspectionProfiles/` | `Project_Default.xml` |
| `backend/` | `.env.example`, `README.md`, `compose.yaml`, `eslint.config.mjs`, `nest-cli.json`, `package-lock.json`, `package.json`, `prisma.config.ts`, `tsconfig.json` |
| `backend/prisma/migrations/202612070001_reference_data/` | `migration.sql` |
| `backend/prisma/migrations/202612090002_auth_core/` | `migration.sql` |
| `backend/prisma/migrations/202612090003_organisation_membership/` | `migration.sql` |
| `backend/prisma/migrations/202612090004_first_admin_bootstrap/` | `migration.sql` |
| `backend/prisma/migrations/202612090005_permission_boundary/` | `migration.sql` |
| `backend/prisma/migrations/202612090006_publisher_activation/` | `migration.sql` |
| `backend/prisma/migrations/202612090007_organisation_team/` | `migration.sql` |
| `backend/prisma/migrations/202612090008_invitation_issuance/` | `migration.sql` |
| `backend/prisma/migrations/202612090009_staff_mfa/` | `migration.sql` |
| `backend/prisma/migrations/` | `migration_lock.toml` |
| `backend/prisma/` | `schema.prisma` |
| `backend/src/` | `app.module.ts`, `application.ts`, `config.ts`, `health.controller.ts`, `main.ts`, `prisma.service.ts`, `seed.ts` |
| `backend/src/auth/` | `auth.controller.ts`, `http-security.ts`, `identity.service.ts`, `mail.ts`, `mfa-crypto.ts`, `mfa-options.ts`, `mfa.controller.ts`, `mfa.service.ts`, `settings.ts` |
| `backend/src/organisations/` | `membership.controller.ts`, `organisation.controller.ts`, `organisation.service.ts`, `release-policy.ts`, `team.controller.ts`, `team.service.ts` |
| `backend/src/permissions/` | `catalogue.ts`, `permission.guard.ts`, `permission.service.ts` |
| `backend/src/staff/` | `bootstrap-first-admin.ts` |
| `backend/test/` | `auth-settings.spec.cjs`, `auth.e2e.cjs`, `config.spec.cjs`, `foundation.e2e.cjs`, `mfa-crypto.spec.cjs`, `permissions.spec.cjs`, `publisher-smoke.e2e.cjs`, `release-policy.spec.cjs`, `scan-secrets.cjs` |
| `docs/` | `00-repo-audit.md`, `00a-spec-v3-delta.md`, `01-route-map.md`, `02-decision-log.md`, `03-user-stories.md`, `04-tech-options.md`, `05-implementation-plan.md`, `06-page-map.md`, `07-navigation.md`, `08-user-journeys.md`, `09-screen-inventory.md`, `10-design-system.md`, `11-copy-claims-register.md`, `12-data-model.md`, `13-permission-matrix.md`, `14-privacy-data-map.md`, `15-environments-and-ops.md`, `16-monorepo-migration-plan.md`, `17-api-conventions.md`, `18-phase-2a-archive-note.md`, `19-phase-2b-verification.md`, `20-dependency-triage.md`, `21-promotion-plan.md`, `22-prisma-advisory-analysis.md`, `23-pr-2-2-decision-pack.md`, `24-pr-2-2a-scope.md`, `25-auth-spike-report.md`, `26-pr-2-2a-verification.md`, `27-auth-fallback-brief.md`, `28-pr-2-2b-scope-and-decisions.md`, `29-pr-2-2b-verification.md`, `30-identity-and-bootstrap-review.md`, `31-mfa-design.md`, `32-audit-comparison.json`, `32-pr-2-2b-closeout-verification.md`, `32-registry-recheck.json` |
| `docs/adr/` | `ADR-001-database-and-orm.md`, `ADR-002-authentication.md`, `ADR-003-media-storage.md`, `ADR-004-scheduler-queue.md`, `ADR-005-transactional-email.md`, `ADR-006-cross-origin-sessions-and-domains.md`, `ADR-007-deployment-and-environments.md` |
| `docs/wireframes/` | `account-entry.html`, `activate.html`, `archive.html`, `article.html`, `client.html`, `editor-1.html`, `editor-2.html`, `editor-3.html`, `editor-4.html`, `editor-5.html`, `editor-6.html`, `editor-7.html`, `featured.html`, `follow-login.html`, `following.html`, `home.html`, `index.html`, `industries-detail.html`, `industries.html`, `locations-detail.html`, `locations.html`, `login.html`, `newsroom.html`, `operations.html`, `pending.html`, `preferences.html`, `publisher-login.html`, `queue.html`, `reader.html`, `readers.html`, `receipt.html`, `register.html`, `resumed.html`, `review.html`, `saved-empty.html`, `saved.html`, `search.html`, `submitted.html`, `verify.html` |
| `frontend/` | `eslint.config.mjs`, `html-to-jsx.js`, `next.config.ts`, `package-lock.json`, `package.json`, `postcss.config.mjs`, `tsconfig.json` |
| `frontend/public/assets/` | `agri_tech.png`, `auckland-hero.png`, `biotech_dunedin.png`, `favicon.png`, `fintech_hero.png`, `logo-tpr-1.png`, `logo-tpr-3.png`, `logo-tpr.png`, `press-release-logo.png`, `press-release-mark.png`, `saas_funding.png`, `sustainable_packaging.png` |
| `frontend/public/` | `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` |
| `frontend/src/app/article/` | `article.css`, `page.tsx` |
| `frontend/src/app/contact/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/editorial-guidelines/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/faqs/` | `faqs.css`, `layout.tsx`, `page.tsx` |
| `frontend/src/app/` | `favicon.ico`, `globals.css`, `layout.tsx`, `page.tsx`, `template.css` |
| `frontend/src/app/featured/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/how-it-works/` | `how-it-works.css`, `layout.tsx`, `page.tsx` |
| `frontend/src/app/industries/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/locations/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/press-releases/` | `layout.tsx`, `page.tsx` |
| `frontend/src/app/pricing/` | `layout.tsx`, `page.tsx`, `pricing.css` |
| `frontend/src/app/privacy/` | `page.tsx` |
| `frontend/src/app/terms/` | `page.tsx` |
| `frontend/src/app/why-us/` | `layout.tsx`, `page.tsx`, `why-us.css` |
| `frontend/src/components/` | `Footer.tsx`, `Header.tsx` |

## Phase 4C private-media foundation update (historical Package 1 checkpoint)

Only Package 1 is complete. The grouped matrix totals remain 36 Implemented / 36 Partial / 9 Missing / 0 Broken; this foundation does not close the end-to-end Media or share-preview rows. There are now 48 Prisma models and 16 additive migrations. Full run evidence and limitations are in [STATUS](STATUS.md).

| Requirement | Spec section | Status | Evidence | Remaining action |
|---|---|---|---|---|
| Image processing and secure private storage | 4, 10, 11B | Implemented | backend/src/media/process.ts, multipart.ts, storage.ts; backend/test/media-processing.spec.cjs, media-stream.spec.cjs, media-storage.spec.cjs | Keep dependency and launch malware/takedown review current |
| Tenant-scoped client release media API, working copy and immutable snapshots | 4, 8, 9, 10 | Implemented | backend/src/media/media.service.ts, media.controller.ts; ReleaseService; migration 202612100016_private_media; backend/test/media.e2e.cjs, media-migration.e2e.cjs | UI/package-specific end-to-end checks remain separate |
| Public release media and social metadata | 3, 4, 11B | Missing | No public media route; current public DTOs and neutral placeholders unchanged | Package 2: current Published version pointer/scope, public headers/DTOs/rendering/cards/SEO and 12 seeded local images |
| Organisation logo | 4, 7 | Missing | Processing primitive supports logo variants, no logo API/UI/public field | Package 3: Owner-only mutation and eligible newsroom rendering |
| Secure share-preview links | 4, 11B | Missing | No token table, unauthenticated preview page or token media route | Package 4: hashed tokens, DB-clock expiry, scopes, rate limits and management |
| Editor Media step and media-aware preview | 4, 7, 13 | Partial | Existing complete 4B editor retained; no upload controls advertised | Package 5: accessible upload/metadata/order/hero/video/social controls, usage, share links and logo UI |
| Acceptance/hand-testing support | 13 | Partial | New processing/streaming/DB/private API tests; focused same-origin proxy Playwright check; sample-image helper; PHASE_4B_CARRY_OVER.md | Package 6 and each later package: visibility matrix, public/token/role/UI/axe tests and final full regression |

These detailed 4C rows are a progress supplement, not additional rows added to the historical 81-row requirement matrix. No later phase is marked implemented because its supporting schema or policy exists.

## Phase 4C Run 2 — Package 2

Public media delivery is implemented using the shared Phase 3A visibility relation and explicit Published-version/VersionMedia references. Card, detail, metadata and body rendering use whitelisted snapshot metadata; the working copy cannot leak. Migration 17 adds a nullable Published-version FK and asset demo flag. Twelve demo Published releases have generated local images and immutable references. Logo and client editor UI are still pending at this package boundary. Share links remain deferred and Missing. See PHASE_4C_RUN_2.md for the Package 1 verification and changed-test explanation.

Package 3 checkpoint: Logo API/public newsroom delivery Implemented; Owner-only rights-confirmed mutations, shared quota/processor, no verification reset, same-organisation FK and safe audits are covered by logo.e2e.cjs. Migration 18 adds only Organisation.logoAssetId. Client logo controls remain Package 5.

## Phase 4C Run 2 final progress

| Requirement | Status | Evidence |
|---|---|---|
| Published-snapshot media visibility, delivery and DTOs | Implemented | backend/src/public/media.scope.ts, media.service.ts, media.controller.ts; public-media.e2e.cjs |
| Local demo image seed | Implemented | backend/src/seed-media.ts; idempotency/version-reference checks |
| Owner logo API and eligible public newsroom | Implemented | backend/src/media/logo.service.ts, logo.controller.ts; logo.e2e.cjs |
| Editor media, social choice, summary and authenticated preview | Implemented | ReleaseMedia.tsx, ReleaseEditor.tsx, ArticleContent.tsx; media-editor.spec.ts |
| Client logo controls and no-image-copy confirmation | Implemented | OrganisationLogo.tsx, ClientReleases.tsx; focused browser checks |
| Share-preview links | Missing — explicitly deferred | No token model/API/page/media route/management UI or placeholder |
| Worker, scheduling, publishing and staff takedown | Missing — outside this run | No new release-status backdoor or delivery claim |

These supplement the grouped matrix; broader workflows remain Partial where their share-link/editorial/worker requirements are deferred. There are 48 models and 18 migrations. Final command outcomes are in STATUS.md; legal/launch items remain in DECISIONS.md.

## Phase 4C Run 3 closure

The approved share-preview implementation is complete: hashed PostgreSQL-clock links, transactional caps/revocation, current-copy whitelist, scoped bytes, trusted client identity, generic failures, log hygiene, minimal SSR page and one-time management UI. No later-phase workflow was added. See [PHASE_4_CLOSURE](PHASE_4_CLOSURE.md), [LAUNCH_GATES](LAUNCH_GATES.md) and [STATUS](STATUS.md).

The main matrix now has **38 Implemented / 34 Partial / 9 Missing / 0 Broken** rows (81 total). Step 3 and Step 7 move from Partial to Implemented for the owner-approved slices. Steps 4–6 stay Partial against exact spec wording: separate intended-audience/social-preview-title fields are not implemented, despite the approved taxonomy/SEO/media/share controls working. Broader organisation, notification, report, editorial and worker rows remain Partial/Missing with their stated reasons. The historical Run 2 supplement's share-link Missing entry is superseded here. There are 49 models and 19 additive migrations.

Run 3 final evidence: both applications passed lint, typecheck and production builds; all 257 backend tests and all 92 desktop/mobile browser checks passed. The browser result is the final whole command with retries disabled after the recorded new mobile navigation timing-test correction. Automated axe assertions passed. Complete outcomes, earlier failures and local cleanup are recorded in STATUS.md.
