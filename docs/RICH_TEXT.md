# Shared rich text

## Publisher submission feedback

The publisher editor counts Story text and shows the exact number of words to add or remove beside the submission button. Leaving the final step clears the four declarations. The verified Owner can submit or resubmit after the draft is saved. A matching server response opens Releases with a one-time confirmation and a status link. A failed request leaves the editor open. Check Releases before retrying an uncertain submission.

## Baseline and data flow

Design recorded before implementation against 9e8df22. Story was nullable text in Release.body, stored as plain text or restricted Markdown. The 30,000 UTF-16 unit ceiling applies to a draft. Submission requires 50–800 Unicode words, excluding Markdown link destinations. Boilerplate is private and limited to 1,500 characters.

| Path | Reader or writer and contract |
|---|---|
| Publisher draft | frontend/src/components/ReleaseEditor.tsx, lib/releases.ts and lib/client-release-server.ts load the saved DTO, patch text after 1.8 seconds or on explicit save, and handle stale revisions. The final step used a word count and a link to the saved preview. |
| Client API | backend/src/releases/release.controller.ts, contracts.ts, format.ts and release.service.ts handle validation, DTOs, creation, patch, duplicate, history, submission, recall and resubmission. Submission copies body into ReleaseVersion.snapshot.content.body and media into immutable version records. |
| Organisation | ClientPanel on publisher contacts, client.controller and client.service write the boilerplate inherited by new drafts. A release can carry its own copy. Contact details and boilerplate stay private. |
| Preview | Publisher releases/[id]/preview and versions/[number], lib/client-media, ReleaseMedia, shares/share.service, lib/share-types, server.mjs and preview/[token] use working or submitted content with separately scoped media. |
| Staff | AdminArticle, editorial/publisher-admin.service, admin/releases/[id], ReviewActions and editorial.service read and compare versions. Administrators already have a separate audited correction flow with a reason and a new snapshot on submitted or live content. The queue review action previously supported reasons and staff-only notes. |
| Publication | publishing/publication.service selects the approved version under lock and projects its body onto Release. The worker uses the same path for scheduled publication. |
| Discovery | public/query.ts searches the PostgreSQL text projection. public/discovery.service.ts returns detail and card data. public/media.service.ts selects eligible published media. lib/public-api.ts loads the results. |
| Public rendering | components/ArticleContent.tsx used format.renderBody for legacy text in public, preview, history, staff and local sample pages. press-releases/[slug] builds social metadata and NewsArticle. Print uses the same page. Sample fixtures and backend seed scripts remain legacy inputs. |
| XML | lib/feeds.ts builds root and taxonomy RSS from cards with summary, SEO or title. Sitemap needs visible canonical URLs only. No content field is needed for sitemap. |
| Other text stores | ContentDesk, PublishedCopy, AdminPanel, editorial/content, admin.service and discovery.controller read page and FAQ data in EditorialDocument and immutable revisions. Guidelines also have a direct plain-text route. Taxonomy.tsx, editorial/taxonomy and Archive use the five term descriptions. |

## Library and delivery

Use ProseMirror directly with one schema factory. The MIT modules are model 1.25.13, state 1.4.4, view 1.44.4, commands 1.7.2, history 1.5.3, keymap 1.2.3, schema-list 1.6.1, tables 1.8.5 and transform 1.13.0. An inert HTML template handles pasted fragments. The initial dry run included parse5, which was removed because its entities dependency is BSD-licensed. All twelve installed additions are MIT. Registry metadata was checked individually. No Pro, paid, hosted, analytics or collaboration extension is used. See the [table module](https://github.com/ProseMirror/prosemirror-tables).

The npm.cmd frontend-only dry run resolved 14 packages on Node 24.18.0. The nine final direct tarballs total about 2.7 MiB unpacked including sources and declarations. The production bundle measurement below excludes CSS and already shared modules. Use a client wrapper with next/dynamic and ssr disabled per the bundled Next lazy-loading guide. Mount EditorView only after the DOM exists, destroy it on unmount and keep the document stable across save acknowledgements. Public reads have no editor dependency.

## Contract and trust boundary

- Version 0 is the existing string. Version 1 carries a ProseMirror document and a contentFormat discriminator. Add nullable JSONB alongside existing text. The text column remains a server-derived projection. Use the same envelope inside CMS copy, FAQ answers and snapshots. Explicit rich edits upgrade only the working field. No backfill or change to a historical version. Convert legacy Markdown headings, lists, marks, quotes and links on opening Story. Other historical text stays literal.
- One pure backend module rebuilds the document from an allow-list, derives plain text, and renders escaped semantic HTML. Nest checks every rich write independently of client behaviour. Reject raw HTML as a document, unsupported nodes, attributes, unsafe schemes and unsupported profile operations. Pasted HTML is parsed without a live DOM or resource loading. Only text, structure and selected marks survive. No HTML, arbitrary style or source URL is saved. Fail closed on invalid stored documents.
- Profiles are story (all controls), page (full controls with images from the administrator library), and light (paragraphs, bold, italic, links and lists). Limit tables to 20 rows by 10 columns with a rectangular grid, no spanning, optional first-row column headers. Bound nesting, node count and serialized payload. Permit HTTPS without credentials, mailto and tel links with fixed rel values noopener noreferrer nofollow ugc.
- Image nodes reference an opaque media identifier only. Validate current release and organisation attachment, processing, rights and alt text in the transaction. Resolve descriptive fields and URLs through the corresponding view's permitted media. Keep the existing external text-only video link. A duplicate drops all image placements under the existing no-image-copy decision. Keep private fields out of shares, XML and discovery.
- Approval remains bound to an immutable version. Use option 1 in review. Attach a quoted passage and replacement to the version-bound request for changes. The publisher can apply the suggestion in their editable working copy and resubmit. Disallow ambiguous or stale quotes. The existing separate administrator correction path must preserve rich data, attribution and audit history. Never grant a reviewer direct write authority.
- Keep CMS revision checks and legal/pricing gates, existing session and organisation checks, and server-authoritative Owner submission. Test all profiles, paste cleanup, media isolation, stale writes, public rendering, version consistency, keyboard operation and mobile layout on disposable local fixtures only.

## Implementation and limits

The pure policy and HTML renderer live in `backend/src/releases/format.ts`. Nest's `rich-input.ts` adapts that policy to Zod, verifies media against the scoped transaction and supplies projections. Next imports the pure module directly. RichCopy is the HTML boundary, including in ArticleContent and CMS preview. RichTextEditor dynamically loads RichCanvas, which owns exactly one ProseMirror view per field. Public pages use the renderer without loading ProseMirror. The additional MIT dependencies in the frontend lockfile are orderedmap 2.1.1, rope-sequence 1.3.4 and w3c-keyname 2.2.8. The backend dependency graph is unchanged.

Migration `202612170025_rich_text` adds columns only. Old Release rows default to contentFormat 0. No UPDATE, seed change, history rewrite or data conversion job is required. A field's first rich edit writes `{contentFormat:1,doc:{type:"doc",content:[...]}}`. Never send HTML. Release.bodyRich and Release.boilerplateRich travel with the submitted content and boilerplate. Organisation.boilerplateRich is the default for newly created drafts. The term models store descriptionRich. CMS bodyRich and FAQ answerRich live inside the existing page JSON. Direct guidelines use EditorialDocument.rich and EditorialDocumentRevision.rich. New ReviewRecord.suggestion is optional and version-bound.

| Profile | Where to use it | Text limit |
|---|---|---|
| story | Publisher Story and administrator article corrections | 30,000 characters, 50–800 words at submission |
| page | Content pages and individual FAQ answers | 30,000 for page body, 20,000 for guidelines and 2,500 per answer |
| light | Organisation and release boilerplate, industry, category, city, region and tag descriptions | 1,500 for boilerplate and 1,000 for descriptions |

The text fields retain existing JavaScript length semantics. Counts use Unicode letters and numbers including internal apostrophes and hyphens. Words split across text marks remain whole. Blocks and cells supply delimiters. Link targets, image metadata and markup do not contribute words. Reading time uses 220 words per minute. A long sentence hint appears above 30 words and an outline prompt appears above 180 words without headings. These are hints only.

Each normalised field allows 80,000 UTF-8 bytes, 3,000 nodes and depth 12. CMS also caps the combined serialised copy at 90,000 UTF-16 units. The existing API request limit also applies to the whole request. Tables are rectangular with 1–20 rows, 1–10 columns, paragraph cells, optional first-row column headings and no spans. Only a top-level Story block can reference a processed release image. Place each image once. Remove its placement before detaching the asset or clearing its alternative text. The release gallery omits already placed images. Captions and credits come from scoped media, with frozen values for submitted versions.

New reads include `GET /public/feed` for the existing paginated XML generators and `GET /admin/articles/:id/media/:assetId/hero` for the administrator correction screen. The latter checks article management permission, conflicts of interest, attachment and organisation and returns private, non-cacheable bytes. The public feed uses the normal visible-release query and public media. RSS includes a short description plus XML-escaped semantic HTML in content:encoded. Metadata, NewsArticle.articleBody, search and summary suggestions use text. The sitemap continues to list public canonical URLs only.

## Review and operation

“Reviewer” is the assigned Editor or Administrator under the existing permission matrix. An assigned reviewer may include one quoted edit of up to 500 characters with a request for changes. The passage must be unique and contained in one contiguous text run in the exact submitted version. A publisher can apply it on Story, change it further or leave it unapplied. The change uses the normal draft save and only an Owner can resubmit. Compare versions highlights changed blocks side by side. Existing administrator corrections remain a separate explicitly attributed, reason-required action with audit and a new version for submitted or published content.

Use Ctrl on Windows or Command on Mac. B, I, U, Shift+X, E and K control marks and links. Alt+2 through Alt+4 select headings with the same modifier. Alt+0 returns to paragraph. Shift+7, Shift+8 and Shift+9 with the modifier create ordered and unordered lists and quotes. Use Tab and Shift+Tab in a table or nested list. Alt+F10 moves to the toolbar, arrows navigate, Escape returns to the document. Paste plain text opens a separate unformatted input. The link dialog can replace or remove an existing link.

## PowerShell verification and hand tests

Use Node 24.18.0, Docker Desktop and the locally installed Playwright Chromium. Start at the repository root. Restore each lockfile independently on a fresh checkout. The fixture harness runs migrations and seeds its own loopback test database, builds its own local identity and media fixtures, and closes them when it exits. Leave port 32179 free. No connection to the operator database, migration reset or manual seed is needed.

```powershell
node --version
npm.cmd --prefix backend ci --no-audit --no-fund
npm.cmd --prefix frontend ci --no-audit --no-fund
Push-Location backend
docker compose -p tpr_phase2b up -d --wait --pull never --no-build postgres redis
Pop-Location
npm.cmd --prefix backend run build
npm.cmd --prefix frontend run build
```

For an interactive walkthrough run one command at a time. Playwright Inspector pauses the browser. Step past account creation or login, then inspect controls with the signed-in test user. Use Resume for the scripted assertions. If you change the fixture by hand, restart the command for a fresh automated check.

1. Inspect the publisher and reviewer journey on desktop or at 360px.

```powershell
npm.cmd --prefix frontend run test:smoke -- rich-text.spec.ts --project=desktop --debug
npm.cmd --prefix frontend run test:smoke -- rich-text.spec.ts --project=mobile --debug
```

On `/publisher/releases/[slug]/edit`, open Media, upload an owned image, confirm rights and save its alternative text. On Story try keyboard emphasis, H2–H4, lists, the link dialog and an image. Insert a table, use Tab, toggle its header and try adding and deleting a row or column. Wait for Saved, refresh, then compare Preview and submit with the saved preview and a share link. Submit 50–800 words as the verified Owner. Visit `/admin/releases/[slug]`, assign the review, choose Request changes, enter a unique quote, replacement and reason. Apply it back on Story, save and resubmit. Compare both versions, check the review checklist, approve and publish. Check the article at `/press-releases/[slug]`, print preview, `/feed.xml` and a matching `/industries/[slug]/feed.xml`. The original publisher version remains available at `/publisher/releases/[slug]/versions/1`.

2. Inspect the light profile at `/publisher/contacts`. Save an organisation boilerplate with emphasis, a list and a link. Create a new draft and check its private copy on Story. Contributors can use both editors. Submit remains an Owner action. Check for the absence of boilerplate in share previews and public articles.

```powershell
npm.cmd --prefix frontend run test:smoke -- releases.spec.ts --project=desktop --grep "Owner and Contributor draft lifecycle" --debug
```

3. Inspect `/admin/pages?page=faqs`. Edit Page content, add a list, link and a formatted answer. Save the draft, inspect the unchanged public copy, preview, publish and compare `/faqs`. The same page editor covers How it works, Why us, guidelines, Terms, Privacy and Pricing. Legal and pricing publication still depends on the owner's existing configuration. Test a stale save from a second tab.

```powershell
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "owner previews" --debug
```

4. At `/admin/taxonomy` create an industry with a bold description, open Details & merge and check the saved value. Inspect its public archive. Compare with the fuller toolbar on `/admin/guidelines`. Check administrator-only corrections separately at `/admin/articles/[slug]`.

```powershell
npm.cmd --prefix frontend run test:smoke -- account-admin.spec.ts --project=desktop --grep "Administrator creates" --debug
npm.cmd --prefix frontend run test:smoke -- publisher-admin.spec.ts --project=desktop --debug
```

5. Run the full suites sequentially. Backend tests rebuild dist and should finish before starting the browser run.

```powershell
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

## Evidence and remaining decisions

The measured production chunk containing ProseMirror and RichCanvas was 258,059 bytes, 80,473 bytes gzip using Node zlib. This is a build-specific JavaScript chunk measurement. The shared policy and CSS are separate. No paid extension, external embed, media-provider fetch or new public permission is required.

Backend unit tests passed 195/195 across 23 suites. Backend integration tests passed 179/179 across 22 suites. The 30-case corpus in `backend/test/rich-payloads.cjs` runs against all three profiles and eight HTTP inputs. Those are release body, release boilerplate, organisation default, CMS page, FAQ answer, term description, direct guidelines and administrator article corrections. The HTTP checks require rejection even when a client also supplies a valid string. Other tests cover stale revisions, server-derived 49/50/801-word boundaries, Contributor versus Owner access, review permissions, CMS publication, image ownership across releases and organisations, detachment protection, duplicate image removal and submission immutability.

No new owner decision blocks this scope. The administrator media extension below defines the CMS rules. Legal and pricing publication remain subject to the existing gates. The editor has no arbitrary HTML source mode or external image input. The browser checks use Chromium, synthetic Word-style clipboard HTML and automated axe checks. Native screen-reader sessions and physical mobile devices remain untested.

The unfiltered local production-build run passed 152/152 Chromium checks in 112 batches with no skips or retries. Each project passed 76 checks. Both applications passed lint, typecheck and build. The new rich-text tests exercise clipboard cleaning, keyboard shortcuts, link rejection, table controls, image placement, autosave, all previews, suggestion acceptance, side-by-side comparison, approval, publication, image decoding, RSS, JSON-LD, print width, dark contrast, axe scans and hydration errors. The two CMS runs check linked lists through draft, preview and publication. The taxonomy run verifies persistence of emphasis. Existing failure and conflict tests passed on desktop and mobile.

The editor screenshots show the original “Regional research” heading and the public screenshots show “Regional findings” after the reviewer suggestion. Both use a synthetic solid-blue upload with a caption and credit. At 360px the toolbar wraps and the table scrolls independently. At 1280px the compact toolbar fits on one line. The test captures the content regions with sticky page chrome hidden for the screenshot only.

## Administrator media library extension

This extension enables top-level image blocks in the page profile, including FAQ answers and direct guidelines. Only content administrators can manage the shared collection. CMS references carry a distinct opaque prefix and cannot be exchanged with publisher image IDs. The light profile still has no images.

Use the same multipart parser, upload budget, signature and dimension checks, Sharp decoder, metadata stripping and WebP encoder as publisher uploads. Keep only the thumbnail and hero variants in dedicated, quota-limited PostgreSQL columns for durability across hosted filesystem replacements. No original file, filesystem path or external URL is retained. Count actual processed bytes. Use the existing 100 assets and 200 MiB as shared site limits, the existing 30 uploads/hour/user and the six-image limit per CMS copy. Require rights and alt at upload and enforce content-management permission under lock on changes.

Freeze alt text, caption and credit on each saved revision. The library can change without altering live pages. Public delivery is limited to the hero of an image referenced by at least one current published revision passing its legal or pricing gate. Draft and historical references retain the image privately and block deletion. The shared image route rechecks visibility before returning bytes or a conditional response. No purge job, new external storage account or publisher quota changes.

### Working with page images

Open **Content → Media library** at `/admin/media` as an Administrator. Upload a static JPEG, PNG or WebP of at least 600 × 315 pixels. The normal application ceiling is 5 MiB and may be reduced by configuration or the hosting proxy. Provide meaningful alt text (1–250 characters), optional caption (200) and credit (100). Confirm that the website can use the image. The server records the declaration, version, actor and acceptance time. It rejects unknown fields, including organisation selection. Original metadata, names and originals do not enter the library.

Search by alt text, caption or credit. Filter for unused, private or published images. Follow links to current pages and drafts. Editing details changes the defaults for the next page save. Saved copies retain their metadata. Remove an unused image by typing DELETE in the confirmation dialog. An image held by any saved revision counts towards storage and cannot be deleted. There is no automatic expiry. Retention beyond the editorial record and any future pruning policy require owner review.

1. Visit `/admin/pages` and choose How it works, Why us, FAQs, Editorial Guidelines, Terms, Privacy or Pricing. Focus the page body or an FAQ answer. Press **Image** in the formatting toolbar and choose an image or upload one in place.
2. Save a draft and reopen it. Preview the caption, credit and alternative text. A never-published image has no public response until publication. The existing legal and price gates also apply to public image delivery.
3. Publish a permitted page. Inspect the public page and its WebP request. Edit the library metadata and compare the current public copy with a fresh preview. Republish to adopt the change. Publishing a copy without the image revokes access once the last live use is gone. The separate `/admin/guidelines` shortcut still publishes immediately.
4. Run the isolated journeys below from PowerShell after starting the existing local test services. Both use disposable credentials and a generated image.

```powershell
npm.cmd --prefix backend run build
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=desktop --grep "CMS media" --debug
npm.cmd --prefix frontend run test:smoke -- owner-login.spec.ts --project=mobile --grep "CMS media" --debug
```

### API and storage

Migration `202612170026_cms_media` creates `CmsAsset` and `CmsPlacement` with restrictive foreign keys. Existing text, release assets, page documents and historical revisions need no changes. The image node contains just a `cms_` reference. Each save with images includes the observed `imageRevisions` map beside the document. Missing or outdated revision numbers conflict before commit. The server joins metadata from the library and records placements atomically under the document write lock. A reference may occur once per rich field. Reuse across fields still counts towards the page limit.

| API | Behaviour |
| --- | --- |
| GET /admin/media | Administrator collection, current uses, defaults, limits, usage and rights wording |
| POST /admin/media | One multipart file, rights=true, altText and optional caption and credit |
| GET /admin/media/:ref/:variant | Private no-store thumbnail or hero for authorised CMS staff |
| PATCH /admin/media/:ref | Replace metadata with the expected revision |
| DELETE /admin/media/:ref | Remove an unused asset with the expected revision |
| GET /public/media/:ref/hero | Existing delivery endpoint with a current-publication check for CMS assets |

The browser uses the existing same-origin `/api` proxy. Mutations use the existing session, CSRF and Origin controls and write audit events. The content permission is checked again in the locked write transaction. Release uploads and CMS uploads share the per-user upload budget. CMS storage has its own site-wide counters. A hosted backing store must allow room for processed bytes, Postgres overhead and retained revisions. Review the site-wide rights text and the inherited media policy defaults with the owner before general launch.

### Media verification on 17 December 2026

Both projects passed lint, typecheck and production build. Backend tests passed 199/199 unit and 181/181 integration. The unfiltered Playwright run passed 154/154 across 114 batches, including both CMS media journeys. The 360px and 1280px journeys upload with the rights checkbox, edit defaults, search and filter, upload from the editor, insert a page image, reload the draft, preview, publish, decode the public image, check the saved caption and delete an unused image. The same journeys check the remaining CMS editors, locked publication controls and the direct guidelines toolbar. The private/public tests cover stale metadata, cross-role access, publisher IDs, hidden guidelines data, 404 before publication, conditional requests and 404 after removal of the last live reference.

### Closing nested dialogs and restoring a built-in page

In the CMS picker, Escape closes the upload form first and returns keyboard focus to **Upload image**. The next Escape closes the picker. React stops the nested cancel event and closes the native dialog while it is still mounted.

How it works, Why us and FAQs can revert to the built-in public layout with **Restore original site copy**. Type RESTORE in the confirmation dialog. This republishes immediately. Only a content administrator can use this action. It is unavailable for settings, guidelines, legal pages and pricing. A separate saved draft blocks restoration. Reload or resolve unsaved edits before proceeding.

The existing PATCH endpoint at `/admin/pages/:key` accepts a separate strict restore request containing `revision`, `published`, `publish: true` and `restoreOriginal: true`. The server compares both revision numbers and verifies that the current draft matches the published body under the document lock. It writes a new draft and a new published revision containing JSON null, with no image placements. The existing public renderer then selects the built-in layout. The audit action is `content_original_restored`. Earlier revisions, editorial attribution and image details are preserved, and their public image access is re-evaluated. There is no new migration.

To verify locally, run both focused media journeys above. The tests dismiss the inner dialog by keyboard, publish an illustrated FAQ, restore the built-in version and verify the original FAQ, historic image and public 404. The editorial integration suite also covers stale versions, mismatched drafts, protected page types, role enforcement and audit attribution.

### Writing after tables and choosing an article card image

The shared full editor inserts a trailing paragraph after a table at the end of a document. Inside a table, choose **Paragraph after table** or press Ctrl+Enter (Command+Enter on Mac). Tab leaves the last cell and Enter at its end does the same. An existing paragraph with text stays intact. An empty trailing paragraph is for editing only. The existing server normalisation trims it, and the same controls work on a reopened table.

On a publisher draft, open **Basics → Featured image**. **Add featured image** opens Media, where the release upload still requires rights and a saved alt description for submission. Pick an uploaded image from **Card image** or use its featured radio button in Media. The first upload is the default. The existing revision-checked hero selection supplies the thumbnail to public cards and the full image to the article. An inline reference to the same image avoids repeating it in the article. This choice is independent of homepage curation.

The publisher sees a submission shortcut and missing fields in **Preview and submit**. Saving and autosaving leave the draft with the publisher. Only a verified organisation’s Owner can confirm all four declarations and submit or resubmit. Administrators can follow **Review queue → View drafts awaiting submission** to find unsubmitted drafts, using the existing administrator article permission. The shortcut preserves the search term. It gives no review or approval rights on drafts. The submission list reloads on focus and has a manual refresh.

Admin article previews use the same story, hero, gallery and video link components as public releases. Unpublished images still use permission-checked staff URLs. The editor and administration surfaces use light backgrounds even when the OS prefers dark colours. Private boilerplate is marked separately.

For a focused local check after building both apps, run each of these commands in PowerShell from the repository root. Each journey uses an isolated disposable database.

```powershell
foreach ($viewport in 'desktop','mobile') {
    npm.cmd --prefix frontend run test:smoke -- rich-text.spec.ts --project=$viewport
    npm.cmd --prefix frontend run test:smoke -- publisher-admin.spec.ts --project=$viewport --grep "drafts awaiting submission"
}
```
