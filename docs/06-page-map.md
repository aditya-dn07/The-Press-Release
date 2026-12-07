# Proposed page map

**V3 route ownership.** The paths below are browser URLs. After the approved layout move their templates live in `frontend/`. Public/server-rendered and panel views obtain data from NestJS in `backend/`; the API owns sessions, permissions, health (`/health` on the API host) and writes. A same-origin proxy, if approved, only forwards traffic. The route count excludes API resources. [Proposed API contracts](17-api-conventions.md)

Every path below is a UX target or an explicit retirement. The 14 current pages and their verified behaviour are recorded in [Phase 0](01-route-map.md). Data sources below describe planned records, never live integrations. One public site and three panels share identity, backend and database. One release and its revisions supply every view.

## Access and state key

G = Guest and all signed-in roles. R = Registered Reader, including client users acting as readers. O = Client Owner. C = Client Contributor, restricted to assigned organisation work. E = Editor/Reviewer. A = Administrator. E/A requires a named staff account and MFA. G* requires a valid private preview grant. Contributors may view their own organisation’s publication receipts; wider report permissions (C*) require approval. Client activation is reachable as a Reader before client permissions exist. Server checks must enforce every object/action grant.

Each route has a state set below. Values are in this order: **loading / empty / error / unauthorised / not found**. Public access never requires login to read a published article. A private object outside the session scope uses the same unavailable response as an unknown ID.

| Set | Required states |
|---|---|
| L | Results skeleton / no matching releases or no query / retry with filters intact / public / unknown path |
| T | Taxonomy or newsroom skeleton / valid target has no releases / retry / public / missing or inactive target |
| D | Article skeleton / related section may be empty / retry / public / unknown, private or withdrawn article unavailable |
| Z | No loading UI / no collection / resolution failure / no protected data / unavailable route if no mapping |
| P | Content skeleton if fetched / approved content unavailable / retry / public / missing document |
| F | Submitting / untouched form / field or delivery error with retry / guest entry, signed-in return as appropriate / invalid return target falls back safely |
| V | Checking challenge or grant / awaiting input / expired, invalid or retry / required challenge or grant missing / unknown or revoked link |
| I | Panel skeleton / first-use or zero records / retry preserving inputs / login on expiry, role denial otherwise / unavailable scoped resource |
| J | Revision skeleton / initial blank draft or no feedback / save conflict or load failure / login or denied action / missing or out-of-scope ID |

## Public

| Path | Access | Template | Proposed data source | Change from 01 | States |
|---|---|---|---|---|---|
| `/` | G | Front page | Published releases, curated features, NZ taxonomy | Keep home | L |
| `/press-releases` | G | Archive | Published releases and taxonomy | Repair archive | L |
| `/featured` | G | Featured list | Published releases with staff feature setting | Repair duplicate listing | L |
| `/industries` | G | Industry directory | Active industry taxonomy | Repair directory | L |
| `/industries/[slug]` | G | Industry listing | Industry and matching published releases | Realise proposed industry detail | T |
| `/locations` | G | Location directory | NZ country, region and city taxonomy | Repair directory | L |
| `/locations/[region]` | G | Region listing | NZ region and published releases | Refine /locations/[...place] | T |
| `/locations/[region]/[city]` | G | City listing | City within region, published releases | Refine /locations/[...place] | T |
| `/search` | G | Search results | Published title/body/company/tags plus taxonomy | Split keyword search from archive | L |
| `/press-releases/[slug]` | G | Article detail | Published approved revision, active organisation, related releases | Replace /article | D |
| `/article` | G | Legacy article resolution | Approved legacy mapping if one exists | Retire fixed sample | Z |
| `/newsroom/[slug]` | G | Company newsroom | Active public profile and its published releases | Rename proposed /companies/[slug] | T |
| `/how-it-works` | G | Publishing guide | Approved workflow copy | Keep and update | P |
| `/why-us` | G | Service overview | Owner-approved service facts | Keep and update | P |
| `/pricing` | G | Deferred route | Phase 7 scope decision | Defer billing route | Z |
| `/contact` | G | Support and complaints | Approved routing, enquiry delivery result | Repair contact and include reporting intent | F |
| `/faqs` | G | FAQ | Approved questions and answers | Keep and update | P |
| `/editorial-guidelines` | G | Editorial guide | Approved policy version | Keep and formalise | P |
| `/terms` | G | Terms | Approved terms version | Legal review | P |
| `/privacy` | G | Privacy notice | Approved privacy notice version | Legal review | P |

## Account

| Path | Access | Template | Proposed data source | Change from 01 | States |
|---|---|---|---|---|---|
| `/login` | G | Sign in | Shared identity and pending intent | Build proposed login | F |
| `/register` | G | Register | Shared identity and pending intent | Build proposed registration | F |
| `/account/verify` | G | Verify email | Time-limited verification challenge | Expand shared account entry | V |
| `/account/recover` | G | Recover account | Identity recovery challenge | Expand recovery entry | V |
| `/account/mfa` | E/A | Staff challenge | Named staff identity and second factor | Expand protected staff entry | V |

## Reader

| Path | Access | Template | Proposed data source | Change from 01 | States |
|---|---|---|---|---|---|
| `/reader` | R | Reader dashboard | Own saves, follows and preferences | Build proposed dashboard, defer feed | I |
| `/reader/saved` | R | Saved articles | Own bookmarks joined to visible articles | Build saved list | I |
| `/reader/following` | R | Following | Own company/industry/location follows | Build following | I |
| `/reader/preferences` | R | Preferences and privacy | Own interests, cadence and consent events | Build preferences with privacy entry | I |
| `/reader/profile` | R | Profile and account controls | Own identity, sessions and privacy requests | Build profile | I |
| `/client/activate` | R | Publisher onboarding | Current user, organisation membership request, verification status | Make activation entry explicit | I |

## Client

| Path | Access | Template | Proposed data source | Change from 01 | States |
|---|---|---|---|---|---|
| `/client` | O/C | Client dashboard | Membership-scoped releases, notifications, verification | Build proposed client panel | I |
| `/client/organisation` | O | Organisation | Own organisation, contacts, team and newsroom settings | Build organisation | I |
| `/client/settings` | O/C | Client settings | Scoped account and notification preferences | Build settings | I |
| `/client/releases` | O/C | My releases | Organisation releases within assignment | Build release library | I |
| `/client/releases/new` | O/C | New draft | Permitted organisation, current user | Build draft entry | I |
| `/client/releases/[id]` | O/C | Release workspace | Release status, revision and feedback | Build private release detail | J |
| `/client/releases/[id]/edit` | O/C | Seven-step editor | Permitted draft, revision, private media and taxonomy | Expand proposed submission editor | J |
| `/client/releases/[id]/preview` | O/C | Private preview | Authorised version and private media | Expand proposed preview | J |
| `/preview/[token]` | G* | Secure shared preview | Revocable version-scoped preview grant | Expand secure preview | V |
| `/client/notifications` | O/C | Client notifications | Recipient and organisation-scoped events | Expand dashboard alerts | I |
| `/client/reports/[id]` | O/C | Publication receipt | Owned-site publication record and authorised membership | Build reports as Phase 6 receipt | J |
| `/client/billing` | O | Deferred billing | Future Phase 7 finance records | Defer proposed billing | Z |

## Staff

| Path | Access | Template | Proposed data source | Change from 01 | States |
|---|---|---|---|---|---|
| `/admin` | E/A | Staff dashboard | Scoped workload and operational summaries | Build proposed staff panel | I |
| `/admin/reviews` | E/A | Review queue | Authorised submissions and assignments | Build proposed queue | I |
| `/admin/reviews/[id]` | E/A | Review workspace | Submitted snapshot, previous revision, checks and audit | Build proposed review detail | J |
| `/admin/publications` | A | Publication operations | Approved revisions, schedules, publication and featured flags | Build proposed operations | I |
| `/admin/readers` | A | Reader management | Aggregate reader counts and scoped account-status service | Build reader management | I |
| `/admin/organisations` | A | Organisation management | Organisation requests and verification decisions | Build company management | I |
| `/admin/settings` | A | Staff settings | Explicit role grants, taxonomy and editorial configuration | Build settings | I |
| `/admin/audit` | A | Audit history | Authorised operational events | Expand §5 audit access | I |

## URL and indexing contract

- Use lowercase stable slugs. Keep country on each location record, with NZ at launch. A city is scoped to its region. A known renamed slug redirects once to its current public canonical. Private revision IDs, access tokens and session data never enter canonical URLs.
- Article links from every listing resolve to one canonical, e.g. `/press-releases/harbour-survey`. Its newsroom canonical is `/newsroom/harbour-research`. The proposed `/companies/[slug]` never shipped according to Phase 0 and needs no blanket redirect. Index active public newsroom, taxonomy and published article pages only within their respective content types.
- Archive example: `/press-releases?industry=science&region=wellington&from=2026-11-01&to=2026-11-30&page=2`. Search example: `/search?q=harbour&industry=science&region=wellington&sort=newest`. Combine filters with AND and search title, body, company and tags. Interpret date boundaries in Pacific/Auckland and query UTC instants. Preserve parameters across pagination and back navigation. Reset page to 1 after a filter change.
- Omit empty/default parameters and tracking values from the normalised URL, order remaining keys consistently, and preserve page number if greater than one. Sort equal publish times by stable release ID. A lone industry/region filter with no query or extra constraints can resolve to its clean taxonomy canonical. Multiple filters and search use shareable, normalised, self-canonical URLs with proposed noindex. Keep distinct paginated archive pages self-canonical. An invalid filter explains how to clear it.
- The editor uses `?step=1` through `?step=7` on the existing draft. Step 7 and private preview show the same revision. Reading lists, history, personalised feed, checkout and Finance/Support navigation are deferred. A future Phase 8 export is separate from the Phase 6 receipt.
