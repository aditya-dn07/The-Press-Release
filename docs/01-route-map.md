# Route map

**V3 route ownership.** The paths below are browser URLs. After the approved layout move their templates live in `frontend/`. Public/server-rendered and panel views obtain data from NestJS in `backend/`; the API owns sessions, permissions, health (`/health` on the API host) and writes. A same-origin proxy, if approved, only forwards traffic. The route count excludes API resources. [Proposed API contracts](17-api-conventions.md)

The left-hand paths are the 14 authored pages verified in the production build. Each uses a fixed path and prerenders statically. Actions preserve §15’s wording, including its distinct billing action. Requirements come from §§3–5, 7–9, 13 and the Website Flow. All changes in this map are proposed.

## Existing routes

| Current path | Current evidence | §15 action | Target behaviour and acceptance check |
|---|---|---|---|
| `/` | Static · local cards and section anchors | Keep and improve | Show newest published releases and staff picks from one release store. Provide search, working industry/region links, save actions and a Submit Release entry that returns the user to client onboarding or drafting. Check every card opens its own article. |
| `/press-releases` | Static · nine fixtures, inert pagination | Repair and connect | Query published records newest first, with stable pagination, sorting and composable keyword, industry, place and date filters in the URL. Check shared searches, empty, invalid and error states. |
| `/featured` | Static · same nine records | Repair | Use an authorised staff selection over published records. Unfeaturing removes the item here while retaining it in the archive. |
| `/industries` | Static · 20 labels link to `#` | Repair and expand | Link stable industry URLs to a managed taxonomy with metadata, matching published releases and reader follow controls. |
| `/locations` | Static · 20 labels link to `#` | Repair and expand | Model approved country, region and city relationships, link to shareable filtered lists and support follows. Test duplicate place names and empty areas. |
| `/article` | Static · one sample story | Replace with dynamic route | Resolve each canonical slug to its published version. Include headline, summary, date, byline/company, place, media, body, categories, related releases, share/save and newsroom. Agree a redirect only if a real successor exists for the sample URL. |
| `/how-it-works` | Static · illustrated workflow and syndication copy | Keep and update | Describe drafting, review, correction, approval, timing and owned-site publication. Link to active onboarding and editorial policy. |
| `/why-us` | Static · marketing copy | Keep and update | Substantiate NZ service differentiators and remove unsupported outcome claims before release. |
| `/pricing` | Static · fixed offers and fragment CTAs | Connect to billing | Show only approved NZD packages, GST presentation and entitlements. Defer checkout through Phase 7 approval. Check the displayed entitlement matches what the server grants. |
| `/contact` | Static · submission prevented | Repair | Validate and deliver through a backend, capture approved consent, handle failures/retry and display success after confirmed acceptance. Provide the complaints/reporting entry point. |
| `/faqs` | Static · client-side accordion | Keep and update | Use approved answers on accounts, workflow, timing, billing and distribution. Verify expandable answers work with keyboard and that no unsupported promises remain. |
| `/editorial-guidelines` | Static · policy text | Keep and formalise | Publish the approved policy version used in the staff review checklist, with correction/complaint guidance. |
| `/terms` | Static · template terms | Legal review | Obtain reviewed terms covering users, publication/withdrawal, media rights, approved billing and actual delivery scope before launch. |
| `/privacy` | Static · template notice | Legal review | Review data collection, purposes, private reader records, consent, retention, access/export/deletion, analytics and actual processors against the implemented flows. |

## New routes and access

§15 suggests the login/register and reader URLs below. Other URL spellings illustrate required capabilities and need Phase 1 sign-off. Protected layouts provide navigation. Each server read and mutation must also enforce user, organisation, role and object scope.

| Proposed path(s) | Access | Purpose and check |
|---|---|---|
| `/login`, `/register` | Public entry | One identity, email verification, recovery and logout. Retain a safe in-site return path and the intended save across sign-in or registration. |
| `/reader` | Reader, including activated clients | Show own dashboard, simple interest feed and entry points to saved items, follows, preferences, profile and Become a Publisher. |
| `/reader/saved` | Reader | Read session-owned bookmarks across devices. Unsave persists. Safely handle articles removed since saving. |
| `/reader/following` | Reader | Manage unique company, industry and location follows. |
| `/reader/preferences` | Reader | Save interests and alert cadence. Newsletter opt-in and withdrawal are independent controls. |
| `/reader/profile` | Reader | Manage name, verified email, agreed optional fields, privacy, sessions, data access/export and deletion. |
| `/press-releases/[slug]` | Public for published version | Stable article detail and canonical metadata. Unknown, unreleased and withdrawn bodies cannot be retrieved by guessing a URL. |
| `/companies/[slug]` | Public for active newsroom | Logo, public profile and links, newest published company releases and follow action. Exclude private contacts and drafts. |
| `/industries/[slug]`, `/locations/[...place]` | Public | Stable taxonomy pages, place hierarchy, metadata, follow controls and published-only results. |
| `/press-releases?q=…` | Public | Search entry may reuse the existing archive with query parameters. Include title, body, company and tags. A separate search path is optional. |
| `/contact` with reporting intent | Public | Support and complaints/reporting flow. Phase 1 may choose a dedicated complaints URL. Optional owned RSS and newsletter opt-in require a later enabled channel. |
| `/client`, `/client/organisation`, `/client/settings` | Shared login, organisation membership | Create/join/verify organisation during activation. Show status dashboard and approved team, reusable contacts and newsroom controls scoped to that organisation. |
| `/client/releases`, `/client/releases/new`, `/client/releases/[id]` | Owner or authorised contributor | List, draft, upload, save, version, preview, submit, receive feedback and track status. Secure preview access is independently authorised. |
| `/client/reports/[id]`, later `/client/billing` | Entitled organisation member | Owned publication receipt, later exports, invoices and ledger. Verify organisation access on direct requests. |
| `/admin`, `/admin/reviews`, `/admin/reviews/[id]` | Named MFA staff, assigned permissions | Queue, assignment, version comparison, decisions and audit history. Client/reader sessions cannot enter. |
| `/admin/publications`, `/admin/readers`, `/admin/organisations`, `/admin/settings` | Named MFA staff, permission per operation | Scheduling, withdrawal, curation, reader and company management, taxonomy, roles and audit. Finance/support get only explicitly approved functions. |

Separate the private submission ID from the public slug. The same release record supplies public discovery, private workflow and publication evidence. Store timestamps in UTC and render the NZ default as `Pacific/Auckland`.
