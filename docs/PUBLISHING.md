# Publishing workspace implementation register

## Evidence and scope

The backend and UI columns describe the baseline. The final column identifies the implementation and any remaining limits. “Done” describes the code path. Verification coverage and exceptions are recorded separately.

Baseline f644c91, 17 December 2026. Checked the Nest registration in backend/src/app.module.ts, controllers, services and schema against frontend/src/app route entry points, components, proxy and tests. Earlier inventory tables refer to older revisions. Client URLs redirect to the publisher workspace. Names below are under backend/src and frontend/src/components unless a path is given. Done in the baseline means the operation exists in code. See STATUS.md for checks actually run.

| Feature | Backend exists? | UI exists? | Status before | Plan | After and evidence |
|---|---|---|---|---| --- |
| A. Sidebar, responsive navigation, search, identity, breadcrumbs, headers | editorial/context | AdminShell, no account menu | Partial | M1 group links, add user menu, role, real crumbs and primary actions | Done · AdminShell (M1) |
| A. Server table, sorting, pagination, filter/search, visibility, selection | editorial/queue, paged without sort | ReviewQueue, AdminDirectory | Partial | M1 shared controlled table and queue sort | Done · ReviewQueue and DataTable (M1, M3) |
| A. Validated fields, modal, typed confirmation, drawer, tabs, toast, badge, empty, skeleton | n/a | scattered labels, status-chip, native confirms, loading.tsx | Partial | M1 shared components, apply as workflows change | Done · AdminUI, Taxonomy and Assurance (M1, M4) |
| A. Error, loading, empty and success, focus, keyboard, 360px, AA | bounded reads and errors | app/admin/error.tsx, admin.css, individual feedback | Partial | M1–7 responsive and axe checks | Partial · automated and manual samples, no conformance certification |
| A. Dashboard counts, activity, SLA and shortcuts | editorial.service dashboard scoped submissions | AdminOverview | Partial | M3 add ageing, pending organisations, registrations and activity | Done · AdminOverview (M3), provisional age threshold |
| B. Industry, region, city, category (Topic), tag CRUD, parent, unique slug, description, image, SEO, order, visibility, counts | admin.service taxonomy, taxonomyWrite/Delete | AdminPanel forms | Partial | M2 extend existing five models and operations, keep protected deletion | Done · Taxonomy with icons and region parent on city creation (M2) |
| B. Merge, deactivate, reorder and URL redirects | no | no | Missing | M2 transactional merges and aliases, flag URL edits | Done · protected slug changes and permanent redirects (M2) |
| B. Public directories, filters, feed, sitemap, editor options, immutable references | public/discovery, releases, reader, client | Archive, Directory, feeds, homepage fallback lists | Partial | M2 active data and snapshot policy, remove lists | Done · active live references with frozen versions (M2) |
| B. 1–3 industries, region/city, optional tags | releases/contracts and release.service | ReleaseEditor | Done | M2 retain limits, add managed tag choices | Done · ReleaseEditor (M2) |
| C. Search and status, publisher, industry, location, date, reviewer, bulk | editorial.service queue and publisher-admin.service articles | ReviewQueue and AdminDirectory | Partial | M3 add filters and bulk operations with scope checks | Done · status and classification filters, bulk featuring (M3) |
| C. Full versions, diff and preview | editorial.service detail | admin/releases/[id], adjacent comparison, ArticleContent | Partial | M3 arbitrary versions and marked differences | Done · submitted version comparison and shared article renderer (M3) |
| C. Decisions, notes, assignment, checklist, reasons | editorial.service decide, assign | ReviewActions without templates | Partial | M3 templates and review guidance | Done · ReviewActions and review history (M3) |
| C. Publish, schedule, cancel, withdraw with reason, feature | publishing/publication.service, worker, admin.service | ReviewActions | Done | M3 retain eligibility, extend curation and regression | Done · editorial and worker integration checks (M3) |
| C. Rich formatting, counter, hints and autosave | releases/format allowlist, revision checks | ReleaseEditor plain text, counter, 1.8s save | Partial | M3 toolbar and readability using safe blocks | Done · restricted Markdown toolbar with count and hint (M3) |
| D. Organisation search/filter, member and release lists, verification queue, suspension and newsroom | publisher-admin, organisations, client/decision | Publishers directory, AdminPanel verification | Partial | M4 linked detail and actionable queue | Done · queue and organisation detail (M4) |
| D. Reader/publisher account search, session summary, suspension, resend, roles | admin.service exact email, status, auth | Readers, Publishers | Partial | M4 reason-gated operations, private reading history excluded | Done · audited lookup and opt-in masked directory (M4) |
| E. Staff invite, acceptance, role, suspension, recovery, MFA | staff, auth/mfa, permissions | AdminPanel, StaffInvite, StaffMfa | Partial | M4 statuses, typed confirmation, step-up modal | Done · AdminPanel, StaffInvite and Assurance (M4) |
| E. Role matrix | permissions/catalogue and scoped checks | partial controls | Partial | M4 render role matrix from grants | Done · staff catalogue, server grants and scoped navigation (M4–6) |
| F. Featured add/remove, order, dates and homepage sections | feature flag on Release only | ReviewActions, static app/page | Partial | M3 curation controls and time windows | Done · Curation and queue (M3) |
| G. How it works, Why us, FAQs and categories, Editorial guidelines, Terms, Privacy, Pricing | EditorialDocument for guidelines | static pages plus versioned guidelines | Partial | M5 versioning, preview, publishing and FAQ ordering | Done · ContentDesk and public templates, gated legal and pricing copy (M5) |
| H. Packages, prices, member/storage/release limits, organisation overrides | Package, Entitlement, ensureLaunch, fixed policy | static pricing | Partial | M5 configurable limits, prices off by default | Done · Packages and effectivePlan (M5), prices gated |
| I. Enquiry inbox, status and email reply | public/contact mail only | contact form | Missing | M6 document opt-in proposal and retention decision, preserve mail boundary | Partial · local contact mail only, external email client (M6) |
| I. Subscribers, consent date, CSV, unsubscribe | ReaderPreference and ConsentEvent | Reader opt-out, staff totals | Partial | M6 restricted audited operations | Done · verified consent, reasoned export and opt-out (M6) |
| J. Branding, social, footer, defaults, robots, sitemap, contact, banner | no settings API | static Header, Footer, seo, robots | Missing | M5 validated site settings | Done · settings and public identity, local asset paths (M5) |
| J. SEO overrides, OG, Twitter, canonical, structured data, RSS and news sitemap | stored SEO omitted from public read | seo, feeds, Article schema | Partial | M2 term metadata, M5 release metadata and discovery | Done · standard sitemap and RSS, separate news sitemap deferred (M5) |
| K. Safe audit and filters by actor, action, entity and date | admin.service.audit paged | AdminPanel without filters | Partial | M6 filters and safe projection | Done · AdminPanel and filtered audit projection (M6) |
| K. Published volume, top classifications, turnaround, CSV | owned receipt only | PublicationReport only | Missing | M6 separate aggregate report, preserve client report | Done · Operations, receipt and review aggregates (M6) |
| K. Mutation auditing | transaction events in existing services | audit viewer | Partial | M1–7 cover new writes | Done · admin write paths record audit events (M1–6) |
| L. Latest, Featured, Industry, Location, search, pages, sort, breadcrumbs | public/query cursor, filters, PostgreSQL text | Archive, ReleaseList | Partial | M7 sorting, highlights and empty results | Done · archive sort, classification suggestions, highlights and pagination (M7) |
| L. Related stories, sharing, print, publisher, gallery | discovery and media | ArticleContent, related, newsroom link | Partial | M7 article tools and attribution | Done · ArticleActions, publication block and gallery (M7) |
| L. Skip links, 404, 500, consent, demo visibility | production demo guard | PublicPage, app/error, not-found, fictional fallback | Partial | M3/M7 remove production samples, check cookies and accessibility | Done · existing notices and fallbacks, explicit sample visibility (M7) |
| M. Strict validation, permissions, CSRF, Origin, rate limits, IDOR | SessionGuard, PermissionGuard, Zod and domain locks | same-origin proxy | Done | Reuse guards, test new operations on disposable fixtures | Done · guards and strict schemas, HTTP role and tenant tests |
| M. Additive migrations, local seed and independent lockfiles | Prisma and seed-environment | independent installs | Done | Preserve existing migrations and operator data | Done · three additive migrations and local-only seed, no dependency changes |
| M. Unit, HTTP and Playwright coverage | Jest fixture | frontend/test | Partial | Verify each milestone, full regression and hand-test notes | Done · regression results below and in STATUS.md |

## Owner boundaries

- Stable taxonomy slugs remain the default. Gate changing an existing public URL. No rewrite of ReleaseVersion, VersionMedia, editorial revision or owned receipt history.
- Reader management stays aggregate-first with reasoned access. Finance and Support have no operational grants. Retain the configured owner exception and require existing fresh assurance for sensitive actions.
- Contact bodies stay outside PostgreSQL. Prices, legal wording, newsletter access and retention need owner review before launch. Do not enable hosted changes or use provider credentials during local testing.

## Route and access reference

The web paths below use the site origin. The API paths are relative to Nest. The frontend sends private browser requests through its existing same-origin `/api` proxy. The table lists additions, followed by material changes to existing handlers. The new operations live in existing Nest modules.

| Area | New web routes | New API handlers |
|---|---|---|
| Taxonomy | `/categories/[slug]`, `/tags/[slug]` and their `/feed.xml` suffixes | `PATCH /admin/taxonomy`, `GET /public/categories`, `GET /public/tags`, `GET /public/terms/:group/:slug` |
| Homepage | `/admin/curation` | `GET` and `PATCH /admin/curation`, `GET /public/home` |
| Account support | `/admin/organisations/[id]` | `POST /admin/readers/directory`, `POST /admin/readers/:id/resend` |
| CMS and identity | `/admin/pages?page=faqs` and the other page keys, `/admin/settings` | `GET` and `PATCH /admin/pages/:key`, `GET /public/pages/:key` |
| Plans | `/admin/packages` | `GET` and `PATCH /admin/packages`, `GET /public/packages` |
| Operations | `/admin/reports`, `/admin/subscribers`, optional `/admin/inbox` | `GET /admin/reports`, `POST /admin/subscribers`, `POST /admin/subscribers/unsubscribe`, `POST /admin/inbox` |

Existing dashboard, review, taxonomy, organisations, account lookup, staff, audit, discovery and feature handlers have expanded results or input options. The CMS accepts `how-it-works`, `why-us`, `faqs`, `guidelines`, `pricing`, `terms`, `privacy` and `settings`. Public reads return published values only. Settings and pages use the same revision checks. A missing publication uses the existing public template. The revision selector lists the latest 20 publications.

| Role | Access | Limits |
|---|---|---|
| Administrator | Reviews, publication, curation, taxonomy, copy, settings, packages, people, exports and audit | Assignment, self-action, verification, last administrator and assurance rules still apply |
| Editor | Scoped queue, assigned reviews, approval, rejection and requests for changes | Cannot publish or access administration |
| Finance or Support | No operational staff grants | Invitation alone provides no admin access |
| Client Owner | Organisation and team, releases, media, submission and receipts | Own organisation, subject to eligibility and limits |
| Client Contributor | Drafting, preview, duplication, media and receipts | Own organisation, no submission or staff grants |
| Reader or visitor | Public releases and directories, plus personal tools for a signed-in Reader | No staff access |

Staff use the runtime permission catalogue. Sensitive staff and organisation actions, reader suspension or restoration, account exports, directory access, verification resends, package mutations and audience operations check fresh assurance. The configured password-only owner retains the documented exception. A role change can require signing in again.

### Needs owner decision before enabling

| Control | Where to configure | Decision |
|---|---|---|
| `TAXONOMY_SLUG_EDITS=true` | Backend | Permit changes to existing public addresses. Merges already retain old paths. |
| `ADMIN_ACCOUNT_DIRECTORY=true` | Both apps | Approve purpose and audience for masked account browsing. Exact-email support works independently. |
| `CMS_LEGAL_PUBLISH=true` | Backend | Review Terms and Privacy, including actual mail, contact, consent and retention practices. |
| `PUBLIC_PRICING=true` | Backend | Approve public NZD prices and copy. Plans enforce limits without collecting payments. |
| `ADMIN_CONTACT_INBOX=true` | Both apps, development/test local outbox only | See M6 for proposed retention. No live mailbox is connected. |

All five switches are off by default. Keep demo visibility off outside fixtures. Confirm the 24-hour queue warning, launch role and MFA policy, newsletter wording and suppression process, seeded industry labels and any separate news sitemap before launch. Staff need a defined purpose for consent exports. The browser tests exercise disposable data and do not send marketing mail.

## Local verification and hand tests

Run from the repository root in PowerShell with Node 24.18.0, installed dependencies, local Chromium, the existing backend environment, and healthy Compose services. Never run seed or migration commands on the operator database for these tests. The HTTP and browser harnesses create their own databases and outboxes. Keep separate browser projects in separate invocations for staff operations to avoid sharing the authentication quota.

```powershell
docker compose -p tpr_phase2b -f backend/compose.yaml ps
npm.cmd --prefix backend run lint
npm.cmd --prefix backend run typecheck
npm.cmd --prefix backend run build
npm.cmd --prefix backend test
npm.cmd --prefix backend run test:e2e
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run typecheck
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run test:smoke
```

### M1 — workspace

```powershell
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "environment owner" --debug
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=mobile --grep "environment owner"
```

Step through the owner login in the disposable Inspector session. Open the account menu using Enter, close with Escape and check focus returns. Open the mobile navigation, select Review queue, search, filter and sort by Release, then hide Reviewer under Columns. Use Previous and Next with a full data set. Check zero results and Clear filters. In Taxonomy create a disposable term, cancel deletion, then verify that Confirm is disabled until its exact slug is entered. The server rejects used categories regardless of confirmation.

### M2 — managed taxonomy

Migration 202612170022_managed_taxonomy extends the five existing tables. Existing local idempotent classification seeds pick up active defaults. No seed against a hosted database. Topics represent categories. Industry, region, city and topic references in ReleaseVersion.snapshot.taxonomy are immutable IDs. Tags retain submitted slug strings. Review views resolve IDs to labels, so a label can change independently of the submission. Merging moves live join rows, follows and slug-based profile references to the active target and retains the source row for history. Same-region city merges preserve the parent. Resolve conflicts between duplicate city slugs before merging regions. The editorial receipt is never rewritten by a taxonomy action.

Existing GET and POST /admin/taxonomy and DELETE /admin/taxonomy/:kind/:id are extended. PATCH /admin/taxonomy accepts up, down and merge. Public reads add GET /public/terms/:group/:slug, /public/categories and /public/tags. Category and tag pages and their feed.xml routes join the existing industry and location routes. Changes to a slug require TAXONOMY_SLUG_EDITS=true on the API, disabled by default. The proxy returns HTTP 301 for previous page and feed addresses, preserving the query. Aliases reserve old addresses. Hidden destinations give a 404 until reactivated.

```powershell
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "managed terms" --debug
```

In /admin/taxonomy create two industries, check auto-generated slugs and counts, then use Details & merge for description, icon, visibility and SEO. Change order and compare /industries. Try merging one term into the other. Enter the source slug and check both the public page and its feed. Verify an unused third term can be deleted. Check classification step four on a disposable publisher draft. Inactive terms cannot be submitted.

### M3 — publication and homepage

Migration 202612170023_curation adds optional start and end instants and a priority. GET and PATCH /admin/curation manage homepage sections. GET /public/home reads the published selection. PATCH /admin/releases/:id/feature accepts a rank and UTC window. GET /admin/releases adds reviewer, organisation (publisher), industry, region/city and updated date filters. GET /admin/dashboard restricts new account, pending organisation and activity figures to administrators.

```powershell
npm.cmd --prefix frontend run test:smoke -- editorial.spec.ts --project=desktop --grep "staff MFA review changes resubmission publication withdrawal and staff pages at 1280" --debug
```

- In the publisher Story step select text and format it. Save, reload and check the preview. Content stays in the restricted Markdown format. The 30-word sentence hint is advisory.
- In /admin/review, filter by publisher and reviewer, open an assigned submission, use a reason template and request changes. After resubmission use Compare with, check the submitted story, media and checklist, then approve. Comparison marks added and removed lines. The 24-hour age warning is a provisional operational threshold and does not change eligibility.
- Use Publish now or schedule with explicit offset and IANA timezone. The existing worker runs via npm.cmd --prefix backend run start:worker only with the intended database and Redis configured. Do not start it against the operator database to test. Verify the public article, feed.xml, sitemap.xml and the publisher report. Withdraw with a reason and check the URL returns 404.
- Filter for Published, select rows to feature or remove together and inspect /admin/curation. Set rank, inclusive start and exclusive end in UTC. Bulk selection applies existing per-release transactions and reports partial progress on failure. In Sections toggle and move modules, save and reload the homepage.

### M4 — people and access

```powershell
npm.cmd --prefix frontend run test:smoke -- account-admin.spec.ts --project=desktop --grep "Administrator verifies" --debug
```

- In /admin/organisations search or choose Pending verification. Open Members and releases, verify with evidence, check the newsroom and try suspending it with a reason. GET /admin/organisations accepts q, status, page and id. /admin/organisations/[id] shows active memberships and the last 20 updated stories.
- In /admin/staff inspect the live role catalogue and recent invitation outcomes (last 100, no tokens). Invite a named user. Test step-up using an unused backup code. Check access, reset and revoke with a different administrator. Only the configured owner keeps the explicit password-only exception. The four existing staff mutation endpoints enforce actor and last administrator protections.
- In /admin/readers use an exact email with a reason. Check membership and session times. Use POST /admin/readers/:id/resend for an active, unverified non-staff account. Delivery depends on configured mail. POST /admin/readers/directory is disabled by default. Only with privacy approval, set ADMIN_ACCOUNT_DIRECTORY=true on both apps to enable reasoned, MFA-protected search by name and role with masked addresses. Exports exclude sessions and reading interests.

### M5 — pages, packages, settings and discovery

```powershell
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "owner previews" --debug
```

- Use /admin/pages to choose a page. Edit the plain text, add FAQ categories and questions, reorder and preview. Save a draft and compare the public URL, publish and reload. Load an earlier revision to start a rollback. Original templates remain the fallback until the first publication. /admin/guidelines still publishes directly to the same immutable revision history. GET and PATCH /admin/pages/:key check the draft and live revision on publish. GET /public/pages/:key accepts only public keys. The guarded local seed adds an unpublished How it works draft once when the demo contributor exists.
- Open /admin/settings. Try a banner, local /assets/ image path, public contact address, social and footer links, index and sitemap controls. Publish and reload a public page, robots.txt and sitemap.xml. The form recipient remains the separately configured mail destination. Restart the app with CMS_LEGAL_PUBLISH=true only after legal approval for Terms and Privacy. PUBLIC_PRICING=true on the backend gates pricing copy and the active priced catalogue. Both gates default off.
- In /admin/packages create a test package, change limits, then select it in /admin/organisations/[id]. Leave overrides blank to inherit. Inspect client/releases/entitlements as that publisher and try exceeding member, storage or rolling 24-hour submission limits. Existing assets and members survive reductions. GET and PATCH /admin/packages manage plans, assignments and deletion of unused plans. GET /public/packages excludes assignment counts and unpriced packages. The launch plan is the default and cannot be deleted. Inactive plans keep existing assignments. There is no billing or credit consumption. Migration 202612170024_entitlement_overrides adds a nullable JSONB column and organisation index.
- Inspect a published release and taxonomy page for custom titles, descriptions, canonical URL, social tags and breadcrumbs, then compare RSS. NewsArticle reads the title of the published article and the SEO summary. The existing publication transaction copies the selected version's SEO into the public projection. The standard sitemap covers eligible pages. A separate news sitemap awaits a confirmed publisher identity and eligibility.

### M6 — audit, reporting, consent and enquiries

```powershell
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "owner exports" --debug
npm.cmd --prefix backend run test:e2e -- --testPathPatterns=editorial-publication
```

- /admin/audit and GET /admin/audit filter by actor and entity UUID, action substring and inclusive UTC date range. The viewer omits notes, names, search queries, nested payloads and operational reasons.
- /admin/reports and GET /admin/reports use inclusive Auckland dates and day, month or year grouping. Compare the CSV with receipt totals, publication-time industry and region names, and the first approve, changes or reject decision on each version. Withdrawals remain in historical figures. The publisher report remains separate.
- In /reader/preferences opt in as a verified reader. In /admin/subscribers give a reason, find that address and export CSV. Type the address to confirm unsubscribe. Check preferences and audit. POST /admin/subscribers and /admin/subscribers/unsubscribe require fresh assurance, record access and omit individual reading interests. CSV generation quotes cells, neutralises formula prefixes and pages results. Simultaneous consent changes can affect multi-page exports. Recheck consent before any send. No marketing mail is sent.
- Contact is email-only. ADMIN_CONTACT_INBOX=true on both services enables /admin/inbox for new contact-prefixed local outbox messages. POST /admin/inbox works only in development/test with local-outbox transport. The staff member enters a reason and verifies, opens a mail draft in their own email app, then marks the message replied or closed manually. No automatic sending. PostgreSQL stores an opaque audit reference and status, never the message or address. Earlier unprefixed messages, account notifications and credentials are excluded. Leave this off until approved. Proposed policy for owner review is to restrict access to designated administrators, review open items monthly and remove resolved local copies 30 days after closure subject to authorised holds. No purge is scheduled. A production mailbox integration, retention and suppression process need approval.

### M7 — public regression

```powershell
npm.cmd --prefix frontend run test:smoke -- public-pages.spec.ts public-discovery.spec.ts --project=desktop
npm.cmd --prefix frontend run test:smoke -- public-pages.spec.ts public-discovery.spec.ts --project=mobile
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=mobile --grep "new administration pages" --debug
```

- Use /press-releases?q=estuaries in the demo fixture. Check the highlighted title, then sort oldest first and follow a card. Try a one-character typo in an active classification name, check the suggested filter when there are no matches and clear filters. Suggestions cover taxonomy terms only. The PostgreSQL full-text search still requires word matches.
- Check /featured, location, industry, category and tag pages with filters. Default featured order preserves curation rank. Explicit date sorting uses the publication instant and ID in both cursor directions. Follow a newsroom, check related stories, try sharing and inspect print preview. On unsupported browsers use the clipboard or manual URL field. With demo visibility disabled fictional examples are hidden and sample routes return 404.
- No new analytics, advertising or optional tracking cookies were introduced. Review any new tracking and the existing privacy copy before launch.
- Run the complete verification commands above in order. Backend test scripts rebuild dist, which the browser fixture needs throughout its run. The full smoke runner starts a fresh API for each public viewport and each private journey a fresh database. Failures keep a nonzero exit code while later independent journeys continue. Run one staff journey per manual invocation.

## Verification evidence and limits

Verification was local on Windows with Node 24.18.0, Chromium, Compose PostgreSQL and Redis. All fixture data was disposable. No operator migration, reset, hosted deployment, external send, payment or automatic purge was run. Neither dependency lockfile changed.

| Check | Result |
|---|---|
| Backend lint, typecheck and build | Passed |
| Backend unit tests | 22 suites, 162 passed, 12.466 seconds |
| Backend integration tests | 22 suites, 167 passed, 599.843 seconds |
| Frontend lint, typecheck and production build | Passed, 44 of 44 pages generated |
| Browser smoke | 150 distinct passes across 110 independent batches, 75 desktop and 75 mobile, zero skips, failures or retries |

### What these checks exercised

- The HTTP suite includes assignment and cross-organisation access, self-review protection, race handling, fresh assurance, CSRF, taxonomy history and deletion guards, recovery using two Redis workers, audit rollback, draft isolation, plan assignment, consent and local-outbox isolation. The historical migration test now inserts only columns present at the migration being tested.
- The browser matrix includes create, edit, typed delete and merge, 301 page and feed redirects, review to publication and withdrawal, staff invitation and role changes after a step-up, organisation decisions, content preview and publication, banner changes, CSV downloads and audit redaction. Browser journeys also exercise the publisher correction and receipt paths.
- A separate API exercise used a fresh database and process-only flags. Renaming a region then its city resolved both historical city paths to the final location. Reusing the old region address was rejected. The masked directory omitted the full email, and the resend request was accepted. Temporary legal and pricing copy was readable when enabled. A priced plan appeared, disappeared on deactivation and was deletable when unused. Only synthetic content was used.
- Manual inspection of fixture screenshots showed four dashboard counts and a tabular queue at 1440px. At 390px the counts used two columns and each record retained its field labels. At 1280px the public story kept the linked publisher, time, sharing and print controls above the text. At 390px the long headline wrapped and related cards stacked. Neutral artwork represents image-free fixtures.
- The Pages and Settings captures show full-width writing fields within the 1280px editor, paired short setting fields and separate search controls. At 360px the page links wrap and actions stack. Long input values scroll within native controls. The six new sections in the owner viewport check run at 360, 390, 768 and 1280px with axe WCAG A/AA rules and page-width assertions. These are sampled accessibility checks. They do not establish site-wide conformance, screen-reader compatibility or results on physical devices.
- The first complete smoke run exposed six failures. Subsequent checks caught a second ambiguous FAQ control. The release review page now normalises empty comparison values and retains valid comparisons. Tests wait for slug redirects, distinguish visible controls and load the previous revision in the second browser before writing the new revision. They retain the stale-write, public copy and withdrawal assertions.
- Rebuilding the API during a run removed a required file, and a repeated fixture migration later timed out. The final browser run used a separate copy of the compiled apps and the same test scripts and dependencies. A hash comparison of 391 files, including the API build, migrations, browser tests and frontend source, found no differences. A full run migrates and seeds a disposable template once, then clones its database and media into an isolated fixture for each batch. Every batch starts a new API and outbox. A focused invocation still migrates its own fixture directly.
- Production mail and storage providers, live payment processing, retention jobs and external search-engine eligibility remain outside these tests. The formatting toolbar inserts supported Markdown. Search suggestions cover active classifications. No load test or production performance measurement was run.

### Local history

| Milestone | Commit | Main change |
|---|---|---|
| M1 | 3d803ac | Gap register, workspace navigation, table and shared controls |
| M2 | 6c90413 | Managed classifications, URL history and discovery |
| M3 | da9c397 | Editorial workflow, version review and curation |
| M4 | 6db0f53 | Organisation and account tools and staff assurance |
| M5 | 0cfacc2 | CMS, settings, SEO and package limits |
| M6 | 07260f8 | Reports, audit search and consent tools |
| M7 | 2de3aa7 and the follow-up containing this entry | Public polish, historical links, layout and regression checks |

A separate local commit, 2de3aa7, captured the first M7 changes along with an existing admin-guide PDF during testing. Its history and PDF were preserved.
