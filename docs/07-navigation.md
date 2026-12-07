# Proposed navigation

## Global and panel menus

| Context | Persistent navigation | Account and task actions |
|---|---|---|
| Guest | Home, All/Latest, Featured, Industry, Location and Search. The wordmark returns home from every page. | Sign in, Register, Submit Release. Articles remain readable when the guest dismisses sign-in. |
| Signed-in Reader | Same public navigation. Account button opens Dashboard, Saved articles, Following, News preferences, Profile and privacy. | Become a Publisher, Sign out. Self-service export/delete are reachable from Profile and Preferences. |
| Client Owner | Panel switcher for Public, Reader and Client. Client home, My releases, New release, Organisation (profile, team, contacts, newsroom), Notifications, Publication receipts and Settings. | Verification status always visible until resolved. Expose submit only on an eligible revision. Receipts link back to the release. |
| Client Contributor | Public, Reader and Client switcher. Dashboard, Assigned releases, permitted draft editor, Notifications, personal settings. | Show report or submit actions only with an explicit grant. Owner-only billing, team and organisation administration have no menu entries. |
| Editor/Reviewer | Staff home, Review queue, Assigned reviews and Review workspace. | Named MFA session. Review, request changes, reject, approve or escalate within assignment. Proposed separate administrator publication grant. |
| Administrator | Staff home, Review queue, Publications (publish/schedule, withdraw and featured items), Organisations, Readers, Settings (staff roles, taxonomy, editorial policy) and Audit history. | Reader management opens aggregate counts. Account action requires an explicit target, permission, reason and confirmation. Private bookmarks/history have no default staff view. |

One person may hold multiple authorised roles. Panel switching preserves the session. Check the grant on each server request when a menu is bypassed. A deep link can survive sign-in or MFA, subject to a fresh access check. Sign-out clears private screen data.

**Footer.** Public links to All/Latest, Featured, Industry, Location, How it works, Why us, FAQs, Contact/complaints, Editorial guidelines, Terms and Privacy. Omit pricing, checkout and external distribution links at launch. Newsletter preference is optional and separate from account creation. Legal content uses [Legal copy – pending approval].

**Mobile.** Keep Home, Search and the Menu disclosure reachable at 390px. Inside Menu show the same destinations in the same order, then identity and role actions. A labelled toggle reports expanded state. Escape closes it and restores focus. Filters collapse into a labelled disclosure with an active count, Apply, and Clear. Panel navigation becomes a labelled list above content. Review comparisons stack old then new with headings. Keep the primary save/continue action after the content in keyboard order.

## Routing the two publishing actions

| Session | Submit Release | Become a Publisher |
|---|---|---|
| Guest | Sign in/register with a return intent for creating a release. After verification, re-evaluate membership and continue to activation or editor. | Sign in/register, then `/client/activate` using the same identity. |
| Reader without client membership | Open `/client/activate` with the new-draft intent. Offer create or join organisation. | Same activation page. Show Reader access and existing saves throughout onboarding. |
| Client, verification pending | Open the status screen. Preserve the requested action and offer return to Reader. Proposed default holds submission until verification; policy on drafting while pending remains open. | Show the existing request/status. Repeated activation cannot create another identity or duplicate membership. |
| Verified client | Owner enters `/client/releases/new`. Contributor enters an authorised draft or assigned list. Submission depends on the explicit grant. | Replace the action with Open Client panel. Direct activation links resolve to the existing client dashboard. |

## Save and unsave on cards and articles

1. Every bookmark control names its article. Card title opens the article independently. Guest Save records a bounded same-site intent containing the published article ID, canonical path and requested action, then offers sign-in or registration.
2. After successful authentication/verification, return to **that article**, including when the action began on a card. Revalidate the article. Derive the User ID from the verified server session. Create one bookmark under a unique user/article key. Repeated clicks, login callbacks and concurrent saves are idempotent.
3. While pending, display “Saving…” and prevent duplicate activation. Only server confirmation changes the accessible pressed state and label to “Saved”. On failure retain the last confirmed state, show an inline reason and Retry. An unavailable article cancels the intent with an explanation and a link to discovery.
4. Unsave follows the same contract: “Removing…” → confirmed “Save article”, or retain “Saved” on failure. The cross-device saved list reads persisted rows. Session expiry returns through authentication. Cancel returns to the article with its prior state.

**Open UX boundaries.** Owner confirmation is needed on contributor submission/receipt privileges, pending-client draft access, staff publishing grants and the public treatment of a withdrawn URL. These proposals make the flows reviewable while preserving server-side denial by default.
