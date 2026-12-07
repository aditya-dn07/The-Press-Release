# User stories and acceptance criteria

These are target acceptance tests for the Website Flow and specification §§3, 3A–3C, 4, 5, 8, 9 and 13. Test through the UI and server against persisted records. Use two readers, two organisations, named staff with distinct permissions and releases covering every status. All timestamps are stored in UTC. Default NZ display is `Pacific/Auckland`.

## Guest

| Story | Acceptance criteria |
|---|---|
| G1 · I can discover news without registering (§3). | Open home, archive, featured, an industry, a place and a company newsroom anonymously. Every release card opens its own published slug. Home and archive show the latest records, featured contains only staff-selected items, and each taxonomy/newsroom contains matching records only. |
| G2 · I can share and repeat a search (§§3, 13). | Match terms in title, body, company and tags. Combine keyword, industry, location and date, sort and paginate. Opening the copied URL in another browser restores the filters and results. Fixed data yields stable pages without missing/duplicate results. Invalid filter, empty result and backend error each produce a usable state. |
| G3 · I can read, share and find related coverage (§3). | A published slug shows its headline, summary, body, publication date, byline/company, place, media, categories, relevant related releases and share permalink. Verify the unique title, description, canonical and social metadata, and Article structured data where applicable. Newsroom links resolve to the active company. |
| G4 · I can use public pages on mobile and with a keyboard (§§3, 13). | Complete search → card → article → newsroom at mobile width and with keyboard alone. Check focus, accessible names, media alternatives and actionable error messages with assistive technology. Support, legal, editorial and complaints links resolve. Contact validation rejects invalid input and reports backend success/failure accurately. |
| G5 · I can start saving from a card or an article (§3B). | Read without a login. Press Save, sign in or register and verify email, and return to the intended article/action. Complete the save once. Cancelling sign-in leaves the article readable and creates no bookmark. Recheck publication if the article changes during sign-in. |

## Registered Reader

| Story | Acceptance criteria |
|---|---|
| R1 · I can access one persistent account (§§3A, 3C, 8, 13). | Register, verify email, sign in/out, recover access and manage sessions. A blocked account or expired session cannot perform private actions. The dashboard offers saved items, follows, preferences, profile and a simple feed reflecting selected interests. |
| R2 · My saves follow me across devices (§§3B–3C, 13). | On save, the server derives User ID from the authenticated session, verifies the Article ID is published and stores User ID, Article ID and saved timestamp in the database under a unique user/article constraint. Simultaneous or repeated saves leave one row. Repeated unsaves succeed with zero rows. A second session/device shows the same state after refresh. Clearing browser storage leaves server saves intact. |
| R3 · Saves are accurate and private (§§3B–3C, 13). | A failed save/unsave leaves the last confirmed state and offers retry. Report success only after persistence. Attempts to supply another reader’s ID cannot read or mutate their saves/follows/preferences. An article withdrawn after saving yields a safe unavailable state or omission, with no private body, image or preview returned. |
| R4 · I can manage follows, preferences and consent (§§3A, 3C). | Follow/unfollow a company, industry and place. Repeated requests leave at most one user/type/target relationship. Set topics and alert frequency and reload on another device. Registration alone creates no newsletter opt-in. Opt-in and withdrawal each record time and purpose. A queued newsletter respects withdrawal at send time. |
| R5 · I control my personal information (§§3A, 3C). | Edit permitted profile and privacy settings, leave optional photo/location empty and save an article without a phone number or employer. Exercise approved data access/export, deletion and session revocation flows against the retention policy. An export contains only the requester's authorised data. Another reader and a default staff session cannot browse private activity. |
| R6 · I can become a publisher using the same account (§§3A–3B, 4, 13). | Select Become a Publisher, create or join an organisation, complete approved verification and receive authorised Client access. The same User ID opens both panels, the user count does not increase, and saves, follows and preferences remain intact. Pending or denied activation cannot grant client privileges. |

Private named reading lists, optional clearable/disableable history and advanced feed ranking are later scope (§§3A–3C, 12). The launch feed uses selected interests.

## Client Owner

| Story | Acceptance criteria |
|---|---|
| O1 · I can administer my organisation (§§4, 8, 13). | A verified owner can manage permitted contacts, team membership, company details, logo, boilerplate and newsroom settings. Verify that direct reads, edits, media access and reports for a different organisation are denied. Staff moderation/activation controls determine what goes public. |
| O2 · I can prepare and preview a release (§§4, 13). | Enter headline, summary, date, byline/place, language/type, formatted story, quote, contact and boilerplate. Add media captions/alt and supported video links, classify by industry/topic/place/tags/audience, set SEO/slug/social preview and select only entitled, available targets. Validate required fields, links, file type/size, rights and any approved plan limits server-side. Stage 1 offers owned-site publication. |
| O3 · I can trust the draft and submission state (§§4, 9, 13). | Save explicitly, reopen and compare the persisted draft. A failed or conflicting write never reports success or silently overwrites a newer revision. Preview matches the proposed article rendering. Secure share preview excludes unauthorised viewers and indexing. Accept declarations and submit once. Repeated submission produces one locked version and one queue entry. |
| O4 · I can act on feedback and track outcomes (§§4, 5, 8–9). | Dashboard totals match the organisation’s records. Search/filter My Releases, duplicate a permitted release into a private draft, read version-specific feedback, revise and resubmit. Track submission, review, change requests, approval, schedule and publication in-app and by email. Enforce edit/schedule entitlements and show rejection reasons. |
| O5 · I can verify what was published (§§4, 9, 13). | Successful publication produces a working canonical permalink, time, status and owned-site receipt. The client receives confirmation. In later reporting, PDF/CSV rows reconcile to delivery evidence. Pending/failed destinations stay labelled and clicks/impressions require a documented measurement source. Own invoice access is permission-scoped when billing is enabled. |

## Client Contributor

| Story | Acceptance criteria |
|---|---|
| C1 · I can collaborate on assigned organisation drafts (§§4, 8, 13). | Edit an assigned draft, add validated assets and reopen saved changes under the same organisation. Check the revision author and detect conflicting edits. Deny another organisation’s content and assignments outside the grant even via direct server requests. |
| C2 · My permissions match my assignment (§§8–9). | Verify default contributor requests to manage billing, invite users, access staff tools or publish are denied. Any additional right requires an explicit approved grant and still respects the locked review version and editorial gate. |

## Editor / Reviewer

| Story | Acceptance criteria |
|---|---|
| E1 · I can triage and review submissions (§§5, 8–9, 13). | Require an individual MFA session. Search/filter by status, client, company or title within the permitted queue. Assign or escalate according to role. Opening a submission shows the locked version, media, links, verification state, checklist, prior versions and revision differences. |
| E2 · My decisions have a durable record (§§5, 9, 13). | Begin review, request changes with mandatory comments, reject with a reason or approve the exact reviewed version. Missing required reasons block the transition. Resubmission retains prior comments and client responses. Concurrent decisions on a stale version cannot overwrite the recorded result. Editors cannot change billing or global roles by default. |

## Administrator

| Story | Acceptance criteria |
|---|---|
| A1 · I can manage accounts and public content (§§3, 5, 8). | With named MFA access, grant/revoke scoped roles, verify or suspend/restore accounts, manage taxonomy and newsroom activation, feature/unfeature and correct metadata. Log the actor and old/new values. A featured item removed from publication disappears from every public list. |
| A2 · I can manage readers while preserving privacy (§§3C, 5, 8). | Search reader accounts by permitted fields and inspect status/basic profile. Suspension/recovery are authorised and audited. Reconcile aggregate registrations, active readers under an agreed definition, top saves/follows and consent counts against fixtures. Default staff access exposes no named reader’s bookmarks/history. Exceptional operational access and exports require a legitimate permission and audit event. |
| A3 · I can publish and recover safely (§§5, 9, 13). | Publish an approved version now or schedule it with an explicit timezone. Refuse past, invalid and duplicate schedules. Test NZ daylight-saving gaps and repeated wall times under the approved policy. Cancel or supersede a schedule and invoke the old job. It cannot publish. Retry after a worker failure and verify one public version, one receipt and one logical confirmation. |
| A4 · I can audit and withdraw (§§5, 9, 13). | Trace create/edit/submit/review/approve/reject/schedule/publish/amend/withdraw events to an actor or system job, UTC time, revision and significant old/new values, including title, status, schedule, package and URL where relevant. A withdrawal stores the reason, updates listings/cache and applies the approved permalink treatment. Check the underlying story cannot leak through stale search, media or feed results. |

## Optional Finance / Support

| Story | Acceptance criteria |
|---|---|
| F1 · As Finance I can reconcile authorised payments (§§5, 8, 13, later P7). | In sandbox, exercise success, decline, cancel, duplicate confirmation and refund. Match provider reference, NZD amount, approved GST treatment, invoice/credit note and ledger entries. Replay creates no additional credit. Adjustments require permission and audit. Finance alone cannot approve content or grant roles. |
| S1 · As Support I can assist an account (§§5, 8). | Open an authorised case, record assistance and follow controlled suspension/recovery escalation. Verify an unassigned user cannot see case data and Support alone cannot publish, approve, change billing or browse private reader activity. |

## Lifecycle and public visibility

The revision path with feedback and scheduled publication is **Draft → Submitted → In Review → Changes Requested → Resubmitted → Approved → Scheduled → Published**. Resubmitted revisions require review before approval. A clean submission may pass directly from In Review to Approved. An authorised publish-now action may go from Approved to Published. §§5, 9 and 13 require the following observable outcomes.

| State | Acceptance test |
|---|---|
| Draft | Permitted client edits and saves a private working version. |
| Submitted | Server locks the submitted snapshot and enqueues it once. |
| In Review | Assigned reviewer records checks and comments against that version. |
| Changes Requested | Client sees required changes and can revise privately. |
| Resubmitted | A new locked revision returns to review with all prior decisions visible. |
| Approved | Authorised decision identifies the exact revision. Public requests still cannot read it. |
| Scheduled | An approved revision has one active job for the chosen instant. It remains private before successful publication. |
| Published | Approved version becomes available on the owned site at the chosen time. Public page, listings, canonical, categories, newsroom, confirmation and receipt agree. |
| Rejected | Reviewer closes the submission with a reason. A new draft may be created only under approved policy. |
| Withdrawn / Unpublished | Authorised withdrawal records reason/time and removes the body from public access. The old URL follows the approved unavailable/withdrawal-notice rule. |

**Unapproved content must never be public.** Seed each state and exercise article URLs, home, archive, featured, search, taxonomy, newsroom, public media, metadata and any enabled RSS or cached response. Assert that only successfully Published, approved revisions expose content. Check the publish service and worker both reject missing, stale or revoked approval even if invoked directly.

## Acceptance evidence across roles

§13 also calls for rate limits, input validation, secure uploads, server-only credentials, backups/restore and incident logging. Collect persisted-state assertions alongside UI results and check notifications against actual events. Before release, run TypeScript, lint, production build, automated tests, real browser/device, accessibility and performance checks. Paid distribution remains gated on reconciliation, client verification, editorial policy, reliable publishing, operational support and evidenced channels.
