# Proposed screen inventory

[Open the offline wireframe index](wireframes/index.html). Each file has embedded CSS and supports both **390px mobile** and **1280px desktop**. Use the browser's responsive viewport or resize the window. Fictional records connect the examples. Links switch between example screens and native disclosures expose alternative states. These files neither authenticate users nor submit data.

The [page map](06-page-map.md) defines role codes and the five-state sets. The state set in each row covers loading, empty, error, unauthorised and not found. The additional state examples below apply to specific actions. Pages marked “Inventory only” are specified here without a dedicated wireframe.

## Public

| Screen / path | Role | Key components | States | Wireframe |
|---|---|---|---|---|
| Front page · `/` | G | Search, latest, featured, sectors, regions, Submit Release | L | [Open](wireframes/home.html) |
| Archive · `/press-releases` | G | Sort, active filters, result cards, pagination | L | [Open](wireframes/archive.html) |
| Featured list · `/featured` | G | Curated cards, save, pagination | L | [Open](wireframes/featured.html) |
| Industry directory · `/industries` | G | Directory links, counts | L | [Open](wireframes/industries.html) |
| Industry listing · `/industries/[slug]` | G | Industry title, follow, results | T | [Open](wireframes/industries-detail.html) |
| Location directory · `/locations` | G | Region groups, city links | L | [Open](wireframes/locations.html) |
| Region listing · `/locations/[region]` | G | Follow region, city refinement, cards | T | [Open](wireframes/locations-detail.html) |
| City listing · `/locations/[region]/[city]` | G | Breadcrumb, follow city, results | T | Inventory only |
| Search results · `/search` | G | Query, date range, facets, count, sort, pages | L | [Open](wireframes/search.html) |
| Article detail · `/press-releases/[slug]` | G | Headline, summary, body, byline, media, save, follow, share, newsroom | D | [Open](wireframes/article.html) |
| Legacy article resolution · `/article` | G | Permanent redirect to confirmed counterpart or unavailable page | Z | Inventory only |
| Company newsroom · `/newsroom/[slug]` | G | Profile, public contacts, follow company, release history | T | [Open](wireframes/newsroom.html) |
| Publishing guide · `/how-it-works` | G | Draft to owned-site publication, next action | P | Inventory only |
| Service overview · `/why-us` | G | NZ scope, link to workflow | P | Inventory only |
| Deferred route · `/pricing` | G | Remove from launch navigation. Proposed redirect to publishing guide until Phase 7 | Z | Inventory only |
| Support and complaints · `/contact` | G | Topic including complaint, email, message, consent placeholder, confirmation | F | Inventory only |
| FAQ · `/faqs` | G | Keyboard-accessible disclosure list | P | Inventory only |
| Editorial guide · `/editorial-guidelines` | G | Policy sections, report a concern | P | Inventory only |
| Terms · `/terms` | G | [Legal copy – pending approval] | P | Inventory only |
| Privacy notice · `/privacy` | G | [Legal copy – pending approval] | P | Inventory only |

## Account

| Screen / path | Role | Key components | States | Wireframe |
|---|---|---|---|---|
| Sign in · `/login` | G | Email, password, recovery, register, return context | F | [Open](wireframes/login.html) |
| Register · `/register` | G | Name, email, password, verification, resume context | F | [Open](wireframes/register.html) |
| Verify email · `/account/verify` | G | Verify, expired link, resend, continue intent | V | [Open](wireframes/verify.html) |
| Recover account · `/account/recover` | G | Request link, neutral confirmation, set new password | V | Inventory only |
| Staff challenge · `/account/mfa` | E/A | Challenge, recovery, retry, return to requested panel | V | Inventory only |

## Reader

| Screen / path | Role | Key components | States | Wireframe |
|---|---|---|---|---|
| Reader dashboard · `/reader` | R | Saved/recently saved, follows, preferences, activation | I | [Open](wireframes/reader.html) |
| Saved articles · `/reader/saved` | R | Saved time, cards, unsave, unavailable item | I | [Open](wireframes/saved.html) |
| Following · `/reader/following` | R | Target groups, links, unfollow | I | [Open](wireframes/following.html) |
| Preferences and privacy · `/reader/preferences` | R | Topics, alert settings, newsletter opt-in, export/delete entries | I | [Open](wireframes/preferences.html) |
| Profile and account controls · `/reader/profile` | R | Edit profile, session controls, self-service export/delete confirmations | I | Inventory only |
| Publisher onboarding · `/client/activate` | R | Create/join, pending, needs action, return to Reader | I | [Open](wireframes/activate.html) |

## Client

| Screen / path | Role | Key components | States | Wireframe |
|---|---|---|---|---|
| Client dashboard · `/client` | O/C | Verification banner, status counts, next action, recent work | I | [Open](wireframes/client.html) |
| Organisation · `/client/organisation` | O | Profile, reusable contacts, allowed team grants, newsroom settings | I | Inventory only |
| Client settings · `/client/settings` | O/C | Notification preferences, personal account link, owner-only controls | I | Inventory only |
| My releases · `/client/releases` | O/C | Status filter, search, duplicate as new draft, receipt links | I | Inventory only |
| New draft · `/client/releases/new` | O/C | Create press release, enter basics, retain draft ID | I | [Open](wireframes/editor-1.html) |
| Release workspace · `/client/releases/[id]` | O/C | Status timeline, reviewer notes, edit/resubmit where permitted | J | [Open](wireframes/submitted.html) |
| Seven-step editor · `/client/releases/[id]/edit` | O/C | Basics, Story, Media, Classification, Distribution, SEO and sharing, Preview and submit | J | [Open](wireframes/editor-1.html) |
| Private preview · `/client/releases/[id]/preview` | O/C | Article view, version, declarations, submit depending on grant | J | [Open](wireframes/editor-7.html) |
| Secure shared preview · `/preview/[token]` | G* | Read-only private version, expiry/unavailable | V | Inventory only |
| Client notifications · `/client/notifications` | O/C | Review and publication updates, context links | I | Inventory only |
| Publication receipt · `/client/reports/[id]` | O/C* | Live URL, publish time, status, categories, newsroom link | J | [Open](wireframes/receipt.html) |
| Deferred billing · `/client/billing` | O | Absent at launch. Future permission-scoped invoices and ledger | Z | Inventory only |

## Staff

| Screen / path | Role | Key components | States | Wireframe |
|---|---|---|---|---|
| Staff dashboard · `/admin` | E/A | Queue, assigned work, administrator operations | I | Inventory only |
| Review queue · `/admin/reviews` | E/A | Search, status filters, company, version, assignment | I | [Open](wireframes/queue.html) |
| Review workspace · `/admin/reviews/[id]` | E/A | Compare, comments, review decisions, escalate | J | [Open](wireframes/review.html) |
| Publication operations · `/admin/publications` | A | Publish now/schedule, feature/unfeature, withdraw with reason, retry | I | [Open](wireframes/operations.html) |
| Reader management · `/admin/readers` | A | Aggregate summary, targeted suspend/restore confirmation, audit | I | [Open](wireframes/readers.html) |
| Organisation management · `/admin/organisations` | A | Pending queue, recorded decision, account state | I | Inventory only |
| Staff settings · `/admin/settings` | A | Roles, taxonomy, policy version, newsroom controls | I | Inventory only |
| Audit history · `/admin/audit` | A | Filter actor/object/date, UTC record and NZ display, reason | I | Inventory only |

## Seven-step editor and private preview

| Step | Inputs or decision | State to inspect | Wireframe |
|---|---|---|---|
| 1 · Basics | Headline, summary, date, location/byline, language, release type | Confirmed draft ID and saved revision | [Basics](wireframes/editor-1.html) |
| 2 · Story | Body, quote, contact and company boilerplate | Saving, conflict, preserved edits | [Story](wireframes/editor-2.html) |
| 3 · Media | Upload, caption, alt text, video URL, rights declaration | Type/size error and failed-save retry | [Media](wireframes/editor-3.html) |
| 4 · Classification | Industry, topic, country, region/city, keywords, audience | Required taxonomy missing or inactive | [Classification](wireframes/editor-4.html) |
| 5 · Distribution | Owned-site publication only | Single selected destination | [Distribution](wireframes/editor-5.html) |
| 6 · SEO and sharing | Slug, title, description, social title/image, link checks | Slug conflict or invalid URL | [SEO and sharing](wireframes/editor-6.html) |
| 7 · Preview and submit | Exact private revision, preview access, declarations, submit | Validation, submitting, confirmed locked snapshot, duplicate retry | [Preview and submit](wireframes/editor-7.html) |

## Task states and confirmation screens

[Shared sign-in and registration](wireframes/account-entry.html) illustrates account entry without a pending action. The separate save-resume examples retain the original article.

| Panel / role | Action screen | States and recovery | Example |
|---|---|---|---|
| Public / Guest | Submit Release or follow target while signed out | Preserve intent, authenticate, resolve current permissions, cancel safely | [Publisher entry](wireframes/publisher-login.html) · [Follow entry](wireframes/follow-login.html) |
| Account / Guest or Reader | Save after sign-in/verification | Pending save, confirmed save or Retry. Return to original article | [Returned article](wireframes/resumed.html) |
| Reader | Unsave the last item | Confirmation, empty library, return to discovery | [Empty saved list](wireframes/saved-empty.html) |
| Reader | Profile, export, delete, session management | Own profile only. Reauthenticate for sensitive actions, pending request, completed, failed/retry, cancel. Sole-owner effect awaits policy | [Privacy controls](wireframes/preferences.html) |
| Reader / pending client | Activation status | Pending verification, needs action, denied or activated. Saved articles remain intact | [Pending](wireframes/pending.html) |
| Client Owner / authorised Contributor | Submission timeline and feedback | Submitted snapshot, assigned review, Comments required, resubmitted revision, closed rejection, fresh draft | [Submission received](wireframes/submitted.html) |
| Editor / Administrator | Decision confirmation | Revision compare, request-changes comments, rejection reason, approval or escalation, stale version | [Review workspace](wireframes/review.html) |
| Administrator | Publish or schedule, feature/unfeature, withdraw | Date/time/offset, confirmation, cancel, failed job, audit outcome | [Publication operations](wireframes/operations.html) |
| Administrator | Reader suspend/restore | Default aggregate counts, scoped target lookup, reason, confirmation and audit; no private activity list | [Reader management](wireframes/readers.html) |
| Client Owner / permitted Contributor | Publication confirmation | Live URL, publish time, status, categories, newsroom link. Confirmation delivery may retry | [Owned-site receipt](wireframes/receipt.html) |

## Review at both widths

At 390px, open Menu, expand Filters, read a complete release, follow the saved article through login and inspect the failed-save editor step. At 1280px, compare the two review revisions side by side, then inspect the reader aggregates and the publication receipt. Revisit the same files at 390px and verify that column order preserves meaning and that every primary action remains reachable. The [journeys](08-user-journeys.md) specify failure paths beyond the individual static examples.
## Verification record

Chrome rendered the 39 offline HTML documents at 390px and 1280px (78 checks). Every document had one main heading, one embedded stylesheet, the expected mobile/desktop navigation state and no horizontal document overflow. A separate static check verified all local links and fragment targets, index coverage, and the absence of scripts, form submissions, external assets and prices. These checks cover the proposed layouts. Authentication, persistence, delivery, screen-reader behaviour and destructive account actions require implementation-stage testing.

