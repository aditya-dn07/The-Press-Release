# Phase 4 closure — local client workflows

12 December 2026. Source: V3 specification, Version 3.0, 7 December 2026, section 4 (PDF page 8). This closes the authorised Phase 4A/4B/4C implementation scope; it is not a launch approval or a claim that every broader specification requirement is complete. No editorial decision, publishing worker, billing or distribution workflow was added. Verification evidence and limitations are in [STATUS](STATUS.md), and the current 81-row matrix is in [AUDIT](AUDIT.md).

| Section 4 requirement | Delivered / evidence | Status and remaining work |
|---|---|---|
| Account access | Existing identity register/verify/login/logout/reset/session APIs and Reader screens; client layouts reuse them | Implemented for approved local scope; operational recovery/provider/legal launch review remains |
| Organisation profile | Same-user activation, Owner/Contributor membership, legal name/website/industry/region, verification request and existing Administrator decision domain; processed logo | Partial against full spec: no company address/business-document policy is invented; transfer/closure/support procedures remain open |
| Dashboard | Live status counts, verification banner, members and notifications | Implemented shell; later statuses have no operational workflow until Phases 5/6 |
| My releases | Tenant-scoped search/status filter/cursors, create/edit, duplicate, status/version history, Owner recall/delete | Partial: publication links/owned reports and editorial decisions await Phases 5/6 |
| Contact library | Private organisation contacts, one boilerplate, contact selection and immutable snapshots | Implemented; public contact exposure is deliberately absent and later requires per-release opt-in |
| Newsroom settings | Description, HTTPS website/social links, activation, locked-after-first-activation slug, Owner logo | Implemented local scope; staff moderation/takedown is later work |
| Notifications | In-app and escaped best-effort local mail for setup/team/submit/recall/resubmit | Partial: review/change/approval/schedule/publication events and queued delivery await Phases 5/6; share links send no messages |
| Step 1 Basics | Headline/summary, byline/location, optional Auckland advisory time; fixed en-NZ and press-release type | Implemented approved slice. Time is advisory, not scheduling; no invented language/type choices |
| Step 2 Story | One safe controlled body renderer, quotes/attribution, per-release boilerplate/contact, shared authoritative word count | Implemented; no raw HTML or AI drafting |
| Step 3 Media | Processed static JPEG/PNG/WebP inputs; private images, captions/alt/credit/rights, order/hero, HTTPS text-only video, quotas | Implemented approved slice; upload/embed/animated/remote-provider/scanner features intentionally excluded |
| Step 4 Classification | Existing NZ industry/region/city/topic tables and normalised tags, validated server-side | Partial against full wording: a separate intended-audience selector is not implemented; target audiences were not defined by approved scope |
| Step 5 Distribution | Read-only website/newsroom/RSS description | Implemented Stage 1 slice; no partner network, reach, delivery or commercial entitlement claim |
| Step 6 SEO and sharing | Slug lock, SEO title/description, own-image social selection/default hero, validated links; share-management panel | Partial against full wording: no separate social-preview-title field; social metadata uses existing title/SEO data. Public crawler routing remains a launch check |
| Step 7 Preview and submit | Authenticated and expiring read-only anonymous previews use the same ArticleContent/body renderer; explicit save/declarations; immutable submit/resubmit; Owner-only transitions | Implemented approved local slice; editorial review/queue is Phase 5 |
| Reliable saving | Explicit save, dirty-only autosave, saved/saving/failed feedback, retained local input, unsaved warning and optimistic revision conflicts shared with media | Implemented and regression-tested; no localStorage source of truth |
| Shared Reader identity | Activation preserves user ID, saves/follows/preferences/consent/sessions; one active organisation in this phase | Implemented; agencies/multiple organisations are deliberately deferred; Contributors may work on any own-organisation draft rather than assigned-only drafts |

Share previews use one new ReleaseShareLink model (migration 19), current working-copy data and current release/org eligibility on every request. Three-active cap and membership removal revocation are transactional. The capability is never a session or client-write credential. Page loads alone update lastAccessedAt at most once per database minute. No contact, boilerplate, internal notes, verification evidence or SEO/slug data enters the anonymous DTO. All 404 cases are generic; private URLs are excluded from discovery.

The Next entry server derives the network client from its socket and signs the internal identity; backend trust is limited to loopback. Share pages bypass Reader session fetching and have a minimal layout. Invalid capabilities are rejected before Next serialises an error page, preventing token echoes. Redaction covers both processes' output. This local, single-process arrangement is not verification of a production proxy/logging deployment.

## Remaining approval boundary

The consolidated [LAUNCH_GATES](LAUNCH_GATES.md) lists unresolved decisions and accountable reviewer roles. Rights/publisher/release/newsletter legal wording remains placeholder; Terms and Privacy were not rewritten. Retention, support/deletion, scanning/takedown, durable quotas, infrastructure/providers, operational ownership and commercial rules remain open. No purge job or live provider is present. Phase 5 requires a new owner approval.
