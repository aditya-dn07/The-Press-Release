# Local verification status

## Publisher submission and queue feedback — 18 December 2026

Submitting and resubmitting open `/publisher/releases` after the API confirms the expected article and status. A one-time alert links to the status page. Invalid stories show the word deficit or excess next to the action. If the request fails the editor retains the draft and points to Releases to check the outcome. An open, visible `/admin/review` queue refreshes every 15 seconds and on return, respecting the current filters. A saved draft still requires Owner submission.

Desktop and mobile Playwright tests exercise an eight-word story, four checked declarations, correction to 50 words, a simulated 503, retry, the submitted row, one-time confirmation, and an already open admin queue. Final verification passed backend lint, typecheck, build, 199 unit tests and 182 end-to-end tests. Frontend lint, typecheck, build and all 156 Playwright checks passed with retries disabled. The report test now waits for its canonical URL before checking CSV download on the same page. No API, permission, migration or dependency changes.

Deployment is frontend only. Publisher media uses local files on the API service. Back up and migrate release media to persistent storage before replacing that instance.

## Submission, article previews and card images — 17 December 2026

A saved publisher draft stays out of review until the verified organisation’s Owner submits a version. The editor links directly to the submission step, lists missing fields and counts the required declarations. Administrators can search drafts separately from review submissions at `/admin/review?status=Draft`. Returning to the review queue refreshes it. No permission, rate limit, database schema or submission policy changed.

The admin article view uses the shared article renderer with ordered private media and a visibly separate private boilerplate. White workspaces retain readable text in OS dark mode. The shared editor supports writing below a table from its toolbar or keyboard. In Basics the publisher can preview and choose a card image, or open Media to upload with rights and alt text. The existing hero flag controls the card and the main article image.

Escape closes the inner CMS upload dialog and returns focus to the media picker. Administrators can restore the built-in How it works, Why us or FAQs page when the saved and published copies match. Restoration requires confirmation and writes new audited revisions. See [restoration safeguards](RICH_TEXT.md#closing-nested-dialogs-and-restoring-a-built-in-page) and [editor hand-test instructions](RICH_TEXT.md#writing-after-tables-and-choosing-an-article-card-image).

Backend lint, typecheck, build, 199 unit tests in 24 suites and 182 integration tests in 22 suites passed. Focused Playwright checks passed for a publisher save, verified Owner submission, draft and queue visibility, selection of a second image, image rights and alt text, table exits, dark admin preview, version review, public card and RSS output. Visual checks covered 360px and 1280px article previews and 390px and 1440px draft directories. Browser data came from disposable local fixtures.

On 18 December 2026 the final frontend lint, typecheck and production build passed. The complete unfiltered browser run passed 156/156 in 116 batches, with 78 desktop and 78 mobile checks, zero skips and retries disabled. The account test waits for the loaded dashboard before interacting with its responsive navigation. The new submission test uses the verification UI and a separate local fixture to stay within the normal request budget. Mobile viewport tests use Chromium emulation.

## Administrator media library — 17 December 2026

The administrator library at `/admin/media` and the shared editor on all seven CMS pages, FAQ answers and the guidelines shortcut now use the same rights-checked image collection. It supports upload, search, visibility filters, metadata editing, usage links, storage totals and deletion of unused assets. The existing upload pipeline re-encodes images to WebP. The new additive migration `202612170026_cms_media` stores the processed thumbnail and hero and binds alt text, caption and credit to each saved CMS revision. There is no historical rewrite or new dependency. See [media rules, endpoints and walkthrough](RICH_TEXT.md#administrator-media-library-extension).

The page and media writes share a transaction lock. Draft and historical references protect the file from deletion. Public access requires a current published placement and respects legal and pricing gates, including on conditional GET. Administrators can change the defaults used when saving a new revision. The owner should review the website-wide rights wording, shared quota defaults and long-term retention of revision assets.

Backend lint, typecheck, build, 199/199 unit tests in 24 suites and 181/181 integration tests in 22 suites passed. Checks include CSRF and Origin enforcement, publisher and Editor denial, image namespace isolation, EXIF stripping, quotas, metadata injection, stale updates, audit events and loss of public access on removing the last live placement. Frontend lint, typecheck and build passed. The focused desktop and mobile journeys verified private and public image delivery, all seven page editors, the guidelines shortcut, protected deletion and the publishing gates. Tests used synthetic media in disposable local databases.

The unfiltered production-build browser run passed 154/154 checks across 114 batches with retries disabled and no skips. Each viewport project passed 77 checks. Axe checks on the library, upload dialog and editor picker reported no WCAG A or AA violations under the configured rules. Visual inspection of the 360px and 1280px screenshots confirmed readable upload controls and a responsive image, caption and credit in the published FAQ. These are Chromium checks, with no physical-device or native screen-reader testing.

## Shared rich text — 17 December 2026

The publisher, administrator and CMS forms use the same client-only ProseMirror editor. Nest validates a versioned JSON document and derives text for the existing limits, discovery, metadata and XML. Migration 202612170025_rich_text adds columns only. Legacy stories still render and immutable submissions stay intact. Reviewers can propose a quoted edit for the publisher to accept in a new draft revision. The administrator correction path remains separate. See [design, route inventory, limits, tests and walkthrough](RICH_TEXT.md).

Both applications passed lint, typecheck and production build. Backend results were 195/195 unit tests in 23 suites and 179/179 integration tests in 22 suites. The same 30 hostile inputs were rejected through eight HTTP entry points. The unfiltered Chromium run passed 152/152 in 112 batches, 76 desktop and 76 mobile, with retries disabled and no skips. The new end-to-end Story journey passed at 1280px and 360px. The CMS journey also passed on both projects. The fixture harness used disposable databases and private media. No operator migration, reset or deployment was performed.

Visual checks covered the editing canvas and published copy at both sizes. Wide tables scroll inside their own region. The print-width check, dark contrast check and scoped axe scans passed. Actual Word and Google Docs clipboard sessions, physical devices and native screen readers were outside this automated run.

## M7 — public discovery, accessibility and full regression — 17 December 2026

Improved archive filtering, chronological sorting, search highlights and suggestions, demo visibility, publisher attribution, sharing and print. Corrected historical version links and desktop CMS form layout. A separate local commit (2de3aa7) captured the initial M7 work and the existing guide PDF. This follow-up preserves that history.

Final local checks passed. Both apps passed lint, typecheck and build. Backend unit tests passed 162/162 in 22 suites and integration tests passed 167/167 in 22 suites (599.843s). The unfiltered Chromium run passed 150/150 in 110 independent batches (75 desktop, 75 mobile, zero retries and skips). A focused FAQ pass preceded the full run and is excluded from 150. The smoke runner now clones a fresh test database and media from a single disposable seeded template for each batch. After earlier build overlap and a fixture timeout the browser checks used an isolated build copy. The comparison covered 391 matching files.

Reviewed desktop and mobile screenshots of the dashboard, article, content editor and settings. The extra local API check exercised opt-in URL changes, masked accounts, verification resend, legal copy and pricing using synthetic data. No production services or operator data were changed. See the [gap table, routes, owner decisions, hand tests and evidence](PUBLISHING.md).

## M6 — operational reports, audit and consent — 17 December 2026

Backend lint, typecheck, build, 162 unit and 14 integration tests passed. Frontend lint, typecheck, build and the desktop report, CSV, subscriber and audit filter journey passed. Contact-only inbox isolation and status handling ran with a local test outbox. Live delivery and production retention are unapproved.

## M5 — versioned content, site identity, SEO and packages — 17 December 2026

Backend lint, typecheck, build and 161 unit tests passed. Eight focused suites passed across runs (65 cases). Seven passed together and the editorial suite passed all 12 in 40.9s after host interruptions during earlier attempts. Frontend lint, typecheck and production build passed. The desktop owner browser journey verified draft isolation, preview, publication, public FAQ expansion, banner updates and restoration. Public pricing and legal replacement remain opt-in. No production settings or mail were changed.

## M4 — organisations, accounts and staff — 17 December 2026

Both apps passed lint, typecheck and build. Backend passed 160 unit and 10 editorial integration tests in the isolated run. The desktop organisation and staff smoke journey passed, including verification, newsroom visibility, invite after expired MFA, role and status changes, password recovery, MFA reset and revocation. Live mail was not exercised. The optional account directory stays disabled pending approval.

## M3 editorial and homepage controls — 17 December 2026

Migration 202612170023_curation, ordered and timed featured selection, reconfigurable home sections, dashboard counts and age warnings, filters, bulk curation, version comparison, reason templates and a Markdown formatting toolbar. Both builds, lint and typechecks passed, as did 160 unit tests and 9 editorial-publication integration tests. A curation audit key went into a UUID field on first run and was moved to event metadata. Corrected the resubmission test to start review and wait for the publisher response. The 1280px MFA editorial journey passed (29.3s), including organisation verification, comparison, approval, public article, RSS and sitemap inclusion, withdrawal, absence from XML and a 404. See [hand tests](PUBLISHING.md).

## M2 managed taxonomy — 17 December 2026

Added migration 202612170022_managed_taxonomy, admin fields, reordering, visibility, merge, reference protections, 301 page and RSS redirects, public category/tag routes and live editor choices. See [scope and hand tests](PUBLISHING.md). Existing slug edits require explicit opt-in. Both apps passed lint, typecheck and build, 159 backend unit tests, and 52 focused integration checks (taxonomy-delete, public-discovery, releases and reader). Both desktop owner smoke tests passed including typed deletion, merge, HTTP 301 for page and feed, SEO title and sitemap. Merge integration compared the submitted JSON before and after and checked the live join. Local disposable fixtures only.

## M1 — admin shell and shared controls, 17 December 2026

See [publishing register](PUBLISHING.md) for the baseline gap table and local commands. Grouped existing navigation, account menu, page actions and keyboard support. The review queue uses a reusable table with server sorting, filters, search, columns and paging. Added field, badge, overlay, tab, skeleton and feedback components. Category deletion requires the exact slug. Bulk operations follow in M3.

Both apps passed lint, typecheck and build. Backend passed 158 unit and 160 integration tests (22 suites, 416.489s), using disposable fixtures. The sandbox blocked child-process tests on first attempt. After normal child process access, all passed. Frontend owner-login.spec.ts passed desktop and mobile independently, plus the desktop Administrator taxonomy/guidance/account journey in account-admin.spec.ts. Running both owner projects in a single fixture exhausted its shared quota. No limits changed. Axe caught a mismatched account label, fixed and rerun. Inspected OS temp tpr-owner-password-20261216/admin-1280.png and admin-360.png for sidebar, mobile search, dashboard grid and complete filter labels. Full browser regression reserved for M7.

## Admin operations audit — 17 December 2026

Production follow-up on 8e2c6f3 confirmed owner sign-in without a verification code, all eight owner tabs on desktop and mobile, the Security redirect and logout protection. One approved QA tag was created, renamed and deleted. The taxonomy count returned to zero after reload and all three events appeared in Audit log.

The owner explicitly approved deletion of unused taxonomy categories and removal of their unneeded Security tab. The owner now has eight navigation tabs; old Security URLs redirect to the dashboard. MFA staff retain their verification page. Self-staff role, suspension and recovery controls match the existing API restrictions. Staff invitations default to Editor and use transport-independent delivery feedback.

The new category Delete action is authenticated, CSRF-protected, confirmed and audited. Current release links, immutable historical versions, Reader follows, organisation classifications and child cities prevent deletion. Category/follow/profile locks protect concurrent changes. Existing category slugs remain immutable. No database migration or environment change is required.

An observed live workspace loading stall led to bounded staff API requests, request-scoped context memoization, refetching error retries and a native escape link available before hydration. The final isolated outage browser check passed for context deduplication, segment retry, layout retry and suspended-route recovery.

Validation passed: both builds, backend/frontend lint and typecheck (zero TypeScript errors), 152 unit checks, 23 category-deletion integration checks, 11 Reader integration checks and 24 desktop/mobile operations browser journeys. The final owner/staff visual journeys were rerun after the request changes. Earlier fixture/build overlap and strict select-label matching failures were resolved; the matrix's 24 distinct checks all passed. Evidence: OS temp `tpr-admin-regression-20261217.json` and `.log`, `tpr-admin-recovery-20261217.mjs`, `tpr-owner-password-20261216/`, `tpr-ui-audit-2026-12-12/`.

Production baseline: all nine original tabs were opened on desktop and at 390px; required/invalid category fields were checked without creating records. The later Readers loading stall recovered after a full refresh. Missing-account feedback, owner profile lookup/export and protection against suspending staff through Reader management were verified. Production Review/Organisations were empty and Staff contained only the owner; their populated workflows were exercised with disposable local data. Post-deployment category CRUD uses clearly named QA records and is checked separately from this baseline.

## Owner ID/password sign-in — 17 December 2026

The owner explicitly requested administrator ID/password login without verification codes. `ADMIN_ENV_ENABLED=true`, `ADMIN_REQUIRE_MFA=false` and the configured `ADMIN_EMAIL` now allow that one active environment-managed Administrator to open `/admin` directly. Sessions retain truthful password assurance and no MFA timestamp. Current grants, account status and login time are checked on every protected request. Other staff retain MFA, and public Reader registration still verifies email. The unneeded owner Security tab was subsequently removed by request; its URL redirects to the dashboard, while MFA staff retain verification. ID/password changes revoke existing sessions.

Both builds, backend/frontend lint and typecheck passed. All 152 unit tests passed. Eight browser journeys passed: direct owner login, all admin tabs, taxonomy create/edit/reload, logout and no-code Security presentation at desktop/mobile, plus the six Reader/staff authentication regressions. The owner dashboard and Security views also passed tablet overflow checks; the new owner Security presentation had no WCAG AA axe violations. Logs: OS temp `tpr-owner-desktop-20261217.log`, `tpr-owner-mobile-20261217.log`, `tpr-owner-auth-regression-20261217.log`; screenshots: `tpr-owner-password-20261216/`.

Database integration checks covered direct password access, sensitive permissions without owner OTP, retained MFA for another Administrator, CSRF, email/password rotation, session invalidation, logout and role revocation. Three focused suites passed. The authentication suite passed 44 checks; its existing ten-process bootstrap concurrency check hit the adapter's short query timeout while competing checks ran, then passed unchanged on an isolated rerun (`tpr-owner-bootstrap-concurrency-20261217.log`). All 55 distinct checks across these suites have passed; the contention limit is recorded rather than hidden by a changed assertion.

A read-only production preflight found zero Administrator grants and an existing Reader account at the verified sender address. A separate unused owner login ID was checked; no Reader was promoted. The owner subsequently saved the private Render settings. Live deployment `dep-dchkeiqvcj2c73camlp0` was verified with those exact credentials, following explicit approval: `/admin/login` opened the dashboard without a verification code, Security displayed password-only access, and logout returned to the admin sign-in screen. Temporary production connection files used only for the preflight were removed immediately.

The authentication forms now have accessible SVG show/hide password buttons and separate administrator autocomplete fields. Authentication failures distinguish wrong credentials from service/network outages and session-confirmation failures. Real production credentials were used only in the approved browser session and are absent from these changes.

Follow-up validation: frontend lint, typecheck and production build passed. All eight authentication entry/browser checks passed across desktop and mobile, including keyboard show/hide without changing the password, visible controls at 390/768/1280px, zero WCAG AA axe violations, Reader/staff login/logout and distinct service/connection/session feedback. The password-only owner journey also passed with the updated form: direct dashboard access, all admin tabs, taxonomy create/edit/reload and logout.

## Registration and separate staff access — 16 December 2026

Production inspection found disabled mail on Render, an unverified Resend sender with missing DNS records, and a different frontend hostname from the configured canonical origin. The alternate hostname also requires Vercel Authentication. The owner has no DNS access and requested a temporary sender alternative.

The implementation adds Brevo transactional mail support, verification resend feedback, a shared exact frontend-origin allowlist, `/admin/login` with a distinct responsive layout, and a staff-only password endpoint. Administrator credentials can be synchronised from explicitly enabled backend environment settings while preserving MFA and refusing to promote Reader accounts. Real credentials remain ignored and are absent from source control. See [the deployment guide](AUTH-DEPLOYMENT.md).

Backend lint, typecheck and build passed; 152 unit tests and 47 focused database integration tests passed. Frontend lint, typecheck and production build passed. All six focused desktop/mobile browser journeys passed, covering accessible entry screens at 390/768/1280px, registration/resend/verification, Reader denial at staff sign-in, Reader login/logout, administrator MFA/logout, redirect safety and useful outage/rate-limit feedback. The native Vercel-style gateway probe and the running local website authentication/reset/session/CORS probe passed. No horizontal overflow or WCAG AA axe violations were found on the three entry screens.

The source heuristic scanner still flags an unchanged existing `backend/test/hosted.spec.cjs` URL expression; it is outside this change. A separate comparison of all 38 staged files against the six actual local secret values found zero matches. Browser evidence: OS temp `tpr-auth-entry-tests-final-20261216.log` and `tpr-auth-entry-20261216/` screenshots.

Commit `aef101c` is Live on Render and Ready on Vercel. Both explicitly approved frontend origins pass credentialed CORS; an untrusted origin receives no CORS permission. The canonical `FRONTEND_URL` remains `https://frontend-zeta-lemon-44.vercel.app`.

Brevo phone and sender verification are complete. The approved restricted Transactional email key is saved only on the Render backend, with `MAIL_TRANSPORT=brevo` and `MAIL_FROM=aditya@digitalneighbour.nz`. The environment deployment succeeded. Live browser registration, actual delivered email-link verification, Reader dashboard login/logout and denial of the verified Reader at `/admin/login` passed. The email landed in Gmail Spam: SPF/DKIM passed, but DMARC failed because the custom From domain was retained. Temporary replacement must not be assumed from documentation; custom-domain authentication/inbox placement remains unresolved without DNS access or a provider-confirmed aligned sender.

At this initial 16 December check, production `ADMIN_*` variables were not configured and the local administrator credentials returned 401. The successful 17 December owner verification is recorded above. Automatic approval review rejected reading Brevo's one-time email code from the private browser inbox; that route was not retried. No DNS records or existing database/gateway/MFA secrets were changed.

## Readable interactive controls — 16 December 2026

Follow-up on the owner's existing browser tab: the previously opened Staff page still held the old stylesheet (`205jx_1qxuswn.css`) and reproduced the dark-on-dark hover. Refreshed that same tab, completed fresh verification for the disposable account, and confirmed it loaded the current stylesheet (`37dcq26bjuygq.css`). Its actual hovered recovery button now renders navy `rgb(39, 71, 119)` text on pale blue `rgb(227, 236, 250)`, with colour transitions removed. The original tab is left open; screenshot: OS temp `tpr-existing-tab-hover-fixed-20261216.jpg`.

Reproduced the unreadable Staff recovery button: a shared hover rule darkened the background while retaining the secondary button's dark text. Paired foreground, background and border colours now cover primary, secondary and destructive actions in hover, keyboard-focus and active states, including recovery/MFA, reload and pagination controls. Disabled buttons use readable solid labels and dashed borders; button colour changes are immediate so transitions cannot briefly hide the label. The shared search/input placeholders now have an explicit readable colour, and the homepage's dark trust section uses a light focus outline.

Frontend lint, typecheck and the final production build passed. All five focused browser journeys passed, including real hover/focus/disabled-label regression assertions in the full admin/editorial workflows at 390/768/1280px. The final read-only interaction audit covered 126 page/viewport combinations across public, authentication, admin, Reader and publisher pages: 630 states and 23,023 text/icon/focus contrast checks, with zero failures or horizontal overflow. The crawler suppresses speculative Next.js prefetch traffic and waits for route content to settle; application rate limits remain enforced. Manual desktop/mobile browser inspection confirmed the original recovery-button hover and keyboard focus are readable. Both local readiness endpoints return 200, and the disposable staff preview remains open on the final build.

Evidence: OS temp `tpr-control-contrast-after-20261216.json`, `tpr-hover-workflows-20261216.log`, `tpr-fixed-hover-desktop-20261216.jpg` and `tpr-fixed-hover-mobile-20261216.jpg`. The implementation record is `Changes/Aditya_16-12-2026.md`.

## Georgia and Public Sans with navy process cards — 16 December 2026

The current font pair is Georgia Bold (700) for headings and self-hosted Public Sans Variable for descriptions, body copy, navigation, forms, counters and other UI text. Shared legacy tokens resolve to this pair; unused Inter, Playfair Display and JetBrains Mono packages were removed. The homepage process cards now use dark navy `#07142e` for their backing panels, step badges and SVG icons, retaining white card faces.

Frontend lint, typecheck and production build passed. All five focused browser journeys passed: desktop/mobile actual rendered-font comparisons and full editorial/admin workflows at 390/768/1280px. The public design run passed 80 accessibility/overflow audits and 33 hover/focus contrast checks, including Public Sans body/control consistency and explicit process-card colour checks. Manual homepage/admin inspection found only the two intended active font families and no horizontal overflow at phone and desktop widths. Both normal-site and isolated-preview readiness endpoints return 200. The disposable signed-in admin preview remains running on the updated build.

Logs: OS temp `tpr-public-sans-check-20261216.log` and `tpr-public-sans-design-20261216.log`. Updated process-card screenshots: `tpr-navy-process-cards-390.png`, `tpr-navy-process-cards-768.png` and `tpr-navy-process-cards-1280.png`.

## Reference headings with retained Inter body — 16 December 2026

At the owner's latest request, headings now use the supplied reference's Georgia Bold (700). Descriptions, body copy, form controls, navigation, counters and non-heading marks retain the approved self-hosted Inter presentation. Semantic heading roles share the reference font across the public site and admin; the SVG icon and mobile form refinements below remain in place.

Verification on the final source: frontend lint, typecheck and production build passed. Five focused browser journeys passed, including actual rendered-font reports of Georgia headings and Inter body on desktop/mobile and complete editorial/admin checks at 390/768/1280px. The public design run passed all 80 accessibility/overflow audits and 33 hover/focus contrast checks, with role-aware heading/body font assertions and SVG control checks. Logs: OS temp `tpr-reference-heading-check-20261216.log` and `tpr-reference-public-design-20261216.log`. Updated viewport screenshots: `tpr-final-home-desktop-20261216.png` and `tpr-final-home-mobile-20261216.png`.

The normal homepage and isolated signed-in admin preview were confirmed in the browser with the final font pair. The preview remains running with disposable test data on the final build.

## Unified Inter typography and SVG controls — 16 December 2026

Replaced the serif/system-font mix with self-hosted Inter Variable throughout the homepage, articles, public and legal pages, authentication, Reader/client/editor workspaces and admin. Normal and italic font assets come from the existing Fontsource dependency and are served from the website's own origin. Shared font tokens now drive headings, body copy, forms and legacy templates. Refined the hero/admin type scale and article reading spacing; phone date filters stack at full width to keep text and the calendar control readable.

Public navigation, homepage and admin now share one SVG icon component. Text arrows were replaced with SVG icons, seven legacy triangle dropdown indicators were removed, and native selects/disclosures use matching SVG chevrons. Native keyboard/form behaviour remains available, including a forced-colours select fallback. A scan of 146 UI source files found no pictographic emoji used as UI symbols.

Verification: frontend lint, typecheck and the final production build passed. Eight independent browser journeys passed: desktop/mobile actual-font comparisons confirming Inter for headings and body, plus authenticated Reader/client/editor and complete staff/editorial workflows at 390/768/1280px. The final public design run passed 80 page/width accessibility and overflow audits, 33 hover/focus contrast checks, font consistency for visible text/controls, self-hosted font loading, SVG dropdown/disclosure styling, responsive navigation and search. Two updated desktop/mobile homepage smoke checks also passed. Manually toggled FAQ disclosures and applied archive filters in the normal website; the phone filter layout and admin preview were reviewed visually.

Logs are in OS temp: `tpr-inter-ui-check-20261216.log`, `tpr-inter-public-design-20261216.log` and `tpr-inter-public-home-20261216.log`. Homepage viewport screenshots are `tpr-inter-home-390.png`, `tpr-inter-home-768.png` and `tpr-inter-home-1280.png`. The isolated signed-in admin preview remains at `http://127.0.0.1:32180/admin` on the final build with disposable test data; use the stop-marker procedure below when review is finished.

## Verified homepage and admin font match — 16 December 2026

Inspected the running homepage and admin text, labels, controls and headings. The browser's actual rendered-font report confirms Georgia for the main headings and Arial for body copy on both desktop and mobile. Times New Roman is the serif fallback in the CSS stack. The admin heading weight was 500 while the homepage used 700; both now use the shared 700 heading-weight token. The homepage also uses the shared body-font token.

Frontend lint, typecheck and production build passed. Five focused browser journeys passed without retries: desktop/mobile comparisons of CSS families, actual rendered fonts and heading weight, plus full editorial/admin accessibility and overflow checks at 390/768/1280px. All admin h2/h3 families and weights and all form-control families are checked. Log: OS temp `tpr-font-match-check-20261216.log`. The signed-in test preview was restarted on the new build and left open.

## Consistent admin pages and form refinement — 16 December 2026

Extended the overview's presentation to organisations, taxonomy, guidelines, Readers, staff, audit history, account security and release review. All admin headings use the homepage's shared Georgia token; body text and controls use the shared Arial stack. Added consistent section headers with real counts, record identities and status badges, grouped forms, clear action footers, helpful empty states, guideline history, Reader summary cards and an audit timeline. Organisation verification and newsroom forms open within compact publisher cards. The release detail's back link now opens the full review queue.

Forms and side panels stack at phone widths, recovery actions remain visible, and phone inputs use 16px text. Category creation requires a region when adding a city. Failed writes preserve entered values; an expired MFA response now offers a direct Security link with a return destination and removes the misleading loading message. The accessibility run found faint newsroom status text, which was corrected.

Verification: frontend lint, typecheck and production build passed. All 21 browser journeys passed in the final complete run with retries disabled: 18 desktop/mobile account and admin journeys plus three complete editorial journeys at 390/768/1280px. These include 30 admin-page accessibility and overflow audits, expanded category and organisation forms, all heading/control font checks, add/edit persistence, contact/draft deletion, account lifecycle, failed-form retention, city validation, MFA recovery UI, staff invitations/role cancellation/recovery/revocation, Reader suspension/restoration/export, newsroom moderation, queue controls, featured selection, review/resubmission/publication/withdrawal and reports. Manually inspected desktop and phone forms, navigation and computed fonts; MFA submission also worked inside the new admin Security layout.

A focused desktop staff rerun also passed after adding role-cancellation and MFA-reset assertions; its log is OS temp `tpr-admin-pages-actions-20261216.log`.

The preview at `http://127.0.0.1:32180/admin` was restarted on the final build using a fresh disposable database and test accounts. It is left running for review. The normal site and preview readiness endpoints both return 200. Browser log: OS temp `tpr-admin-pages-check-20261216.log`. Screenshots: `tpr-admin-pages-desktop-20261216.png` and `tpr-admin-pages-mobile-20261216.png` in OS temp, showing test data. Preview cleanup still uses the stop-marker procedure below.

## Frontend-matched typography and mobile refinement — 16 December 2026

Verified the actual public homepage in the browser: Arial body text and Georgia headings. The homepage and dashboard now share the editorial heading token, and the dashboard uses the shared body-font token. The homepage's appearance is retained. Admin typography, labels, controls and status text are larger; cards have restrained colour accents, clearer spacing and lighter shadows.

At phone widths the review table becomes stacked submission rows so title, company, status and reviewer remain visible without horizontal panning. The mobile sidebar has a visible close button, outside-tap dismissal, initial focus, Tab containment, Escape/focus restoration and an inert background. Moving to desktop size closes the mobile state and restores the workspace controls. Browser checks explicitly compare the public/admin computed fonts and exercise these menu controls.

The signed-in interactive preview at `http://127.0.0.1:32180/admin` uses a separate disposable database and test accounts and is deliberately left running for the owner's review. The normal dashboard remains `http://localhost:3000/admin` and retains its existing login/MFA. To stop the preview later, write `stop` to OS temp `tpr-admin-browser-stop-20261216`; its fixture process then removes the preview database and temporary credentials. Operational accounts, environment files and recovery codes are unchanged.

Frontend lint, typecheck and production build passed. All 19 browser journeys passed in the final run: desktop/mobile font matching, menu/shortcut/search controls, account/admin CRUD, reviewer and featured-state regressions, plus complete editorial/accessibility/overflow workflows at 390/768/1280 pixels. Manually verified all four summary cards, refresh, queue pagination, every navigation section, mobile rows, outside-tap dismissal, focus containment, desktop resizing, logout and MFA sign-in. Build log: OS temp `tpr-admin-polish-build-20261216.log`. Browser log: `tpr-admin-polish-check-20261216.log`. Updated screenshots are `tpr-admin-dashboard-desktop-20261216.png` and `tpr-admin-dashboard-mobile-20261216.png` in OS temp; they show test records.

## Professional admin dashboard — 16 December 2026

Replaced the public-site wrapper around the admin pages with a dedicated publishing workspace: navy sidebar, compact top bar, working submission search, named account controls, desktop sidebar collapse, and a mobile menu with Escape/focus restoration. The overview has real review/schedule/publication counts, a status-distribution chart, pending editorial work and a compact six-record queue preview. `/admin/review` provides the full filtered/paginated queue; `/admin/security` keeps fresh MFA verification within the dashboard layout. Organisation, taxonomy, guidelines, Reader, staff, audit and release-review pages share the new cards, forms, tables and responsive styling. The public website retains its existing presentation. No UI dependency was added.

The new authenticated `/admin/dashboard` aggregate uses exactly the same ownership, assignment and staff-permission scope as the review queue. Counts and chart segments come from stored release statuses, with no fabricated traffic or financial figures. Account actions and sensitive permission checks remain on the backend.

The browser audit also fixed three functional issues: repeating unchanged queue filters could leave a permanent loading state; featured selection did not reflect its saved value after reload; and reviewer choices included suspended or ineligible finance/support accounts. Added browser regressions for all three, plus dashboard count consistency, shortcuts, search and responsive navigation. Stale guideline edits preserve local text and cannot overwrite a newer revision. The desktop accessibility audit caught and corrected a brand link label mismatch.

Verification: frontend and backend lint, typecheck and production builds passed. All 54 targeted backend authentication, editorial/publication and migration checks passed, including scoped dashboard counts and unauthorised access denial. All 19 distinct browser journeys passed: 16 desktop/mobile account/admin cases and three complete editorial workflows at 390/768/1280 pixels, including 30 admin-page viewport accessibility/overflow checks plus review, resubmission, publication, reports and withdrawal. The featured regression was repeated using visible checkbox/textbox roles because Next retained hidden cached forms; its desktop/mobile reruns and the remaining mobile staff case passed (20 passing executions across the main and resumed logs). Existing environment files, recovery codes and operational records are retained. Tests use independent disposable local databases and outboxes, and no production deployment or external email delivery was exercised.

Screenshots: OS temp `tpr-admin-dashboard-desktop-20261216.png` and `tpr-admin-dashboard-mobile-20261216.png` show synthetic test records. Final logs: `tpr-admin-dashboard-final-build-20261216.log`, `tpr-admin-dashboard-backend-20261216.log`, `tpr-admin-dashboard-verification-20261216.log` and `tpr-admin-dashboard-resumed-20261216.log`. The normal website/API remain ready at `http://localhost:3000`; credentialed CORS allows that exact origin and rejects unrelated origins.

## Local startup and authentication recovery — 16 December 2026

The local frontend returned 500 and API readiness returned 503 because Docker Desktop was stopped, leaving PostgreSQL and Redis unavailable. Restarted the existing Compose services without resetting their data; all 20 migrations were already applied. The homepage, login, archive, public API, direct readiness and frontend-proxied readiness now return 200. One publication worker is running.

Added `scripts/start-local.ps1` to start missing local dependencies and app processes, wait for readiness, and verify the frontend proxy and exact-origin credentialed CORS. A controlled stop/start of the project processes passed. Use `http://localhost:3000` consistently: that configured origin is allowed with credentials, while unrelated origins receive no CORS permission. Existing environment files are retained and runtime logs go to OS temp.

Found and fixed development Strict Mode effect replay clearing captured URL-fragment tokens in email verification, password reset, staff invitations and contributor invitations. Each component now preserves its initial capture while still removing the fragment from the address bar. The new `npm.cmd --prefix frontend run test:local` passed against the restarted development site using real Chromium: browser CORS allow/deny, registration, verification, login, reset, invitation token capture, HttpOnly session cookies, CSRF-protected profile persistence, logout and account deletion. Its temporary Reader and outbox messages were removed.

Verification: backend lint, typecheck and build passed; all 34 backend suites / 280 tests passed. Frontend lint, typecheck and production build passed. Across desktop and mobile, all 118 distinct smoke cases passed, plus six repeated authentication/invitation regression cases (124 passing executions). Coverage includes administrator moderation, taxonomy and staff access; publisher/team setup; contact and draft add/edit/delete; release submission, review, publication and withdrawal; media; private share links; Reader preferences; and public discovery. The first browser run stopped after 76 passes when fixture seeding timed out, before the next browser case started; the remaining 42 cases and six focused regressions passed in a resumed run. No browser assertion failed.

This verifies local development and isolated test fixtures. Email uses the configured local outbox; production deployment and external email delivery were not exercised. Detailed recovery logs are in OS temp (`tpr-recovery-*-20261216.log`).

## Typography refinement

The owner found the previous display font too artificial. Replaced the serif/mono web-font presentation with a consistent Arial/Helvetica system stack across existing font tokens. Removed font CSS imports, reduced heading sizes and tight tracking, removed the homepage italic emphasis and fixed line breaks, and increased card/article reading text. The existing image logo and layouts remain. The public-page font assertion now checks the intended system stack and normal styling instead of requiring the retired web fonts; the isolated design check also verifies that no font files download.

Verification: frontend lint, typecheck and production build passed. The existing isolated design suite passed all 80 responsive accessibility/overflow audits, plus navigation, sample and typography checks at 390/768/1280 pixels. Confirmed normal Arial-stack headline styles and zero downloaded font resources. Reviewed updated mobile and desktop screenshots in OS temp. No backend or provider changes.

## Editorial frontend redesign

Redesigned the existing frontend at the owner's request: navy/blue editorial palette, large serif homepage headline, image-led story panel, discovery navigation, responsive article cards, publisher callout and structured footer. Shared page headings, archive filters, article typography, forms, workspace surfaces and legacy legal/guidance banners use the same presentation. FAQ disclosures, publishing explainer, pricing announcement and directory empty states now have dedicated layouts. The existing logo, fonts, routes, form fields, sample labels and real-record precedence remain. The mobile/tablet menu supports keyboard dismissal and restores focus; header search retains its GET query behavior. No new dependency, backend, database, DNS or mail configuration change.

Verification: final frontend lint, typecheck and production build passed. npm.cmd run test:design passed 80 page/viewport WCAG A/AA and horizontal-overflow audits at 390/768/1280 pixels, covering the homepage, archive, three sample details, 21 additional public/auth/anonymous workspace entry routes and open mobile menus. Search, Escape focus, image loading, sample metadata, real-record precedence and missing sample 404 passed. Reviewed local homepage screenshots at all three widths; corrected a mobile headline spacing issue found visually. The API is an isolated local fixture with no database or email writes. Authenticated staff/client journeys and physical devices were not rerun for this visual change. Logs/screenshots are in OS temp (tpr-editorial-*).

## Sample articles in the existing feed

The owner selected clearly labelled sample articles in the existing press-release feed. Added three original fictional examples about business software, reusable packaging and grower workshops, with complete article pages and illustrative existing assets. The empty unfiltered feed and empty homepage latest section display the examples; real published records take precedence and filtered results retain their normal empty state. Each card is labelled Sample article, and each full page has a fictional-content notice. Sample paths use /press-releases/samples/[slug], carry noindex/nofollow and are excluded from the database, RSS and sitemap.

Frontend lint, typecheck and production build passed. npm.cmd run test:samples passed against built native Next and an isolated local API: 12 page/viewport accessibility and horizontal-overflow audits at 390, 768 and 1280 pixels, loaded images, all three article links, canonical/noindex metadata, filtered empty state, real-record precedence and unknown-slug 404. An initial image test incorrectly expected original pixel dimensions after responsive optimisation; the corrected check verifies successful image loading at the selected size. No backend, database, DNS or mail changes.

## Current timeout repair

The owner stopped DNS/Resend setup and asked to fix the timeout. The Render API was crashing before listen because Redis was unconfigured; the production mail gate also required the skipped Resend credentials. Explicit REDIS_ENABLED=false and MAIL_TRANSPORT=disabled modes now allow the core API/database to start. Redis remains required by default; production test/outbox transports and insecure cookies remain forbidden. Disabled mail-dependent auth requests fail uniformly before lookup/mutation; no verification bypass or fake email success. Future schedules require Redis and hosted preview tickets fail closed without it.

Verification: backend lint/build/typecheck passed; all 146 unit checks passed (15 suites, 7.821 seconds), followed by three integration checks across the new actual-production core-mode test and existing foundation suite (36.948 seconds). The production process ran against a disposable migrated database with no Redis URL or Resend credentials: real DB readiness/public endpoints 200, protected sessions 401, email endpoints/contact 503, no new users or outbox writes. Earlier full backend/browser results are historical and were not rerun for this backend-only repair.

Live result: Render deployment dep-dcehltvf3r2c73cp5640 is Live on f7b5134, 1m23s. Direct DB readiness and Vercel BFF readiness return 200; live homepage/archive/industry/location/featured and registered static/auth pages are available. Homepage HTTP response was about 3.2 seconds. Runtime errors before the fix were backend timeouts; the first post-code deployment still lacked the flags, and the next retained the old mail value. Replacing only the mail-mode row resolved startup. Disabled email routes return 503 and protected sessions 401. No DNS, Resend-key, paid resource or live email action was performed.

Follow-up cold-start protection: hosted SSR/BFF/contact/public-media requests allow 55 seconds within an explicit 60-second Next function budget, retaining local deadlines and private-preview deadlines. Frontend lint/typecheck/production build passed. npm.cmd run test:cold-start passed on built native Next: both a simulated 9-second SSR wake-up and 31-second BFF wake-up return 200. OS temp/tpr-cold-start-probe.log. This is a local simulation, not a live idle certification. Test services were cleaned up with zero disposable databases/connections; Docker Desktop is stopped and the temporary sleep helper has exited.

## Live infrastructure progress after provider sign-in

12 December 2026: verified Neon and Resend under aditya@digitalneighbour.nz. The owner-created Neon Free PostgreSQL 18 database in Singapore is connected to the existing Render API using its direct TLS endpoint. The schema was empty before deployment; Render successfully applied all 20 migrations in deployment dep-dceh3bl9fdbs73f3opeg. Thirteen production settings/secrets were saved privately. Startup now stops at missing REDIS_URL. No operator seed/demo data or first-admin account was created.

Hosted adapter commit 0ca1681d4888305d8f13c2f85a6ee4e1b2a2b99f was pushed normally to main; Vercel deployment 132sma4oMPXj4qS3vdDAbgqxSAuw is Ready. Its Domains page confirms frontend-zeta-lemon-44.vercel.app is Production. The owner completed Vercel Google sign-in and clarified the login method. Access to the existing frontend project is restored; its primary account email remains .co.nz and ownership was not changed. Production GATEWAY_SECRET, PUBLIC_API_BASE_URL and SITE_URL are now saved on that existing project; the private key matches Render. Vercel required Config visibility for the public-prefixed origin. A partial bulk-save left a duplicate SITE_URL draft, which was discarded after the three persisted keys were verified. The UI redeploy attempt did not produce a visible new deployment; the following documentation push triggers a fresh connected build. The MCP connector was not reauthorised.

Resend sender updates.digitalneighbour.nz is added, pending DNS. No API key or live email was created/sent. DNS-provider detail and a Render budget decision (up to US$25/month for API/worker/queue/disk) are pending. The existing unrelated Free Redis was inspected read-only and left untouched; a second Free instance did not provision. No paid purchase was made. See [DEPLOYMENT](DEPLOYMENT.md) for exact targets and remaining gates.

## GitHub push and hosted connection work

12 December 2026. The owner authorised deployment, then specified GitHub push first and updates to the existing connected Vercel/Render projects. Normal fast-forward push of 08a9d545f688e6580e08c50d3930cc4c102b7e4a to origin/main was verified against the remote hash. Vercel's production auto-deploy became Ready; the live data page still needs its backend connection. Render's existing API failed with heap exhaustion while nest start compiled at runtime. Build/start settings were corrected on that existing service. [DEPLOYMENT](DEPLOYMENT.md) records target IDs, configuration, observed errors and outstanding access/cost decisions.

Prepared hosted code: HTTPS API origins; private/TLS Redis connections and health; asynchronous Resend transport; independent authenticated forwarding for SSR/BFF/contact/MFA; encrypted single-use preview handoff with native Next Proxy; configurable absolute media storage. Production still rejects test/outbox mail and insecure cookies. At that earlier verification point no database, paid worker or disk had been created. Resend was selected but credentials/sender are not configured. Paid-database selection was blocked by automatic approval review because a recurring cost was not approved; the owner's database-type question was answered as PostgreSQL 17. The owner then requested Neon or Supabase; Neon Free was selected for this existing PostgreSQL backend. At that earlier point its console required sign-in; the completed connection/migrations are recorded above.

| Hosted verification | Result |
|---|---|
| Backend lint/typecheck/build | Passed before the complete regression command. |
| Frontend lint/typecheck/build | Passed lint, typecheck and production build on the final hosted source; native Next Proxy is present. |
| Complete backend | Passed 274/274 (141 unit + 133 integration), 33 suites, 811.514 seconds, exit 0 in one complete command. All original 266 retained plus eight focused production-adapter checks. JSON: OS temp/tpr-hosted-backend-final.json. |
| Native Next hosted probe | Passed npm.cmd run test:hosted using native Next start and simulated Vercel headers: BFF auth/cookies/CSRF, client SSR, encrypted single-use Redis handoff, quotas/spoof rejection, no raw capability in HTML/captured logs/audit/plaintext PostgreSQL. Final direct API probe exit 0; OS temp/tpr-hosted-native-direct-final.log. |
| Existing custom-entry privacy probe | Passed unchanged npm.cmd run test:preview-privacy, exit 0: actual socket isolation, spoof rejection and SSR/log/database privacy. OS temp/tpr-hosted-local-privacy-final.log. |
| Public browser regression | Passed 40/40 desktop/mobile public pages/discovery/navigation/contact/axe checks in 53.5 seconds, retries 0, one complete command, exit 0. OS temp/tpr-hosted-public-browser-final.log. Earlier full 110/110 UI audit remains recorded below. |
| Cleanup | Verified zero disposable databases/connections and zero other main-database connections. No owned verification process remained; only the two verification containers were stopped, volumes preserved. Sleep marker/ready absent and helper exited. Docker Desktop stopped successfully to restore its initial state. |

The native-entry probe initially returned 404 for valid previews. A temporary local relay recorded only request categories/statuses and proved Next re-entered Proxy after rewriting, issuing a second capability lookup instead of consuming the opaque ticket. Proxy now permits re-entry only with a valid client-bound HMAC ticket matching the rewritten route. The diagnostic relay was removed; the final direct API probe passed. Switching the local probe origin to localhost did not resolve the original failure and is not claimed as the fix. An initial native Proxy experiment importing react-dom/server was rejected by the installed Next compiler. It was replaced with the normal Server Component renderer and a bounded encrypted Redis handoff; no framework check was bypassed. New test lint initially required an explicit node:buffer import; the rule remained unchanged. Final source scan checked 427 text files with zero credential-like findings; 349 local Markdown targets resolved. The scanner initially overmatched an uncredentialed Redis fixture URL across quoted source fields; excluding quotes from URL components resolved that false positive without changing tested code. Old Phase 5/6 results below describe the earlier local build, not these hosted changes.

## Phases 5 and 6 - editorial, publication and page UI

12 December 2026. The owner explicitly authorised both phases and checks/fixes across every page. [PHASE_5_6](PHASE_5_6.md) describes implementation, permissions, operational defaults and local startup. Earlier approval boundaries below are historical. No remote deployment, real provider, operator database migration/reset or commercial/legal policy change was performed.

Delivered: named MFA staff workspace and invitations; scoped review/assignment/escalation, immutable reasons/checklists and version comparison; client feedback/responses and immutable submitted-version pages; organisation verification, taxonomy/curation, guideline history, newsroom moderation, staff/Reader controls and safe audit UI; exact-version approval, schedules/cancellation/reopening, separate BullMQ worker, publication/withdrawal and owned receipts/reports. Public images now revalidate visibility. The additive schema has 52 models and 20 migrations. Current main requirement matrix: 56 Implemented / 24 Partial / 1 Missing / 0 Broken, 81 grouped rows. Broader exact-spec and launch gaps remain explicitly partial.

### Verification

| Check | Final result |
|---|---|
| Backend lockfile install | npm.cmd ci --offline --no-audit --no-fund passed, 685 packages, after releasing a Windows native-DLL lock from a running test API. |
| Backend lint/typecheck/build | All passed. Runtime .local diagnostic artifacts are ignored; source lint rules remain strict. |
| Frontend lint/typecheck/build | All passed; staff, report and submitted-version routes are present in the production build. |
| Complete backend | Passed 266/266 (133 unit + 133 integration), 32 suites, zero pending; 550.225 seconds. One complete sleep-inhibited command with --runInBand --silent and both test patterns; JSON result: OS temp/tpr-phase56-backend-review-final.json. All original checks retained. |
| Complete browser | Passed 110/110 across 71 disposable fixture batches in one uninterrupted npm.cmd run test:smoke command, exit 0, retries=0. Includes all original 92 checks and 18 full page audits; final production build includes the selector fix and stronger historical/latest assertions. Log: OS temp/tpr-phase56-browser-complete-final.log. Earlier partial runs are not added to this total. |
| Actual preview/log/privacy probe | Passed npm.cmd run test:preview-privacy. Actual socket isolation/spoof rejection, SSR headers/body and token/hash absence in captured logs/audit/plaintext database rows all passed. Log: OS temp/tpr-phase56-preview-privacy-awake.log. |
| Source/links | Value-redacting source scan: 417 files, zero credential-like literals; 347 local Markdown targets resolved across README, docs and Changes. |

The browser inventory covers public/auth pages and dynamic industry/region/city/newsroom/article examples; Reader routes; client settings/releases/new/editor/preview/history/report and invitations; anonymous preview; staff security/invitation, queue/review and six admin panels; plus 404. New cases check 390/768/1280 widths in both configured projects, all seven editor steps, headings/landmarks, overflow and axe WCAG 2/2.1 A/AA. Screenshots are under the OS temporary tpr-ui-audit-2026-12-12 directory, outside the repository. Screenshot contact sheets were visually reviewed. This is Chromium automation/screenshot review, not physical-device or assistive-technology certification.

### Failures diagnosed before final verification

- Initial integration execution required the established subprocess sandbox exception. A Next build also hit spawn EPERM; the same authorised build passed with subprocess access.
- BullMQ 6 requires its optional Redis client peer. Pinned ioredis and explicit ESM client construction fixed the real worker startup failure. An advisory-lock SELECT initially returned PostgreSQL void to Prisma; casting that result to text fixed guideline writes.
- The public empty-guidelines endpoint returned an empty body; the audit found the resulting SSR JSON parse error. It now returns an explicit empty document object and preserves the inherited public guidance until staff save a revision.
- The broad new UI journey exceeded the unchanged identity quota. Public, client and staff audits now use independent fixtures per viewport. Labels/text assertions are scoped to the visible main landmark so inactive Next route DOM cannot create ambiguous matches. No guard, quota, timeout or old content assertion was relaxed.
- Screenshot review during the broad browser run found a stale uncontrolled version-selector choice after navigating from history to the latest submission. Keying the selector form to the displayed immutable version resets it correctly. New assertions check both the historical and latest IDs. The subsequent complete replay uses the final rebuilt source and the stronger selector assertions.
- Final review polish replaces raw classification IDs/JSON with readable names and labelled fields, validates legacy video links, clears resolved escalation, and retains previous schedule times/zones in administrative audit events. The subsequent complete backend replay passed 266/266.
- Axe identified active-editor-step hover contrast; the palette was corrected. Screenshot review also found compressed table statuses and excessive mobile header height; scrolling tables, nowrap badges, compact navigation and metrics address those findings.
- A lockfile reinstall while an API still held libvips failed with EPERM. After that run exited, the identical offline install passed. No file was forcibly removed from a live process.
- The first full backend command passed 262/263; its sole failure expected the newly strengthened image cache header against the earlier build. All code was rebuilt before subsequent complete runs. Existing media assertions now require max-age=0/must-revalidate instead of the previous five-minute cache contract; their ETag/security/visibility assertions remain intact.
- The new upgrade fixture initially omitted the required active-factor timestamp, then used a non-envelope test string. It now uses the existing AES-GCM helper and a valid activated factor; no MFA constraint changed. The new recall/assignment race test initially assumed every loser returned 409. It now asserts the exact valid matrix: recalled Draft gives Editor 404/Owner success; assigned In Review gives Editor success/Owner 409.
- Full runs were interrupted by host Modern Standby. Windows Kernel-Power events record idle entry at 10:36:27 and mouse wake at 10:52:38, then idle at 10:55:03 and wake at 11:06:09. PostgreSQL recorded a 978.943-second checkpoint (974.534 seconds sync) during the first pause. The interrupted browser public batch passed 38 and timed out in two; no later private batch was counted as run. Interrupted backend runs are retained as failures, not combined into final totals.
- A later browser run completed 88/110 checks in 49 fixture batches, then failed before the next case while seed-launch.js reported the existing 2.5-second query read timeout. PostgreSQL logged the disconnected open transaction and the fixture removed its database. No new host sleep event or persistent database error was found; the precise cause remains unproven. This run is retained as interrupted, not combined with another run. The final UI was rebuilt before the fresh complete replay.
- A temporary SetThreadExecutionState system-availability request was then made for verification, with no persistent power-profile change. Subsequent final commands run serially. An attempted powercfg read required administrator privileges; the temporary API request itself returned success. Cleanup must release this request.

### Remaining boundaries

No hosted proxy/CDN, production logs/cookies, live mail/storage/payment provider, backup restore, malware scanner or partner delivery was exercised. Mail delivery is at least once across a crash; atomic publication/receipt/notification intents are protected separately. Legal wording, retention, operational owners, commercial terms and broader feature gaps remain in [LAUNCH_GATES](LAUNCH_GATES.md). Print/save-as-PDF is the owned-report UI, not a partner-report generator.

Cleanup verified: zero test_* databases or connections and zero other main-database connections before service shutdown; no owned API/worker/Next/smoke/Jest process remained. PostgreSQL and Redis returned to exited, preserving tpr_phase2b_reference_data and tpr_phase2b_redis_data. No other containers were running, so Docker Desktop was stopped to restore its initial state. The temporary sleep marker/ready files are absent and the helper exited, restoring normal sleep without changing the power profile. Unrelated Node/Codex processes were left alone. No remote deployment, push or live provider was used.


## Phase 4C Run 3 — share previews and Phase 4 closure

12 December 2026. Started clean at 262c40a on feature/spec-v3-local. No reset, remote/config change or protected-branch mutation. This run adds Package 4 only plus its frontend/tests/closure documents; no new media format, editorial decision, publishing/worker, scheduling, billing, distribution or external provider.

### FIRST checks and gaps

- git diff 6cb23ce..HEAD --stat -- backend/src/public/query.ts is empty. The existing public scope was reused unchanged; share links never enter public discovery.
- share-migration.e2e.cjs applies the actual migrations 1–18 to a clean database, asserts 18, inserts a real user/organisation/release/version, applies 202612120019_share_links, asserts 19 and byte-identical original content/snapshot plus immutable UPDATE rejection and repeat deploy. The normal fixture also deploys all 19 on clean databases.
- No share entity, capability read API or management UI existed. Existing MediaAsset.publicId already supplies opaque 192-bit references, so no media schema change is needed. Current release/media working copies and the same ArticleContent/body renderer are reused. Existing membership services now revoke active creator links inside their removal/leave transactions. Draft deletion uses the new cascading FK.
- Backend Nest logs startup route templates, not access requests; SafeErrorFilter returns generic errors and the limiter has no request logging. Next development incoming-request logs could include capability paths. Incoming/fetch/browser-to-terminal/server-function logging is disabled for the entry; both backend/Next stdout and stderr are line-buffered and redact capability paths, long capability values and 64-hex digests, including split writes. No link notification/mail is generated. Raw token/hash never enter audit metadata. Recognisable-capability log/database tests capture actual processes, not only mocks.
- Next's standard Request API does not supply an authenticated socket peer. frontend/server.mjs is a small installed-Next custom entry, using its actual socket, stripping caller internal headers and signing the peer with an ephemeral per-process key. The backend accepts only a single valid forwarded address from loopback; other peers ignore it. A real two-socket-client test proves separate quotas and ignored spoofing. Direct Next CLI share access fails closed. Local processes that directly reach the backend are inside the loopback trust boundary; NAT shares a quota. Production firewall/proxy/log routing and durable quotas remain launch gates.

### Owner-approved Git recovery

During work, an outside Git operation created e5ea6b9 (first commit) and renamed feature/spec-v3-local to main. Editing stopped when detected. No such commit/rename/push/remote change was performed by the agent. On explicit owner approval, read-only diagnostics ran first: reflog -15, branch -a -vv, remote -v, show --stat e5ea6b9 and status -sb. main and local origin/main pointed to e5ea6b9; 15 working files were modified. Older reflog entries attest historical main at d3b77fb87977dfd245f162a9a7d640f230146956 (Merge pull request #9 from ParmDN/Pre-Launch); it was reported and not restored or moved. No claim is made that this is necessarily the last tip immediately before the rename.

e5ea6b9 introduces 41 text-only changes: no actual .env, .local/, uploads or binary/image fixtures; existing .env.example templates and inherited product assets/specification remain. The exact approved command git switch -c feature/spec-v3-local e5ea6b9 recreated the feature branch and carried all working changes without force, reset, rename or deletion. main remains at e5ea6b9 and both protected refs remain b3167b3. Git refs, branch/HEAD, staging, local config and tracked-file hashes are checked during the remaining verification; any unexplained change stops work. No original assertion was relaxed.

### Delivered packages

1. Schema/backend: ReleaseShareLink with composite ownership FK, unique hash and UTC timestamps; strict authenticated list/create/revoke, 32-byte CSPRNG token shown once, PostgreSQL-clock expiry/cap checks under the existing organisation lock, Owner/Contributor authority, transactional member removal revocation, current-copy whitelist and scoped bytes, 30/min/client and 10/hour/user quotas, safe audits and generic 404/429 with Retry-After. New backend/src/shares/, migration 19, shared scripts/privacy-log.cjs. No new dependency.
2. Frontend: dynamic /preview/[token] with minimal anonymous layout and existing ArticleContent, no account lookup, no-store/noindex/no-referrer, opaque scoped image URLs; entry preflight rejects failures before Next can echo route params into an error page. A temporary random per-request ticket holds the safe DTO only during rendering and is removed in finally. One-time SharePreview management panel on detail and step 7, copy/select fallback, exact warning, metadata-only list, confirmed revoke/cap/status/error states. No localStorage or second renderer.
3. Tests/docs: focused shares.e2e, share-security, share-migration, share-preview.spec and full-path test:preview-privacy; PHASE_4_CLOSURE and consolidated LAUNCH_GATES; updated audit/decisions/README and manual-only CI definition. The main 81-row matrix is now 38 Implemented / 34 Partial / 9 Missing / 0 Broken. Exact-spec gaps are disclosed rather than marked complete.

### Verification

| Check | Command / outcome |
|---|---|
| Backend lint/typecheck/build | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build in backend/: all exited 0, strict lint unchanged |
| Frontend lint/typecheck/build | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build in frontend/: all exited 0; dynamic share/API routes present |
| Focused backend | node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/share-security.spec.cjs' '**/test/shares.e2e.cjs' '**/test/share-migration.e2e.cjs': 13/13 passed in 60.861 seconds before the additional split-output unit assertion; the stronger focused run passed 14/14 in 57.140 seconds and the final full suite includes it |
| Actual entry/log/privacy probe | npm.cmd run test:preview-privacy in frontend/: exit 0. Thirty requests from 127.0.0.2 then 429; 127.0.0.3 still 200; forged forwarded identity from the limited client still 429. Captured backend/Next logs and every public DB table contain no plaintext canary; audit/logs contain neither token nor hash. SSR headers/body passed. The same probe with -- --dev also passed, verifying the documented development command. Captured logs are checked after both child processes shut down |
| Focused desktop browser | npm.cmd run test:smoke -- share-preview.spec.ts --project=desktop: six focused cases passed, 29.2 seconds, retries=0 |
| Complete backend | node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs' --json --outputFile=.local/verification/run3-backend.json: Exit 0: 257/257, 29 suites, 132 unit + 125 integration, zero pending, 416.672 seconds; every original 128+115 retained. |
| Complete browser | npm.cmd run test:smoke: Exit 0 on complete attempt 2: all 92 desktop/mobile checks passed across 53 disposable fixture batches in one uninterrupted command, zero failed and retries=0. Every original 80 check plus 12 focused share checks retained. This is the final command after the documented mobile timing diagnosis, not an aggregate of partial attempts. |
| Repository | git diff --check passed; secret scanner checked 385 text files with zero credential-like findings; 327 local Markdown targets resolve across README and docs (URL-decoded paths); matrix checked as 38/34/9/0 (81 rows). No binary/hostile fixture or actual environment/local upload file added. |

Axe checks cover the share panel, one-time URL state and anonymous media page in both configured viewports, alongside all existing checks. All automated WCAG 2/2.1 A/AA axe assertions passed with zero reported violations in both viewports, including the share panel before/after URL creation and the anonymous image page. This is a smoke result, not a complete accessibility certification. No request to an external host is permitted by the new browser setup. Full-suite results are reported as whole commands, not assembled from partial passes.

### Ran and failed, root-caused before retry

- Final read-only diagnostics initially hit sandbox EPERM spawning git for the secret scanner and Docker pipe access; their authorised elevated reruns passed. A first ad hoc Markdown checker treated percent-encoded bracket paths literally; URL-decoding corrected the checker, and all 327 targets resolved. Neither required a product or test change.
- Initial new test source had SQL/regex quoting syntax errors; fixed the new fixture source, without altering production policy or an old assertion.
- First database attempt: 3 unit checks passed; the nine integration cases could not execute after beforeAll exceeded 60 seconds. PostgreSQL's cold Docker log showed an immediate forced checkpoint taking 474.047 seconds (sync 470.793), matching fixture startup. No 57P01. Direct connection then succeeded; a guarded disposable CREATE/DROP probe took 200/328 ms. No old timeout was relaxed. New teardown hooks were corrected to handle failed setup safely.
- Next focused backend attempt: 9 passed, 4 failed due to new test fixture mistakes (mapped audit_event name, dynamic SQL concatenation and enum parameter inference). The privacy probe likewise reached all socket/header checks but failed at its audit table query. Corrected the fixtures; focused 13/13 and full-path privacy probe passed. No application guard changed to accommodate them.
- Initial lint identified missing Buffer/Blob/FormData imports in the new integration test; imports were added, no lint setting changed. New browser syntax was checked before the six-case passing run. Centralising frozen quota values temporarily narrowed an inferred TypeScript parameter to literal 30; explicitly typing it as number fixed the type error without changing any limit. Final static gates passed.
- The first complete backend command passed 257/257 (29 suites, 571.458 seconds). Final security review then found case-insensitive Express preview matching could miss the lowercase quota branch, and malformed media paths could fall through to Next error serialization. The guard now recognises the prefix case-insensitively; the entry rejects malformed/uppercase capability paths with generic responses. Added explicit mixed-case/quota and real-process malformed-path assertions. The complete suites are rerun after the final build; no test was relaxed.
- First complete browser command: 86 passed, one new mobile navigation/back check failed; five later cases were not run. This was a test timing race, not an application routing or database-fixture defect. A controlled delayed-RSC diagnostic reproduced the old sequence: immediately after click the browser was still on the detail URL, and goBack traversed to about:blank before the list navigation committed. The original zero-count assertion could then pass with the entire panel absent. Under the same controlled delay, awaiting the destination URL and list heading before goBack returned to the expected detail panel and its one-time URL was cleared. The corrected test adds destination URL/heading and return URL/visible-panel assertions; exact warning/copy/metadata assertions remain. The focused corrected mobile case passed in 6.4 seconds. Evidence: ignored backend/.local/verification/run3-navigation-diagnosis.log. After this diagnosis and the focused passing recheck, the entire browser command was rerun once from the beginning. Complete attempt 2 passed all 92 checks in one command with automatic retries disabled. No further browser retry was needed. No unexpected PostgreSQL 57P01 recurred; the existing deliberate fixture-lifecycle termination check remains intact.

### Changed existing checks

No existing assertion file was weakened, skipped, deleted or edited. public-fixture.cjs gains optional captured stdout/stderr for new probes (default remains ignore); Playwright's webServer command changes from next start to node server.mjs, preserving host/port/reuse policy, every case and retries=0. The manual CI definition adds the privacy probe; no remote run was triggered. The historical migration 14→15 and 15→16 tests remain unchanged and retain their data/immutability checks.

### Could not run / limits

No remote deployment, external proxy, CDN purge, live mail/storage/payment provider or malware scan was attempted; all remain outside scope. Manual Playwright Inspector expiry exploration is documented but was not run as an automated check. Complete local gates are claimed only when final outcomes above are filled. Production log infrastructure and distributed quota guarantees are not established by these local tests.

### Handoff

See [README share instructions](../README.md#share-previews-phase-4c-run-3) for normal startup, one-time copy/revoke and guarded expiry SQL against a held test_public_ fixture only. No TTL env override or new status/expiry dev endpoint exists. See [PHASE_4_CLOSURE](PHASE_4_CLOSURE.md) for the page-8 requirement mapping and honest partials, and [LAUNCH_GATES](LAUNCH_GATES.md) for every outstanding decision grouped with sources/reviewers. Resubmitted eligibility, NAT/IP identity, ephemeral request tickets/log redaction and no copied share links are recorded in DECISIONS. Terms and Privacy are unchanged.

Cleanup verified: zero remaining test_* databases. docker compose -p tpr_phase2b stop postgres redis returned both containers to exited, preserving tpr_phase2b_reference_data and tpr_phase2b_redis_data. With no other containers running, Docker Desktop was stopped to restore its initial state. All owned API/Next/smoke/Jest/privacy-helper processes exited; the pre-existing Codex CUA server and its launcher were left alone.

Local follow-up packages: e2fdfdd hardens backend quotas/capability logging and their tests; 25be845 finalises the Next entry, real-process privacy probe and one-time management controls/browser tests. Closure documents are a separate local commit listed in the final git log; e5ea6b9 is the outside interim commit, not an agent-created package commit. The agent performed no push, fetch, remote/config change, deploy or real external service call. main and protected refs are preserved. Stop for owner approval before Phase 5.

## Phase 4C Run 2 — Packages 2, 3 and 5

10 December 2026. Continued feature/spec-v3-local from actual HEAD 1caa069 (the completed Package 1), following 1179cb4. No reset or protected-branch change. Public delivery, organisation logos and the media editor/client UI are complete. Share links are explicitly deferred: no token model/API, anonymous preview page, token media route, management UI or placeholder was built. No Phase 5/6, billing or external distribution feature was added.

### Completed packages and gaps filled

| Package / local commit | Result and evidence |
|---|---|
| 2 · 876a979 | One public-media scope reuses the unchanged Phase 3A scope and explicit Published-version/VersionMedia references. Shared public bytes/DTOs, ETag/304, uniform 404, article/card imagery, OG/Twitter/JSON-LD and twelve idempotently seeded local image snapshots. backend/src/public/media.{scope,service,controller}.ts; backend/src/seed-media.ts; frontend ArticleContent/ReleaseList and article metadata; public-media.e2e.cjs/public-media.spec.ts. |
| 3 · 5d3b8e7 | Owner-only, rights-confirmed logo upload/replace/remove; existing processor, storage and quota budget; private member read and eligible public newsroom logo. No verification reset; safe audit and replacement cleanup. backend/src/media/logo.{service,controller}.ts; logo.e2e.cjs. |
| 5 · final local commit (see git log) | ReleaseMedia, ReleaseEditor, OrganisationLogo and ClientReleases provide server-confirmed uploads, alt/caption/credit, keyboard order/hero, video, social selection, limits/usage, summaries, duplicate note and authenticated media preview. Pending input survives failure; media/text share the existing revision and save lock. Focused media-editor.spec.ts covers both viewports. |

The existing processor/private API were reused. Missing public version selection required an explicit nullable pointer: no automatic “latest version” inference. The old organisation model lacked a logo pointer. The editor had only a Media-step notice; preview/DTOs/cards/social metadata had no image path. These gaps are filled without a second media model, storage adapter, auth system or article-body renderer. Sharp 0.35.6/libvips 8.18.8 from Package 1 remains the image library; no dependency was installed in this run.

### Additive schema and seed

- 202612100017_published_media: Release.publishedVersionId with same-release/organisation composite FK and index; MediaAsset.isDemo. A missing pointer fails closed. No existing Published row is assigned automatically.
- 202612100018_organisation_logo: nullable Organisation.logoAssetId with same-organisation MediaAsset FK. No old table/column is dropped or renamed. Total: 48 models, 18 migrations.
- Release → selected immutable ReleaseVersion → immutable VersionMedia → processed MediaAsset is the public release-image relation. Organisation → its processed logo is visible only with a Verified, active eligible newsroom. Working-copy ReleaseMedia changes do not alter Published snapshots.
- The dev seed locally generates harmless images for twelve demo Published releases. It creates new version 2 snapshots and VersionMedia rows, leaving version 1 byte-identical; repeat seed creates no extra files/rows. No binary/hostile fixture is committed. Test hostile bytes are generated at runtime; uploads/samples/outbox remain gitignored.

### Package 1 verification and changed checks

At the start of Run 2, git diff 6cb23ce..HEAD --stat -- backend/src/public printed nothing (HEAD=1caa069). Package 1 did not change the public scope. Run 2 also leaves backend/src/public/query.ts unchanged. The old 233/234 failure was fixed by adding publishedAt to the new Published fixture; published_has_time and every visibility guard remained intact.

[PHASE_4C_RUN_2.md](PHASE_4C_RUN_2.md) records the requested old/new/reason table, including the historical migration test. It still constructs migration-head-14 data and applies the actual migration 15, preserving content/version bytes, checking backfill, repeat deploy and immutable-version UPDATE rejection. The strengthened test “canonicalises video without a network fetch and starts duplicates without images while retaining video” now checks Draft, zero images/ReleaseMedia rows, retained video, positive original usage and unchanged organisation asset/storage counters.

Existing test changes in Run 2 are limited to the documented additive DTO whitelists, twelve new immutable seed versions (48 versions but still 36 distinct Published releases), seed inclusion, duplicate assertions and fixture SITE_URL. No existing frontend assertion file was modified, skipped or relaxed; no long journey was extended. Eight new focused media-editor cases and four focused public-media cases run in each viewport. The [4B carry-over table/map](PHASE_4B_CARRY_OVER.md) remains valid.

### Ran and passed

| Check | Exact command/result |
|---|---|
| Backend lint/typecheck/build | In backend/: npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build. Each exited 0; no ESLint warnings. |
| Complete backend regression | node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs' --json --outputFile=.local/verification/run2-backend.json. Exit 0: 26 suites, 243/243 passed, zero pending, 445.508 seconds; 128 unit and 115 integration, including all original 128+106 and the strengthened duplicate assertions. |
| Migration/seed checks | Included in the backend suite: clean head deploy, historical seeded 14→15 and 15→16 upgrade preservation, current-head constraints, and idempotent image seed with twelve Published image snapshots. |
| Targeted P2 | public-media/public-discovery/media: 28/28 passed, 110.208 seconds. |
| Targeted P3 | logo/public-media/media-stream/public-discovery: 19/19 passed, 62.411 seconds. |
| Frontend lint/typecheck/build | In frontend/: npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build. Each exited 0; final production build passed with the completed UI. |
| Complete browser regression | In frontend/: npm.cmd run test:smoke. Exit 0 on complete attempt 2: all 80 desktop/mobile checks passed across 41 fixture batches, zero failed, retries=0; all original 56 retained. |
| Targeted browser checks | Public media four desktop checks passed; full absolute OG image proxy check passed. Upload, keyboard gallery/social, logo, escaped preview and duplicate focused rechecks passed after the corrections below. |
| Sample helper | In backend/, NODE_ENV=development plus npm.cmd run dev:sample-images: exit 0; harmless release, fake-GPS and logo samples generated under the gitignored local directory. |
| Repository checks | node test/scan-secrets.cjs: exit 0, 364 text files and zero credential-like findings. git diff --check passed; 114 local Markdown targets resolved; all 17 decision rows retain their exact approval label; no changed binary, Terms or Privacy file. |

The final browser command includes all original 56 checks plus 24 focused new desktop/mobile checks, with retries disabled. Axe WCAG 2/2.1 A/AA assertions cover media step, social choice, authenticated preview, logo section and a public image article in both viewports, alongside the existing routes/steps. Zero violations were reported by these assertions. This is an automated smoke result, not a complete accessibility certification. Public tests block non-local origins and assert no remote request; the absolute og:image URL is requested intact through the local proxy, checking image/security/cache headers.

### Ran and failed, root causes and corrections

- First complete backend run: 242 passed, one failed. The pre-existing client.e2e.cjs exact newsroom DTO whitelist omitted the approved logo field. Added only logo and an explicit null assertion; no forbidden field or guard was relaxed. The next complete run passed 243/243 in 404.454 seconds. Final review then added the explicitly requested duplicate usage/row assertions and reran the complete suite; final outcome is above.
- First complete browser run: 51 passed, one new duplicate-confirmation test failed. Next's hidden streamed paragraph and visible paragraph both matched an unscoped text selector. The accessibility snapshot showed one visible note. Scoped the new assertion to the visible main landmark, retaining the exact text, visibility and native confirmation checks. The isolated recheck passed (8.1 seconds), then the entire command was restarted from the beginning. Complete attempt 2 passed all 80 in one uninterrupted command, with no case or automatic retry.
- Earlier focused new-test failures: the test helper parsed a successful empty 204 as JSON; it now handles the empty body. A preview CSS selector matched hidden streamed markup plus the visible article; the new test now uses the accessible article landmark, still requiring exactly one image, escaped hostile text and no execution. Corrected focused rechecks passed.
- Initial UI lint caught a synchronous load-state effect; load now updates through the request completion callback. No lint rule was disabled. Subsequent lint/typecheck/build passed.

All failures and retries above are retained separately in gitignored backend/.local/verification/ logs/JSON; partial runs are not combined to claim a whole-suite pass. No unexpected PostgreSQL 57P01 occurred. The deliberate existing fixture-lifecycle test still terminates its own idle connection and verifies teardown; that expected diagnostic is not an interruption recurrence. The shared PostgreSQL postmaster timestamp remained 2026-12-10 12:29:03.099933+00 across observed fixtures. No reconnect/visibility rule was weakened.

### Could not run / deliberately outside scope

No environment blocker prevented testing the completed packages. Share-link hash/expiry/token routes and their UI/tests were not built or run because the owner deferred Package 4. No manual production deployment, CDN purge, malware scan, remote crawler access, staff takedown or publication/withdrawal UI is claimed. Production proxy/domain reachability for absolute image URLs remains a launch check. Existing manual database contents were not migrated/seeded as part of verification.

### Local handoff and cleanup

Use the exact install, Docker, migrate/seed, frontend/API startup and sample commands in [README](../README.md#start-the-local-public-site), then its [Run 2 hand-test guide](../README.md#hand-test-phase-4c-run-2). Test the fake-GPS sample, rights, saved alt/caption/credit, hero/order, text-only video, social selection, private preview and Owner logo. Demo bulletin 01 shows public imagery; bulletin 36 has no image. No safe in-app manual withdrawal exists yet; README gives the safe disposable visibility test rather than a status-changing application backdoor. Share links/expiry are unavailable in this run.

Cleanup verified: zero remaining test_* databases. docker compose -p tpr_phase2b stop postgres redis returned both containers to exited (0), preserving tpr_phase2b_reference_data and tpr_phase2b_redis_data. No test API, Jest, smoke runner or test Next server remained. The only matching remaining process was the pre-existing Next server started at 16:38, which was not stopped. The helper-generated harmless sample files remain gitignored.

[DECISIONS](DECISIONS.md#phase-4c-run-2-authoritative-scope) preserves all 17 approvals. No new commercial/legal assumption was added. Human review is still required for rights wording, privacy/legal text, orphan/abandoned-upload and share retention, storage growth, malware scanning, takedown/CDN purge and production URL routing; video embeds remain undecided. Terms and Privacy were unchanged. Stop here for approval of the share-link run; no Phase 5 work was started.

Nothing was pushed, fetched, deployed or sent to a real external service. Git remotes/config and both protected branches were untouched. Final local log/status are provided with the handoff.

## Phase 4C — Package 1 only

10 December 2026. Started at 6cb23ce on feature/spec-v3-local. **Phase 4C is incomplete.** This run stops at the owner's permitted completed-package boundary: Package 1 supplies the private media API and processing foundation. The media-free 4B editor remains usable and its notice remains truthful. No public media, logo, share-link or later-phase feature is exposed.

### Completed and reused

- Existing MediaAsset/ReleaseMedia and StoragePort/LocalStorage are extended. Sharp 0.35.6 with libvips 8.18.8 was installed from npm and successfully encoded/decoded natively on Windows. No unprocessed fallback exists in the HTTP API.
- Multipart uploads are bounded while streaming, with early Content-Length checks, exactly one file, required rights acceptance and strict revision/field checks. Bounded memory replaces raw temporary files. Filename and declared MIME are ignored. Container framing/CRC checks reject trailing payloads before Sharp fully decodes; animation, corrupt/unsupported formats, pixel/dimension/minimum/input limits are rejected.
- Images are oriented, converted to sRGB and reconstructed from decoded pixels as metadata-free static WebP thumb/hero/social variants. The pipeline also supports tested logo processing for the later package; no logo route is exposed. Raw uploads are never written. Generated sample files are separate, deliberately retained local testing fixtures.
- Membership-derived private APIs cover upload/list/metadata/order/hero/delete/video/social/usage, with existing verified-email, account, membership, suspension and CSRF guards. Text and media mutations share the existing 120/minute release write budget; uploads additionally use 30/hour/user. Every mutation rechecks the existing release revision and editable status under the organisation lock.
- Alt text is optional for draft storage and required at submission. Media state and video/social selections enter immutable version JSON; VersionMedia prevents deletion of submitted bytes and is itself immutable. Processed asset storage/rights fields cannot be updated. Never-submitted deletion removes rows and variant files after commit. Duplicate starts with no images and retains the video URL, per the owner's follow-up.
- The existing same-origin Next route now streams multipart input and forwards processed binary bytes and security headers. JSON/auth behavior is preserved. No second body renderer or parallel media model was introduced; the renderer and public DTOs are unchanged until Package 2.
- The local-only dev:sample-images helper generates harmless release/logo samples and one with demonstrably present fake GPS EXIF under gitignored backend/.local/sample-images/. Development generation passed; production refusal passed.

### Gaps and schema

The old adapter provided signature/size checks but no decoder, metadata stripping, variants or deletion. Existing media joins had no order/hero/credit or revision workflow; versions had no asset-retention references. There was no client media transport/API. The old Next proxy converted all request bodies to text, unsuitable for multipart binary data. Each gap above is filled using existing ownership and version infrastructure.

[PHASE_4C_SCHEMA.md](PHASE_4C_SCHEMA.md) was written before migration 202612100016_private_media. It adds Release.videoUrl/socialImageAssetId, MediaAsset publicId/processed/variants/rightsAcceptedAt, ReleaseMedia alt/caption/credit/order/hero and the immutable tenant-constrained VersionMedia join. Legacy asset rows remain processed=false; their data is preserved and cannot be served or submitted without re-upload. Partial unique index enforces one hero. There are 48 models and 16 migrations. No old migration/table/column or immutable-version trigger was removed or renamed.

Clean-database deploy and seeded head 15 → 16 upgrade are tested, preserving old content/version JSON, repeat deploy and legacy asset rows. The original head 14 → 15 migration test is anchored to its historical target so later migrations cannot change what it tests. No manual/operator database was migrated or seeded during verification.

### Carry-over and changed existing tests

Commit 1179cb4 contains the [4B assertion-change table and browser coverage map](PHASE_4B_CARRY_OVER.md). All requested 4B browser scenarios were already covered; the existing journeys were not extended or relaxed. New 4C browser checks use a separate focused file, frontend/test/media-api.spec.ts, one multipart/private-serving scenario per viewport.

Existing files changed in this 4C run:

| File | Old | New | Reason |
|---|---|---|---|
| backend/test/release-migration.e2e.cjs | Used all migrations except the newest and treated the newest as working-copy migration 15 | Explicitly tests predecessors of migration 15 and resolves that exact target from the actual migration list | Preserve the original seeded 14 → 15 assertions when migration 16 exists; no assertion removed |
| backend/test/public-fixture.cjs | Only isolated the email outbox; retained API instances until suite teardown | Adds an independent temporary upload directory, test-only storage override, and stopApi(base) so new media tests close each API after its case | Keep file tests away from operator uploads/outbox JSON and avoid accumulating server processes; original guards and error checks retained |

No existing frontend assertion file changed. The existing storage signature/path unit test remains unchanged; it tests the internal storage primitive, while new processing tests establish that every exposed upload is fully decoded/re-encoded.

### Ran and passed

| Check | Command | Exact result |
|---|---|---|
| Backend static gates | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build (backend/) | Each exited 0; no ESLint warnings; Prisma generation and Nest production compilation passed |
| Backend complete regression | node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs' --json --outputFile=.local/verification/phase4c-backend.json | Exit 0, attempt 2: 24 suites, 234/234 tests, zero pending, 408.488 seconds; 128 unit and 106 integration (all original 89+89 retained) |
| Migrations | Included in regression | Clean deploy to head 16, seeded 15 → 16 upgrade, original 14 → 15 upgrade, immutable data preservation and repeat deploy passed |
| Frontend static gates | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build (frontend/) | Each exited 0; final build passed after the test-only type cleanup |
| Browser complete regression | npm.cmd run test:smoke (frontend/) | Both whole commands exited 0; final command passed all 56 desktop/mobile checks across 17 fixture batches with retries=0 |
| Native processing and helper | New media unit/integration tests; npm.cmd run dev:sample-images; production-mode rejection probe | JPEG/PNG/static WebP, metadata/GPS removal, orientation, variants, alpha, boundary/invalid/animation tests passed; sample GPS directory was parsed and verified; helper refused production |
| Repository checks | node test/scan-secrets.cjs; git diff --check; local Markdown target check | Exit 0, zero credential-like findings, no whitespace or checked local link errors |

The first complete browser command passed all 56 discovered checks in one uninterrupted command (40 public checks plus 16 isolated private case/project checks), exit 0, retries=0. It includes the original 54 and two new focused proxy checks. The final complete run was repeated after removing an unused non-serialised function property from a private DTO and centralising the storage input-cap default; this was not a failed-browser retry. The final command also exited 0 with all 56 checks passing in one go; neither whole command had an automatic or per-case retry. Its test-only Sharp type annotation was narrowed without changing runtime assertions so frontend typecheck/build remain independent of backend installation order.

Existing axe WCAG 2/2.1 A/AA checks passed on the public, Reader, client and 4B editor routes/steps for desktop/mobile, with zero reported violations on those checked surfaces. There is no new rendered 4C interface to axe yet. This does not establish accessibility of the deferred uploader, social chooser, logo or share pages.

The only 57P01 diagnostic in the complete backend runs is the existing deliberate fixture-lifecycle test, which terminates its own disposable connection and asserts cleanup. No unexpected 57P01 occurred, no application reconnect change was made, and no interruption-driven retry was performed. All observed fixture PostgreSQL start timestamps remained 2026-12-10 11:30:07.676876+00.

### Ran and failed, with corrections

- Initial Prisma validation identified a relation inserted on AuthUser instead of ReleaseVersion; the schema was corrected before migration tests.
- Initial lint flagged missing test globals/imports. Initial frontend typecheck flagged the Sharp test-only default-export type. Both were corrected; subsequent gates passed.
- The first processing-only command selected 33 unit checks: 32 passed and one failed because identical animation frames had been collapsed to a static image. The fixture now has distinct frames and asserts two pages before testing rejection.
- The first four-file media run had 38 passing and 14 failing checks. Busboy signals parts/file-size limits when reached, requiring an extra parser boundary plus explicit authoritative byte counting. An invalid fixture used zero asset bytes, violating the existing positive-size constraint; it now uses positive bytes. Malformed NUL filenames are explicitly rejected. The harness now closes each media API after its test instead of retaining them until suite end; a final hook timeout did not recur. The available evidence does not retrospectively prove pool exhaustion. The corrected four-file run passed 52/52 in 60.780 seconds.
- Complete backend attempt 1: 233 passed, one new test failed (24 suites, 377.973 seconds). The new status-lock fixture set Published without publishedAt and violated published_has_time. The fixture now supplies a timestamp; no constraint/guard was weakened. Complete backend attempt 2 passed all 234 in one command, as reported above. No failing result has been combined with partial reruns to manufacture a pass.
- Sandbox process creation initially blocked a Next build, the read-only git-based scan and a redirected helper check. The same authorised local checks passed with sandbox escalation; these were environment permission failures, not application failures.
- The credential heuristic initially flagged a deliberately invalid video URL fixture containing a literal test password. Its value is now explicitly labelled placeholder. The unchanged scanner then reported zero findings. This is a heuristic, not proof that all possible secrets are absent.

### Could not run / not implemented

Packages 2–6 remain unfinished. Consequently public media visibility/headers/DTO/SEO/image seed, newsroom logo delivery, token expiry/hash/scope/revocation, media-aware previews/editor UI and their focused browser/axe acceptance tests were not run and are not claimed to work. No environment blocker prevented testing the completed Package 1; the limiting factor is the size of the remaining implementation. No partial public/token/logo routes or incomplete editor control is reachable.

### Exact remaining work, in dependency order

1. Package 2: additive current-published-version pointer and shared media visibility scope, public media route with identical 404/security/cache headers, whitelisted DTOs, same ArticleContent image rendering, thumbs, social/JSON-LD metadata, and idempotent locally generated images for at least 12 demo Published releases. Do not expose current working-copy edits.
2. Package 3: Owner-only logo upload/replace/remove using this pipeline, audited organisation reference, private UI data and eligible public newsroom logo.
3. Package 4: additive hashed-token share-link model, PostgreSQL-clock expiry/caps, management and scoped read-only SSR page/token media route with privacy/rate/header rules.
4. Package 5: accessible editor Media step, rights/metadata/order/hero/remove/video/usage, social choice, media previews, share controls and newsroom logo UI. Coordinate all media writes with pending text saves and one revision; preserve failed local text.
5. Package 6: complete the remaining security/visibility/token/role/UI/axe matrices and demo/sample support, then run both complete regression suites on the finished Phase 4C. Extra integration acceptance should explicitly exercise media resubmission into version N+1, storage-write rollback compensation and all remaining role variants, alongside existing version/concurrency coverage.

Do not start Phase 5. All 17 approved local-development decisions and the duplicate follow-up are in [DECISIONS](DECISIONS.md#phase-4c-owner-decisions). Legal review of rights wording and open retention/storage/scanning/takedown/cache/video/share-link procedures remain launch decisions. There is no automatic purge or external service.

### Local run and hand testing

Use the exact startup/install/migrate/seed commands in [README](../README.md#start-the-local-public-site); preserve existing ignored environments. Start Compose with docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres redis, build/migrate/seed in backend/, run npm.cmd run start:prod with NODE_ENV=development and SHOW_DEMO_CONTENT=true; run npm.cmd run dev -- --hostname localhost in frontend/ and open http://localhost:3000. The compiled API normally listens on loopback port 3100. No worker is needed or built.

In backend/, NODE_ENV=development plus npm.cmd run dev:sample-images creates the samples. npm.cmd run outbox lists local verification/invitation links. README documents the multipart/API fields and revision flow. The UI uploader and share-link/expiry hand test are not available until the remaining packages are implemented; no unsupported status/expiry backdoor was added.

Cleanup verified: no remaining test_* databases. docker compose -p tpr_phase2b stop postgres redis returned both containers to exited state, preserving tpr_phase2b_reference_data and tpr_phase2b_redis_data. Process inventory showed no remaining test API/Next/Jest/smoke processes; only pre-existing manual servers remained, including the API started at 15:01. The verification helpers stopped every process they started. The generated harmless sample images remain gitignored for hand testing.

Work package commits: 1179cb4 records the carry-over review; the private-media implementation and this final handoff are recorded together in the next local Package 1 commit (see final git log).

No push, fetch, remote/config change, deployment or real external service call was made. Only the authorised npm dependency installation used the registry. The protected branches were untouched. Implementation commit and final branch status appear in the final local git log.

## Phase 4B release drafts and guided editor

10 December 2026. Started at 9ecf0bf on feature/spec-v3-local. Scope ends at media-free client draft/submission workflows. The [matrix](AUDIT.md#phase-4b-draft-editor-update) has 36 Implemented, 36 Partial, 9 Missing and zero Broken grouped requirements. [Decisions](DECISIONS.md#phase-4b-owner-decisions) record all 18 approvals and technical assumptions. [Schema note](PHASE_4B_SCHEMA.md) was added before the additive migration.

### Gaps found and reused foundations

- Release and organisation-scoped taxonomy joins already existed. Missing working-copy revision, SEO/location/boilerplate/contact selection, advisory time and first-submission marker required eight additive columns. No parallel release model or new auth system.
- ReleaseVersion already had immutable SQL enforcement and tenant/version uniqueness. New submit/resubmit transactions reuse it; edits never create versions. Snapshots contain content, taxonomy, SEO, slug, UTC requested time, contact, boilerplate and versioned declarations.
- The existing release policy and canonical catalogue allowed historical Contributor submit grants and denied Rejected organisations all draft access. Both now implement the approved Owner-only submission and private drafting rules. Historical flags/columns and their audit endpoints remain, but confer no submission authority.
- There were no scoped client release CRUD/lifecycle APIs or editor routes. They now reuse ClientContextGuard and ClientService.own with actor/organisation locks, ownership checks, CSRF, rate budgets and strict DTOs. Cursor rows are resolved in the same organisation and use database ordering precision.
- Public body rendering was plain paragraph splitting. One extracted server ArticleContent and one allowlist formatter now serve public articles and authenticated previews, including legacy demo paragraphs. Raw HTML is rejected on writes and escaped on legacy reads. Quote markers are allowed as controlled Markdown.
- Package/Entitlement were inert. Launch placeholder configuration now enforces word, draft and rolling submission caps. New organisations and draft writes install it; dev seed applies it idempotently to every organisation. Entitlement GET is read-only. No price or credit consumption.
- The 4A dashboard already grouped real Release rows. It was reused and exercised through live transitions, without replacing it with another counter.

### Schema and work packages

Migration 202612100015_release_working_copy adds revision, location, seoTitle, seoDescription, boilerplate, selectedContactId, requestedAt and firstSubmittedAt to Release, a nonnegative revision check and a tenant/createdAt/id paging index. It backfills firstSubmittedAt from existing versions. There are 47 models and 15 migrations. No old table/column/migration or immutable-version trigger was removed or renamed.

selectedContactId is a validated private library reference without a restrictive FK, allowing library deletion. Submission rechecks the same-organisation contact and snapshots its details. Deleted contacts require reselection; submitted snapshots stay immutable.

- bc191af: interruption diagnostics, controlled 57P01 reproduction and the complete [4A assertion/coverage review](PHASE_4A_CARRY_OVER.md).
- 2b32dca: backend schema, shared policy, client release API, limits, dev seed and integration coverage, principally backend/src/releases/ and backend/test/releases.e2e.cjs.
- 5577176: frontend routes under frontend/src/app/client/(portal)/releases/, ReleaseEditor, ClientReleases, shared ArticleContent, role navigation and whole-suite fixture isolation.
- Documentation handoff commit appears in the final local log.

### 4A carry-over and whole-browser run

The original 57P01 was an administrative PostgreSQL interruption on the fixture's raw idle Client, with contemporaneous newly recreated containers. The originating external process cannot be identified retrospectively. Normal harness DROP DATABASE was non-forced and followed connection closure; it does not terminate open clients. The harness lacked an idle-client error listener. The new listener preserves the first diagnostic, records postmaster start time, and makes the runner fail cleanly after child close. A test deliberately terminates only its own disposable connection, reproduces 57P01 and verifies cleanup. This justified a harness resilience fix, not an application pool/reconnect change.

The [carry-over document](PHASE_4A_CARRY_OVER.md) contains a table for every pre-existing assertion file changed in 4A, including old/new assertions and decision numbers, and maps the entire Owner/Contributor journey, guards, newsroom visibility/escaping, axe on all eight routes and both viewports. The 4A test now additionally activates a Pending newsroom and verifies it stays 404 before approval.

Whole-browser attempt 1 passed 50 checks, then failed in the third desktop release journey; the mobile release batch did not run. A diagnostic reproduction logged rate_limited on GET /api/me. Three dense authenticated journeys shared the same unchanged 120-per-peer identity window. The runner now discovers every test using Playwright JSON listing, keeps the public template batch, and gives each private journey/project its own fixture. No threshold or assertion was relaxed and retries are explicitly zero. This avoids manual partial-rerun aggregation and includes future discovered private checks.

Whole-browser attempt 2 exited 0 in one uninterrupted npm.cmd run test:smoke command: all 54 discovered checks passed across 15 fixture batches (40 public checks together, then 14 isolated private journey/project checks). No automatic or manual per-case retry occurred inside that run. The original 48 checks and six new checks all ran. The first whole attempt and diagnostic remain failed runs, not merged into this result.

### Changed existing tests in 4B

| File | Change | Reason |
|---|---|---|
| backend/test/release-policy.spec.cjs | Private create/edit/preview also accept Unverified and Rejected; granted Contributor submission now denied; suspended/unknown/non-client checks retained | Approved decisions 1–2; same six cases retained |
| backend/test/permissions.spec.cjs | Both legacy Contributor submit/resubmit grant expectations true → false; unknown/global-role denials retained | Decision 1 applied in the canonical catalogue |
| backend/test/auth.e2e.cjs | Legacy flag still stores true and stays Owner-controlled/audited, but permission lookup now rejects Contributor submission with 403 | Decision 1; no invitation, revocation or rollback checks removed |
| frontend/test/client.spec.ts | Adds Pending-active newsroom 404 and deactivation before the original Verified activation checks | Carry-over visibility coverage gap; original assertions retained |
| backend/test/public-fixture.cjs | Adds controlled connection diagnostics and dev package seed; no assertions removed | Carry-over and universal-package verification |
| frontend/scripts/run-smoke.mjs | Discovers all tests and isolates private journeys; waits for child close; retries zero | Confirmed transport-quota coupling in attempt 1 |

Original Reader and public assertion files are unchanged in 4B. The 4A table is separate and linked above.

### Ran and passed

| Scope | Exact commands | Result |
|---|---|---|
| Backend gates | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build | Each exited 0; Prisma generation and Nest production compilation passed. |
| Backend complete regression | node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs' | Exit 0. 19 suites, 178/178 tests, 281.942 s: 89 unit and 89 integration, retaining the original 85/75 cases. |
| Migrations/seed | Included in complete regression | Clean deploy and explicit seeded head 14 → 15 upgrade passed; old content/version JSON retained, first-submission marker backfilled, repeat deploy has no pending migration. Launch package/entitlement reseeding retains IDs and covers every organisation. |
| Frontend gates | npm.cmd run lint; npm.cmd run typecheck; npm.cmd run build | Each exited 0; production build includes all five release routes. |
| Browser | npm.cmd run test:smoke | Exit 0, final whole attempt 2: 54/54 across desktop/mobile, with retries zero. |
| Accessibility | @axe-core/playwright WCAG 2/2.1 A/AA | Zero reported violations on every new route and all seven editor steps in both viewports; original public/Reader/client axe cases passed. Zero bare hash links in checked routes. |
| Repository | node test/scan-secrets.cjs; git diff --check; local Markdown link checks | Exit 0. 329 text files scanned, zero credential-like findings; no whitespace errors; all checked local Markdown targets resolve. |
| Cleanup | Disposable database count; docker compose -p tpr_phase2b stop postgres redis; docker inspect | No remaining test_* databases. Both Postgres/Redis containers exited with reference_data and redis_data named volumes preserved. All harness API/Next/Playwright processes stopped. The pre-existing manual API process was left untouched. |

Backend acceptance includes cross-tenant CRUD/preview/submit/recall isolation and tampering, role and suspended/unverified account guards, incomplete drafts and field bounds, exact word limits, actual maximum field combinations, invalid taxonomy, concurrent slug creation and competing writers, ten parallel submissions/one version, declaration records, immutable SQL rejection, recall/resubmission preserving version 1, locked slugs, independent copies from submitted sources, deletion refusal with versions, live public projections/counts, quotas, UTC/DST cases, escaped notifications, send failure preserving commit, and safe audits without body text.

Browser coverage adds the Owner/Contributor full lifecycle and byline persistence, keyboard stepper focus, all seven steps, private preview/no-store/noindex, role controls on edit/status pages, URL filters/counts, recall/new submission/resubmission, autosave states and outage text preservation, conflict without overwrite, unsaved-navigation cancellation, signed-out guards, identical public/preview body output, hostile legacy text escaping and private lifecycle exclusion from RSS/sitemap.

### Ran and failed, then corrected or rerun

- New fixture setup initially expected the wrong existing auth status codes; corrected to 202/204/200. A migration fixture needed its explicit AuthUser UUID. A revoked membership fixture used the wrong physical column name; corrected to revokedAt.
- Advisory-lock SELECT returned PostgreSQL void, which Prisma cannot deserialize. Selecting integer 1 from the lock function retains the lock and uses a supported result type.
- Turbopack initially rejected imports outside frontend; the installed guide requires the common repository root for the shared pure source. No folders moved.
- New browser tests initially used ESM import.meta in Playwright's CommonJS test setup; the loader now uses createRequire with the package path. One attempted edit used the wrong working directory and did not apply; the same discovery error remained until corrected.
- Empty successful mutation responses were corrected in the new test helper. Alert assertions were scoped away from Next's announcer. Explicit field labels prevent option/textarea text from contaminating label selectors. Retained hidden routes are excluded using accessible-role locators, and the rendering assertion targets the main article rather than related cards.
- A focused run stalled on new test actions; only its owned process tree was stopped. Bounded new action diagnostics exposed label lookup issues, and a test dialog handler had awaited the click before handling the dialog. Corrected without increasing existing timeouts. Current-step activation now focuses the step heading too.
- The application unsaved guard originally ran after Next's bubbling handler; capture-phase interception now prevents unwanted navigation. Failure/conflict text is retained and tested.
- Review found quote markers incorrectly rejected as HTML and an unnecessary locked-source duplication restriction; corrected and covered by quote submission and submitted-source duplication. Duplication audits now carry the requested safe metadata.
- Intermediate lint/type checks found Zod refine typing, explicit Node globals and an unnecessary regex escape. Formatting hit a directory glob mismatch once. A documentation edit needed explicit UTF-8. Corrected; final gates pass.
- Whole attempt 1 and its quota diagnostic failed as recorded above. The final result is separately recorded, without silently combining partial retries.

### Could not run

No local dependency or requested automated gate remained unavailable. The headed Inspector/manual SQL exploration and full assistive-technology testing were not run; automated axe is a smoke check. Remote CI/deployment and real external delivery were outside scope and were not dispatched.

[README](../README.md#release-drafts-phase-4b) contains local startup, outbox/organisation CLI use and a guarded disposable-fixture-only way to inspect Changes Requested. There is no production/dev status-changing release endpoint or CLI. The operator application database was not migrated or seeded by verification.

Phase 4B stops here. Media, logos, public media delivery and share-preview links remain 4C. Review UI, scheduling, publication, billing/credits, external distribution and AI drafting were not added. Required next decisions are media rights/limits/public delivery and preview-link policy; draft/snapshot retention, abandoned drafts, legal wording and organisation closure/support rules remain launch review items.

## Phase 4A client setup

10 December 2026. Started at `2fafe3a` on `feature/spec-v3-local`. Scope ends at client setup and the dashboard shell. The [matrix](AUDIT.md#phase-4a-organisation-setup-update) records 35 Implemented, 34 Partial, 12 Missing and zero Broken grouped requirements.

### Baseline gaps and implementation

- Existing OrganisationService.create supplied the same identity and Owner membership, but allowed several organisations and started Pending. It now requires terms, starts Unverified, validates taxonomy, generates a reserved-safe slug and rejects a second active membership under the user lock. Idempotency-key repeats return the original result without another activation slot.
- Existing TeamService supplied invitations, expiry/reuse checks, role checks and immediate revocation. Acceptance now rechecks single membership and the member cap. The client shell adds listing, leave and removal controls on those services.
- Existing fresh-MFA Administrator decisions and append-only history are reused. Owner requests and identity edits append Pending transitions. One shared decision function serves both the guarded staff API and the development CLI.
- Existing storage lacked profile/newsroom fields, contacts and notification read state. The additive migration supplies them. Contacts and public newsroom settings have separate explicit private/public projections.
- Existing Notification and MailPort supply Owner events, unread state and post-commit send state. Delivery failure preserves the business action.
- Reader deletion previously refused every historical membership. Former Contributors can now delete after leaving/removal. Owners remain refused. Explicit deletion replaces their historical invitation recipient addresses.

### Schema

`202612100014_client_setup` adds eight organisation fields, ClientContact, Notification.readAt and two indexes. It initialises the slug-lock timestamp for existing active newsrooms. There are 47 models and 14 migrations. Existing tables, columns, reviewer constraints and previous migration files are preserved. Historical multiple memberships are preserved; create/accept enforce the approved rule under locks.

The CLI creates a reserved disabled, credential-free LOCAL DEVELOPMENT SYSTEM identity outside migrations. This satisfies the existing reviewer and verification metadata constraints. It calls the same decision function as staff and labels the audit operator. Production/test mode and non-loopback URLs are refused. Rejection uses the CLI note as its reason.

### Changed existing checks

- backend/test/auth.e2e.cjs creation fixtures accept terms. Activation expects Unverified. Verification fixtures request Pending first. Independent organisations use different Owners. Concurrent Owner self-removal expects both attempts refused and both Owners retained. History expects the Owner request plus six original staff decisions.
- backend/test/publisher-smoke.e2e.cjs accepts terms, asserts Unverified and requests Pending before its existing staff-MFA approval checks.
- backend/test/public-discovery.e2e.cjs extends only the exact newsroom detail allowlist by description, website and socialLinks. Release and newsroom-directory allowlists remain intact.
- frontend/test/public-discovery.spec.ts expects Submit Release at /client/start.
- Original Reader and other public assertions are unchanged. The browser runner adds isolated client batches and a disposable DB URL for its Node CLI harness.

### Initial failures and corrections

A first CLI attempt violated the existing verification metadata constraint with a null reviewer. The disabled system identity preserves that constraint. Browser testing found empty successful response bodies being parsed as JSON; the request helper now accepts them. Existing fixtures/assertions were reconciled with the approved behavior above. Earlier overlapping builds removed seed files during test startup; delivery verification builds before launching fixtures. Earlier timing failures were rerun without reducing coverage or changing timeouts.

### Work packages

Backend API/schema and shared domain services are in backend/src/client, organisation/team services and migration 14. Frontend routes and guards are in frontend/src/app/client and frontend/src/lib/client-context.ts. Acceptance tests are backend/test/client.e2e.cjs and frontend/test/client.spec.ts. Commit identifiers are recorded in the final local log.

The unchanged Reader outage test exposed a saved-status loading race. Save controls now appear after the account's batched lookup resolves. The unchanged Reader redirect test also caught speculative client-menu prefetch consuming the auth quota. Private client-menu prefetch is disabled, and Reader layouts distinguish session expiry from temporary API failures. The existing auth limit and test assertions are retained.

Backend/schema work is local commit `c1bcad8`. Frontend work is local commit `8a45d81`. The documentation commit identifier appears in the final log.

### Phase 4A verification results

#### Ran and passed

| Scope | Commands | Result |
|---|---|---|
| Backend gates | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0. Latest compiled-source client regression also passed all ten cases in 70.891 s. |
| Backend complete regression | `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs'` | Exit 0. 14 suites, 160/160 tests in 212.047 s: existing 85 unit + 65 integration, plus ten client integration cases. |
| Migrations | Complete regression clean deploy and seeded upgrade tests; local ad hoc `node .local/verify-client-migration.cjs` | Passed. Also explicitly deployed migrations 1–13, inserted an existing active Verified newsroom, deployed 14, verified retained values and backfilled slug lock, then repeated deploy with no pending migration. Temporary database removed. |
| Frontend gates | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0. Next production compilation includes all eight client routes and invitation acceptance. |
| Browser regression | `npm.cmd run test:smoke`, then `npm.cmd run test:smoke -- client.spec.ts --project=mobile` | All 48 checks passed across completed batches: public 40 (37.8 s), Reader desktop 3 (24.3 s), Reader mobile 3 (23.4 s), client desktop 1 (21.3 s), client mobile 1 (28.9 s). The combined command exited 1 after a database connection interruption in its final batch; the fresh mobile rerun exited 0. |
| Accessibility | Axe WCAG 2/2.1 A/AA smoke | Zero reported violations on all eight new client routes at desktop/mobile sizes. Existing public and Reader axe checks also passed. Zero bare hash links in the checked routes. |
| Repository | `node test/scan-secrets.cjs`, `git diff --check`, local Markdown link checks | Scanner exit 0: 302 text files, zero credential-like findings. No whitespace errors or broken local documentation targets. |
| Cleanup | Disposable DB count, `docker compose -p tpr_phase2b stop postgres redis`, `docker inspect` | Zero remaining named browser/auth/upgrade/smoke test databases. Both containers exited; reference_data and redis_data named volumes retained. |

The complete backend run preceded a small Unicode slug fallback adjustment; the latest strict gates and all ten client integration cases passed after it, including non-Latin organisation names. Tests cover same-identity retention, concurrent activation and slug collisions, cross-tenant tampering, role restrictions, leave/removal/deletion, verification transitions, CLI mode guards, HTTPS/slug locks, private DTOs, notifications/escaped email/failure delivery, quotas and audits. Browser journeys use actual registration and local-outbox verification, the shared development decision CLI, separate Contributor context and the public newsroom.

#### Ran and failed, then corrected or rerun

The implementation failures above were corrected without disabling guards or deleting tests. The final combined browser command completed 47 checks before PostgreSQL terminated its connection during the last mobile client batch. A fresh isolated rerun passed that mobile journey. The interrupted fixture's disconnected database was removed explicitly. The credential scanner initially encountered the sandbox's subprocess EPERM restriction; its approved local rerun passed.

#### Could not run

No requested local gate remains unverified. Remote CI/deployment and real external delivery were outside scope and were not run. Automated axe checks do not establish complete assistive-technology conformance.

The owner reconfirmed stopping containers after noticing concurrent local development processes; both containers are stopped. Manual frontend/backend processes were left untouched. Verification operated on disposable databases; it did not migrate or seed the operator application database.

Phase 4A ends here. Phase 4B needs owner approval. No release editor, media delivery, review UI, worker, scheduling, billing or external distribution was added.



## Phase 3B Reader accounts

10 December 2026. This run starts at `94dae68` on `feature/spec-v3-local`. The [matrix](AUDIT.md#phase-3b-reader-update) now has 34 Implemented, 34 Partial, 13 Missing and zero Broken grouped requirements. [Reader data inventory](READER_PRIVACY.md) records storage, export, deletion and required legal review.

### Auth audit and changes

Registration, verification/resend, login/logout, password reset, password change, own session listing and revocation already existed. These were reused. Added registration consent, Reader resources, password-confirmed export/deletion and revoke-other-sessions. Existing auth responses, cookie/session rotation, staff MFA restrictions and CSRF checks remain enforced. An existing expiration assertion exposed a clock-boundary issue; opaque session resolution now compares expiry against PostgreSQL clock_timestamp in the same query that checks account state.

### Work packages

- Reader API and consent schema, local commit `1d5a3fa`. [Service](../backend/src/reader/reader.service.ts), [controller](../backend/src/reader/reader.controller.ts), [consent constant](../backend/src/reader/consent.ts), [migration](../backend/prisma/migrations/202612100013_reader_consent/migration.sql).
- Reader browser experience, local commit `c9f76f7`. [Auth forms](../frontend/src/components/AuthForm.tsx), [account context](../frontend/src/components/ReaderSession.tsx), [save/follow controls](../frontend/src/components/ReaderButtons.tsx), [panels](../frontend/src/components/ReaderPanel.tsx), [API handler](../frontend/src/app/api/%5B...path%5D/route.ts).
- Acceptance and handoff. [Reader integration cases](../backend/test/reader.e2e.cjs), [browser journeys](../frontend/test/reader.spec.ts), this verification record, privacy inventory and [local commands](../README.md).

The only schema extension is nullable ConsentEvent.source, plus a PostgreSQL trigger prohibiting updates to consent history. Existing events are preserved. Account deletion removes consent along with the other Reader records. No existing model/table/column was renamed or dropped.

The dashboard reuses DiscoveryService.list and the Phase 3A visibility scope. Parenthesised feed predicates ensure cursor boundaries apply to both follows and topics. Saved paging uses saved timestamp plus release ID, retaining database timestamp precision. Public release slugs are used for batched lookup because public DTOs intentionally omit internal IDs. Removal references are encrypted and still constrained by the session user.

Public pages continue to render release data on the server without consulting private cookies. A client account context resolves the header and actions. Reader layouts perform a server session check. A same-origin proxy forwards cookies and CSRF without disclosing the backend URL to browser code. Auth state and CSRF material live in memory; saves/follows/preferences are database-authoritative.

### Existing test changes

None. Existing test files are unchanged. The browser fixture runner supplies the local outbox path to the new tests and runs the 40 public cases, three desktop Reader cases and three mobile Reader cases against fresh fixtures. This avoids unrelated fixtures sharing process quotas. Auth endpoints retain their existing 120-per-peer limit; the added Reader route group has a 900-per-peer transport limit and its state mutations have the approved 60-per-user default.

### Initial failures and corrections

- Backend compilation caught constructor-field initialization order. The encryption key now derives after injection.
- New test lint/type checks caught Node globals and React effect handling. Corrected without disabling lint rules.
- Browser registration caught a mismatch between Next's internal URL and the browser Host. The proxy checks Origin against the incoming Host and protocol, while the backend still checks its exact configured origin.
- Follow actions now wait for account readiness and saved-status responses cannot overwrite a later successful mutation.
- Accessibility testing caught a temporarily unnamed preferences checkbox while options loaded. It has a stable label during loading.
- Feed pagination tests caught predicate grouping. The shared list query applies cursor boundaries to the entire matching scope.
- One original session expiry assertion failed at the host/database clock boundary. Database-clock resolution corrects it.
- A forced audit foreign key exercised the anonymisation fallback. The old account CHECK constraint rejected a new deletion status. The tombstone now uses the existing suspended state, with no credential, no verified email and an irreversible replacement address.
- The credential heuristic flagged the generated test password's literal prefix. The fixture now generates the whole value randomly. No scanner rule was changed.

Final regression results are recorded below.

### Phase 3B verification results

#### Ran and passed

| App / scope | Commands | Final result |
|---|---|---|
| Backend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0. Strict lint, Prisma generation, TypeScript and Nest production compilation. |
| Backend | `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/*.spec.cjs' '**/test/*.e2e.cjs'` | Exit 0. 13 suites, 150/150 tests in 156.645 s. 85 unit and 65 integration cases, retaining all 85/54 baseline tests. |
| Reader integration | `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --testMatch '**/test/reader.e2e.cjs'` | Exit 0. All 11 cases, including the forced audit-FK tombstone branch. |
| Frontend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0. Production build includes all ten Reader/auth routes plus the same-origin handler. |
| Frontend | `npm.cmd run test:smoke` | Exit 0. 40 unchanged public checks (37.5 s), three desktop Reader checks (29.2 s), three mobile Reader checks (31.0 s). |
| Accessibility | Requested `@axe-core/playwright` 4.14.1 with WCAG 2/2.1 A/AA tags | Zero violations on every new route in both viewports. The original public axe checks also passed. |
| Repository | `node test/scan-secrets.cjs`, `git diff --check`, document link checks | Exit 0. 275 text files scanned, zero credential-like findings. All local documentation links resolve. |
| Docker cleanup | Check test databases, then `docker compose -p tpr_phase2b stop postgres redis` and `docker inspect` | Zero remaining test_public/test_auth databases. Both services exited. PostgreSQL and Redis named volumes retained. |

The final regression includes session expiry, all previous staff/MFA and organisation guards, clean/upgrade migrations, private public-release visibility and existing constraints. Reader tests additionally verify ten concurrent duplicate mutations, per-user isolation/caps/quotas, unavailable/restored bookmarks, feed/saved cursors, consent update rejection, export headers/content/audit/limits, permanent deletion and the anonymised fallback, email reuse, and session revocation. Browser tests exercise actual local-outbox registration/verification, authenticated proxy writes, saves/follows/settings/feed, cross-context persistence, guest resume, malicious return paths and a failed save preserving its prior state.

#### Ran and failed, then corrected

The earlier failures listed above were corrected. The initial complete run had 149 passing cases and one failing tombstone case. The final complete rerun passed all 150. Initial Reader browser failures were corrected, and the final public/desktop/mobile batches all passed. The source scan's initial test-prefix finding was resolved by using a wholly generated fixture value.

#### Could not run

No requested local check remained blocked. Remote CI and deployment were outside scope and were not dispatched. Automated axe checks do not establish full assistive-technology conformance.

Phase 3B ends here. Phase 4 requires owner approval. Retention periods, legal review, staff/company-member deletion procedures, public media and durable multi-process quota handling remain launch decisions. The operator application database was not migrated or seeded by this verification run.




## Phase 3A public discovery

10 December 2026. The local feature branch began this phase at `b4666ae`. The [current matrix](AUDIT.md#phase-3a-public-discovery-update) contains 27 Implemented, 37 Partial, 17 Missing and 0 Broken grouped requirements. The [run guide](../README.md) includes PowerShell setup and how to enable the sample archive.

| Package | Local evidence |
|---|---|
| A. Public data | `9555b9d`. [Visibility and filters](../backend/src/public/query.ts), [queries and DTO projections](../backend/src/public/discovery.service.ts), [demo seed](../backend/src/seed-public.ts). |
| B. Website | `9e810a2`. [Server-only API client](../frontend/src/lib/public-api.ts), [shared archive](../frontend/src/components/Archive.tsx), [cards and pagination](../frontend/src/components/ReleaseList.tsx), [article](../frontend/src/app/press-releases/%5Bslug%5D/page.tsx). |
| C. SEO and feeds | `719bda0`. [Metadata](../frontend/src/lib/seo.ts), [RSS and sitemap](../frontend/src/lib/feeds.ts), [robots](../frontend/src/app/robots.ts). |
| D. Public copy and contact | `2b6fb0c`. [Contact validation](../backend/src/public/contact.controller.ts), [form](../frontend/src/app/contact/ContactForm.tsx), [operator outbox](../backend/src/auth/local-outbox.ts) and public information pages. |
| E. Acceptance | [HTTP integration](../backend/test/public-discovery.e2e.cjs), [browser and accessibility checks](../frontend/test/public-discovery.spec.ts), [disposable fixture](../backend/test/public-fixture.cjs). The acceptance commit also carries the contrast correction, fixture punctuation case and verification documents. |

[202612100012_public_discovery](../backend/prisma/migrations/202612100012_public_discovery/migration.sql) is the twelfth migration. It adds a unique nullable organisation slug, an inactive-by-default newsroom flag, a release featured flag and timestamp, and four indexes. Three are GIN expression indexes on PostgreSQL text vectors for release text, company name and tag name. The fourth supports the ordered featured selection. The schema still has 46 models. All sample records are inserted by the dev seed.

**Existing tests changed:** none. The 28 original desktop/mobile route checks still use their original assertions. The smoke command now provides a real seeded API and cleans up its database. The manual CI definition supplies the same prerequisites. No workflow was dispatched.

### Phase 3A verification

| Directory | Local command | Evidence |
|---|---|---|
| backend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Strict ESLint, Prisma generation, TypeScript and Nest build exited 0. |
| backend | `npm.cmd test`, `npm.cmd run test:e2e` | 85 unit tests in eight suites and 54 integration tests in four suites passed. Includes all 83/48 baseline cases. Clean migration, upgrade and idempotent seed paths exercised on disposable databases. |
| frontend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | All exited 0. The production site renders public release data at request time. |
| frontend | `npm.cmd run test:smoke` | Exit 0. 40/40 Chromium checks in 41.1 s, with 28 original cases and six new cases per device. Every seeded archive card resolved to its article; XML parsed, private URLs returned HTTP 404, contact reported success/failure and both axe cases passed. |
| frontend | Isolated local Next/Chromium outage and keyboard probe | Tab reached Latest with a visible solid outline. An unavailable loopback API returned HTTP 500 and rendered the retry action. |
| repository | Local redacting scan, YAML parse, Markdown link checks, Git whitespace/ignore checks | 250 text files scanned with zero credential-like findings. The workflow was parsed locally. All referenced local document paths resolved. |
| backend | `docker compose -p tpr_phase2b stop postgres redis` and `docker inspect` | Both services returned to exited state; volumes tpr_phase2b_reference_data and tpr_phase2b_redis_data were preserved. Zero test_public databases remained. The operator database was not migrated or seeded during verification. |

**Could not run:** no requested local gate was blocked. The manual CI workflow was not dispatched. Axe's WCAG 2/2.1 A/AA rule set found zero violations on 18 public routes per viewport. This automated smoke does not establish full accessibility conformance.

The HTTP suite exercises all nine private statuses, future-dated publication, suspended/rejected companies, inactive/unverified newsrooms, demo-off mode, DTO key allowlists, AND filters, punctuation, size caps, and forward/back pagination through tied timestamps. The contact test observes a single local file after validating lengths, address, consent contract, origin, honeypot and throttling. Public read responses come from the same scope as RSS and sitemap data.

**Initial failures and corrections.** Strict lint flagged missing Node names in the new tests and TypeScript needed the browser-injected axe global declared. The offline npm registry metadata was unavailable, so the test uses the exact cached axe-core 4.11.4 tarball. Initial browser checks exposed weak text contrast in the legal and guidelines banners. The shared style was corrected. Browser selectors were scoped to their accessible roles and the pagination check now waits for the exact URL and new card. A rerun overlapped the backend pretest build, temporarily removing its compiled seed. Subsequent browser runs started after compilation. The legal page text and original test assertions were preserved.

One high-volume browser run reached the discovery quota through speculative navigation requests. Public links now fetch on navigation, and React deduplicates identical API reads within each server render. These changes preserve the configured quota and live visibility checks. The final contrast adjustment targets the older white-background paragraph rule inside the dark legal banners. No legal text was edited.

**Review boundary.** The [decisions](DECISIONS.md#phase-3a-owner-decisions) record all seven approvals, the cursor/date design, provisional development limits, and legal text requiring human review. The site still needs the Phase 4 Submit Release destination. Reader registration screens, bookmarks, follows, preferences and account rights are Phase 3B, pending separate approval.

## Phase 2 foundation

10 December 2026. Work started at `e9d90c6` on `feature/spec-v3-local`. This section supersedes the audit-only handoff below. The [root README](../README.md) contains the current local setup. The [matrix](AUDIT.md) now records 18 Implemented, 33 Partial, 23 Missing and 7 Broken grouped requirements. The seven Broken rows are the previously identified public-site defects outside the foundation.

| Package | Local commit / evidence | Result |
|---|---|---|
| A · Schema | `5f88f63`, [schema review note](PHASE_2_SCHEMA.md), [schema](../backend/prisma/schema.prisma) | Added canonical releases, immutable revisions, tenant-qualified relations, taxonomy, reader data, jobs, notifications and inert commercial/partner records. |
| B · Seed | `86f3bee`, [demo seed](../backend/src/seed-demo.ts) | Preserves existing reference data; adds four example industries, five cities, two topics, two demo organisations and two demo drafts. Repeated seeds preserve IDs. |
| C · Staff and verification | `3e8d607`, [staff service](../backend/src/staff/staff.service.ts), [organisation decisions](../backend/src/organisations/organisation.service.ts), [break-glass CLI](../backend/src/staff/break-glass.ts) | Invite-only staff, role/status changes, fresh MFA, different-Administrator recovery, immutable evidence history, and before/after audit. |
| D · Same-origin proxy | `3fb1541`, [Next config](../frontend/next.config.ts) | Development-only loopback rewrite. |
| E · Mail | `7ec5000`, [outbox adapter](../backend/src/auth/local-outbox.ts), [operator CLI](../backend/src/staff/read-outbox.ts) | Local files outside web roots; tests retain the in-memory mailbox. The staff increment also fixes the initial CLI type error and exercises actual transport selection. |
| F · Storage | `da308a3`, [storage port and implementation](../backend/src/media/storage.ts) | Generated keys, size/MIME/signature checks, private directory and no listing endpoint. |
| G · Redis | `7804584`, [Compose](../backend/compose.yaml), [health check](../backend/src/redis-health.ts) | Persistent loopback Redis and database-plus-Redis readiness. |
| H · CI and local setup | [Manual workflow](../.github/workflows/foundation.yml), [local guide](../README.md), [backend env](../backend/.env.example), [frontend env](../frontend/.env.example) | Independent verification jobs, dev/test API listener bound to loopback, current instructions and updated audit. Identify this documentation/workflow commit with `git log -1 -- .github/workflows/foundation.yml`. |

### Migrations

- [202612100010_phase2_foundation](../backend/prisma/migrations/202612100010_phase2_foundation/migration.sql) adds release statuses, new domain tables and constraints, organisation verification values and before/after audit columns. A composite reference rejects a child carrying the wrong organisation. Submitted snapshots reject mutation. Bookmark, Follow, slug and job-key uniqueness live in PostgreSQL.
- [202612100011_staff_provisioning](../backend/prisma/migrations/202612100011_staff_provisioning/migration.sql) widens the old staff-role check transactionally, limits open invitations per email, marks authorised recovery challenges and adds append-only organisation verification decisions. The existing role check is replaced to admit Finance/Support. All existing tables, columns and the original nine migration files are preserved.
- Final physical schema has 46 Prisma models and 11 migrations. Tests migrate an empty disposable DB, upgrade a populated DB explicitly brought to migration nine, then replay to no pending migrations. No migration or seed was applied to the operator's application database by this run.

### Ran and passed

| Directory | Command or local check | Result |
|---|---|---|
| backend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0, strict ESLint, Prisma 7.10.1 generation, TypeScript and Nest build. |
| backend | `npm.cmd test` | Exit 0. Seven suites, 83 unit tests. |
| backend | `npm.cmd run test:e2e` | Exit 0. Three suites, 48 integration tests against local PostgreSQL and Redis. Includes original 43 test cases plus five. Rejection fixtures now supply the required reason/evidence; staff reset tests exercise supervised issuance and continue to verify that password recovery preserves the enrolled factor. |
| frontend | `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run build` | Each exited 0. Production Next build generated 17/17 static entries. |
| frontend | `npm.cmd run test:smoke` | Exit 0. 28 Chromium checks across all authored routes and desktop/mobile configurations. |
| loopback integration | Actual Next dev server → Nest → disposable DB, local Redis, test mailbox | Readiness 200, registration 202, verification 204, login 200, cookie-authenticated /me 200, missing CSRF on logout 403, valid logout 204, revoked /me 401. Requests exercised the rewrite; this is an HTTP flow, not a login UI. |
| backend | `node test/scan-secrets.cjs` | Redacting local scan exited 0 with zero credential-like findings. |
| repository | YAML parse, `git diff --check`, `git check-ignore -v` | Workflow has frontend/backend jobs. Local env, uploads and outbox paths are ignored. |
| backend | `docker compose -p tpr_phase2b exec -T redis redis-cli ping` and `CONFIG GET appendonly` | Redis returned `PONG` and `appendonly yes`. |
| backend | `docker compose -p tpr_phase2b stop postgres redis`, then `docker inspect` | Both test services exited. PostgreSQL retained `tpr_phase2b_reference_data` and Redis retained `tpr_phase2b_redis_data`. |

Additional integration assertions cover cross-tenant revision rejection, immutable snapshots, unique bookmarks/follows/slugs, required organisation, stale MFA, verified invite recipients, only-Administrator issuance, different-Administrator recovery, rejected self-recovery, session revocation and after-state auditing. The last-Administrator CLI succeeded with a sole eligible account and refused a second active Administrator and production mode. Tests also covered private file mail, traversal, invalid MIME/size, immutable manual verification history and readiness when either service is unreachable.

### Ran and failed, then corrected

The first backend typecheck found TS2769 in the outbox CLI. The installed Node types do not accept the chosen readdir option. The CLI now handles an absent directory explicitly. Its final typecheck and build passed. The older ignored local backend env also lacked auth/mail settings. Missing local-only values were populated without changing its database credential. Config and auth validation then succeeded using the local outbox.

### Could not run or intentionally excluded

No requested local Phase 2 gate remains blocked. The CI workflow was parsed locally and never dispatched. Remote CI runners, hosted deployments, external providers and real delivery were outside the authorised run. Redis job execution, release submission, public discovery and Reader endpoints are later phases.

### Decisions before Phase 3

The four local staff, fresh-MFA, recovery and organisation verification decisions are recorded in [DECISIONS](DECISIONS.md). Before implementing affected Reader workflows, settle export/deletion and retention handling, how a Reader without a staff factor satisfies a fresh-MFA export requirement, consent wording, the launch industry/city list and whether to include a simple interest feed. Finance/Support have no billing or support operations in this phase. No price, partner, retention duration or document-verification policy was introduced.

## Historical Step 1 and Step 2 verification

10 December 2026, Windows PowerShell, Node 24.18.0, npm 11.16.0. Starting application commit `b3167b3`. The feature branch began at the same commit as `backup/pre-spec-v3`. The first commit on the new branch contains the verified 25-page V3 PDF.

## Ran and passed at the baseline

| Directory | Command | Observed result |
|---|---|---|
| frontend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0, 354 packages. npm reported an install-script policy notice for unrs-resolver. |
| backend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0, 666 packages. npm reported glob deprecation and four install-script policy notices. |
| backend | `docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres` | Exit 0, existing loopback PostgreSQL service healthy. Cached postgres:17-alpine image. |
| frontend | `node node_modules/typescript/bin/tsc --noEmit --incremental false` | Exit 0, no diagnostics. |
| backend | `npm.cmd run lint` | Exit 0, strict maximum of zero warnings. |
| backend | `npm.cmd run typecheck` | Exit 0, Prisma Client 7.10.1 generated and tsc passed. |
| backend | `npm.cmd run build` | Exit 0, Prisma generated and Nest compiled. |
| backend | `npm.cmd run test` | Exit 0. 5 suites passed, 76 tests passed, 0 snapshots. |
| backend | `npm.cmd run test:e2e` | Exit 0. 3 suites passed, 43 tests passed, 0 snapshots. Built Nest API, disposable databases, migrations/seed, auth/tenancy, invitations, staff MFA and health. |

Backend checks ran serially because build, test and test:e2e regenerate the same output. The test harness creates and removes its own databases on loopback PostgreSQL. No seed or migration was applied by this audit to the operator's application database.

## Ran and failed at the baseline

| Directory | Command | Observed result |
|---|---|---|
| frontend | `node node_modules/eslint/bin/eslint.js . -f json -o "$env:TEMP/tpr-v3-audit-front-lint.json"` | Exit 1, 35 errors and 25 warnings. Unescaped JSX text, explicit any, CommonJS require, internal home anchor, unused card/data and native image warnings. |
| frontend | `npm.cmd run build` | Exit 1. Under an empty local `NEXT_FONT_GOOGLE_MOCKED_RESPONSES` fixture, Turbopack reported three “url not found” font-resolution errors: Inter, Playfair Display and JetBrains Mono. This tests an unavailable font service intentionally. No online build was attempted. |
| frontend and backend | First sandboxed `npm.cmd ci --offline --no-audit --no-fund` | Both exited 1, spawn EPERM. Retried the same offline commands with approved subprocess access; both passed. |
| repository | First sandboxed `docker image inspect postgres:17-alpine` | Exit 1, Docker Desktop named-pipe access denied. Approved local retry returned the cached image ID and Compose started it without pulling. |

## Could not run or outside this run

- There was no frontend automated test script or suite to run at the baseline.
- A Redis/BullMQ scheduling check needs a queue, worker entry point and release model. All three are absent. Frontend Reader, Client and Admin acceptance journeys also lack runtime implementations.
- No remote CI, deployment, production/staging cookie test, provider delivery, network advisory lookup, accessibility certification or load/backup rehearsal was performed. See [the requirement matrix](AUDIT.md) for associated gates.

## Ran and passed after the frontend repairs

Baseline fix commit `bfb6fb6` removes the reported lint errors and warnings without disabling rules. It uses typed card inputs, removes the inactive card example, escapes JSX text without changing the rendered wording, uses Next image/link components, and bundles the three existing font families. The converter keeps its existing input/output behavior. The backend source, manifest and schema are unchanged from the tested baseline.

| Directory | Command | Observed result |
|---|---|---|
| frontend | `npm.cmd install --save-exact --no-audit --no-fund --offline=false --registry=https://registry.npmjs.org @fontsource-variable/inter @fontsource-variable/playfair-display @fontsource-variable/jetbrains-mono` | Exit 0. Added three font packages at 5.3.1. |
| frontend | `npm.cmd install --save-dev --save-exact --no-audit --no-fund --offline=false --registry=https://registry.npmjs.org @playwright/test@1.63.0` | Exit 0. Added three test-runner packages matching the cached browser. These two npm installations were the external package operations. |
| frontend | `npm.cmd ci --offline --no-audit --no-fund` | Exit 0. Intermediate font-only lock installed 357 packages. Final lock installed 360. |
| frontend | `npm.cmd run lint` | Exit 0, 0 errors and 0 warnings, including the smoke suite. |
| frontend | `npm.cmd run typecheck` | Exit 0, no diagnostics. |
| frontend | `npm.cmd run build` | Exit 0, Next 16.4.5 Turbopack; 17/17 static entries, including framework entries. All 14 authored public pages appear. Telemetry disabled, outbound HTTP(S) proxy set to loopback port 9; no Google font fixture needed. |
| frontend | `npm.cmd run test:smoke` | Exit 0. 28 passed in 14.0 seconds with two workers. Each authored page returned 200 with a visible heading/footer and no captured page exception at desktop and mobile sizes. The homepage loaded all three bundled fonts including a Māori text sample. |
| backend | `node test/scan-secrets.cjs` | Exit 0. 198 tracked or non-ignored text files scanned, 0 credential-like literal findings. |
| repository | `git diff --cached --check` | Exit 0 before committing the baseline fixes. The starting-tree inventory was compared programmatically with `git ls-tree -r --name-only b3167b3`: 205/205 paths matched. |
| backend | `docker compose -p tpr_phase2b stop postgres` | Exit 0. Restored the container's original stopped state; kept its volume. |

**Limits of the browser check.** The two projects use Chromium with different viewport/device settings, not physical devices or multiple browser engines. They cover anonymous rendering and local fonts. Legacy externally hosted photos are intercepted before network access. A regular browser can still request those photos. Parsing the production HTML for all 14 authored routes found 114 bare-hash links, 99 additional same-page fragment links without a matching ID, and zero anchors to `/article` or a release detail slug. This is an observed product gap even though the pages render. Redis, scheduling, Reader bookmarks and release workflow tests still have no implementation to exercise.

## Run the current checkout locally

These are PowerShell commands for the existing applications. This audit exercised migrations and seeding on disposable databases. The setup commands below target the operator's local development database when run manually.

1. From the repository root, install each lockfile. Node 24.18.0 and npm 11.16.0 were used. This machine has the packages, Chromium revision for Playwright 1.63.0, and PostgreSQL image cached. On another machine, a missing npm cache requires the permitted npm install; a missing browser or database image needs a separately authorised download.

   ```powershell
   $env:NEXT_TELEMETRY_DISABLED = '1'
   $env:CHECKPOINT_DISABLE = '1'
   Push-Location frontend
   npm.cmd ci --offline --no-audit --no-fund
   Pop-Location
   Push-Location backend
   npm.cmd ci --offline --no-audit --no-fund
   ```

2. From `backend/`, preserve an existing ignored local `.env`. For a **fresh** development DB/volume only, the following creates a local file from the example using disposable random values. It never prints the values or overwrites an existing file. An existing volume requires its matching local password.

   ```powershell
   if (!(Test-Path -LiteralPath '.env')) {
     node -e "const fs=require('node:fs'),{randomBytes}=require('node:crypto'); const value=n=>randomBytes(n).toString('base64url'); const env=fs.readFileSync('.env.example','utf8').replaceAll('replace_with_local_only_password',value(24)).replace('replace_with_random_local_secret',value(48)).replace('replace_with_independent_random_32_byte_base64url_key',value(32)); fs.writeFileSync('.env',env,{flag:'wx'})"
   }
   docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres
   npm.cmd run build
   npm.cmd run db:migrate:deploy
   npm.cmd run db:seed
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd test
   npm.cmd run test:e2e
   npm.cmd run start:prod
   ```

   Keep `NODE_ENV=development` and `MAIL_TRANSPORT=test` in the local configuration. `start:prod` here starts compiled JavaScript. Inspect liveness and readiness at `http://127.0.0.1:3100/health` and `/health/ready`. Auth mail currently lives only in the in-process test mailbox; automated tests can consume verification links. An operator outbox or browser login panel is future work.

3. In a second PowerShell window, from the repository root:

   ```powershell
   Set-Location frontend
   $env:NEXT_TELEMETRY_DISABLED = '1'
   npm.cmd run lint
   npm.cmd run typecheck
   npm.cmd run build
   npm.cmd run test:smoke
   npm.cmd run start -- --hostname 127.0.0.1 --port 3000
   ```

   The smoke runner starts and stops its own loopback production server on port 32179 and blocks requests to other origins. The last command serves the site at `http://127.0.0.1:3000`. There is no current worker command or Redis service. The [implementation plan](IMPLEMENTATION_PLAN.md) schedules those additions for approved work.

4. Stop foreground servers with Ctrl+C. From `backend/`, run `docker compose -p tpr_phase2b stop postgres` to retain data.

## Handoff

Steps 1 and 2 are complete. The [matrix](AUDIT.md), [decision register](DECISIONS.md) and [ordered work packages](IMPLEMENTATION_PLAN.md) are ready for review. Independent Phase 2 work can start after approval. Staff provisioning/recovery additionally needs the outstanding authority and evidence decisions. No feature phase has been started in this run.
