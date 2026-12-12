# Consolidated launch gates and open decisions

12 December 2026. This is the single index of unresolved items in [DECISIONS](DECISIONS.md), including approved-for-local-development choices that must be revisited before launch. It introduces no policy, price, retention period, provider or assigned person. “Who” identifies the required reviewer role; the owner must appoint accountable people. Historical questions superseded by later approvals are linked to their current decision rather than reopened. Future product items are identified separately; their existence does not imply authorisation to build them.

## Legal, claims and privacy

| Open item | Who must decide/review | Source decision |
|---|---|---|
| Terms: accurate Stage 1 scope, partner promises, submission terms, liability, fees/refunds | Owner and legal reviewer | [3A service claims/legal review](DECISIONS.md#phase-3a-owner-decisions) |
| Privacy: actual collection, cookies/sessions, mail handling, sharing, account rights, contacts and retention; reconcile Reader inventory | Owner and privacy/legal reviewer | [3A legal review](DECISIONS.md#phase-3a-owner-decisions), [3B Reader privacy](DECISIONS.md#phase-3b-owner-decisions), [Reader inventory](READER_PRIVACY.md) |
| Newsletter consent placeholder, separate opt-in and wording/version; suppression policy when sending exists | Owner and privacy/legal reviewer | [3B consent and retention](DECISIONS.md#phase-3b-owner-decisions) |
| Publisher terms placeholder, release declarations placeholder and media-rights placeholder | Owner and legal reviewer | [4A activation](DECISIONS.md#phase-4a-owner-decisions), [4B declarations](DECISIONS.md#phase-4b-owner-decisions), [4C rights](DECISIONS.md#phase-4c-owner-decisions) |
| Contact exposure only through future per-release opt-in; notification wording, editorial guidelines and complaints policy | Owner and legal/editorial reviewer | [4A contacts/notifications](DECISIONS.md#phase-4a-owner-decisions), [operational ownership/legal text](DECISIONS.md#remaining-assumptions-pending-approval) |

## Retention, deletion and data operations

| Open item | Who | Source |
|---|---|---|
| Unverified and inactive accounts, audit events, consent events, future newsletter suppression | Owner and privacy/legal reviewer | [3B retention](DECISIONS.md#phase-3b-owner-decisions) |
| Local outbox access/retention and operator handling of contact enquiries | Owner and operations/privacy reviewer | [3A limits/outbox](DECISIONS.md#phase-3a-owner-decisions), [3B outbox retention](DECISIONS.md#phase-3b-owner-decisions) |
| Owner/staff account deletion support procedure, organisation ownership transfer and closure; historical membership data | Owner and support/privacy reviewer | [4A Reader deletion and open procedures](DECISIONS.md#phase-4a-owner-decisions) |
| Notifications and verification-request evidence retention; operator handling of exhausted retries (bounded leased retries are implemented locally) | Owner and operations/privacy reviewer | [4A retention and assumptions](DECISIONS.md#phase-4a-owner-decisions) |
| Draft retention and abandoned drafts | Owner and privacy/editorial reviewer | [4B retention](DECISIONS.md#phase-4b-owner-decisions) |
| Orphaned/abandoned uploads, post-commit cleanup failures, storage reconciliation/growth and share-link retention | Owner and operations/privacy reviewer | [4C retention/technical choices](DECISIONS.md#phase-4c-owner-decisions), [Run 3](DECISIONS.md#phase-4c-run-3-share-previews) |

## Identity, authorisation and abuse protection

| Open item | Who | Source |
|---|---|---|
| Staff grant/role privileges (especially Finance/Support), MFA freshness, named accounts and recovery evidence | Owner and security/operations reviewer | [Phase 2 staff decisions](DECISIONS.md#phase-2-owner-decisions), [operator identity/infrastructure](DECISIONS.md#remaining-assumptions-pending-approval) |
| Auth/MFA key custody, rotation, different-Administrator recovery and last-admin break-glass operator procedure | Owner and security/operations reviewer | [Phase 2 recovery](DECISIONS.md#phase-2-owner-decisions), [operator identity](DECISIONS.md#remaining-assumptions-pending-approval) |
| Invitation lifetime (current provisional seven days) and atomic reissue rules | Owner and security/product reviewer | [Invitations](DECISIONS.md#remaining-assumptions-pending-approval) |
| Durable multi-process limits for auth/discovery/contact/Reader/client/release/media/share/export; placeholder caps and validation bounds | Owner and security/product reviewer | [3A limits](DECISIONS.md#phase-3a-owner-decisions), [3B caps](DECISIONS.md#phase-3b-owner-decisions), [4A assumptions](DECISIONS.md#phase-4a-owner-decisions), [4B limits](DECISIONS.md#phase-4b-owner-decisions), [4C limits](DECISIONS.md#phase-4c-owner-decisions), [Run 3 quotas](DECISIONS.md#phase-4c-run-3-share-previews) |
| Editor technical conventions: 12-item private cursor, slug suffix/default, recall/draft counting, rolling version-based submission cap, optional summary, body storage ceiling/Unicode word rule, private contact reference and validation bounds | Owner and product/security reviewer | [4A validation assumptions](DECISIONS.md#phase-4a-owner-decisions), [4B technical assumptions](DECISIONS.md#phase-4b-owner-decisions) |
| Share eligibility assumption treating Resubmitted like Submitted, expiry/cap/last-opened conventions and temporary request-state lifetime | Owner and product/privacy/security reviewer | [Run 3 decisions](DECISIONS.md#phase-4c-run-3-share-previews) |
| Trusted proxy/firewall boundary, actual network client extraction, NAT-shared buckets and ephemeral gateway identity; production request/error/proxy log redaction of capability URLs/hashes | Owner and security/infrastructure reviewer | [Run 3 technical assumption](DECISIONS.md#phase-4c-run-3-share-previews) |
| Malicious-file defence beyond decode/re-encode; malware scanning provider/process; rights/legal proof and operational media takedown | Owner and security/legal/editorial reviewer | [4C launch decisions](DECISIONS.md#phase-4c-owner-decisions) |

## Infrastructure, providers and operations

| Open item | Who | Source |
|---|---|---|
| Hosting/domains/regions/staging, deployment topology and exact origin/proxy/cookie settings; package/use the custom Node entry and privacy-log module (standalone/serverless unverified) | Owner and infrastructure/security reviewer | [architecture/local blueprint](DECISIONS.md#decisions-already-in-force), [operational ownership](DECISIONS.md#remaining-assumptions-pending-approval) |
| Reachable absolute social/public-media URLs via production same-origin proxy or API domain; crawler verification | Owner and infrastructure reviewer | [Run 2 routing launch item](DECISIONS.md#phase-4c-run-2-authoritative-scope) |
| External CDN/proxy purge and media takedown operations; logo changes do not currently reset verification. Phase 6 replaces the local five-minute cache window with mandatory revalidation | Owner and editorial/infrastructure/security reviewer | [4C public/logo](DECISIONS.md#phase-4c-owner-decisions), [Run 2 cache item](DECISIONS.md#phase-4c-run-2-authoritative-scope) |
| Real mail, storage and payment provider selection/contracts/credentials; local operator OS access assumptions | Owner and infrastructure/security/commercial reviewer | [local adapters/blueprint](DECISIONS.md#decisions-already-in-force), [commercial and operator infrastructure](DECISIONS.md#remaining-assumptions-pending-approval) |
| Appoint support, complaints, moderation, privacy, incident, backup and recovery owners; approve operational procedures | Owner appoints accountable operations/security/privacy people | [Operational ownership](DECISIONS.md#remaining-assumptions-pending-approval) |
| Editorial verification evidence/review checklist, correction/withdrawal and rejection/re-entry reasons, overrides, post-approval edits and scheduling rules/lead times/holidays | Owner and editorial/legal reviewer | [Editorial/scheduling rules](DECISIONS.md#remaining-assumptions-pending-approval) |

## Product and commercial decisions

| Open item | Who | Source |
|---|---|---|
| NZ-only launch scope/taxonomy, two inherited taxonomy placeholder names, public limits/feed length and date/pagination conventions | Owner and editorial/product reviewer | [launch assumptions](DECISIONS.md#decisions-already-in-force), [3A taxonomy/limits](DECISIONS.md#phase-3a-owner-decisions) |
| Prices, GST, credits/expiry, refunds, word/media allowances and placeholder Launch package before commercial use | Owner and commercial/legal reviewer | [Commercial terms](DECISIONS.md#remaining-assumptions-pending-approval), [4B entitlements](DECISIONS.md#phase-4b-owner-decisions), [4C limits](DECISIONS.md#phase-4c-owner-decisions) |
| Partner agreements and actual delivery channels before external distribution or reach claims | Owner and commercial/legal reviewer | [Commercial terms and Stage 1](DECISIONS.md#remaining-assumptions-pending-approval) |
| Future scope: multiple organisations/agencies, assigned-only drafts, profile photos, ranked recommendations/history, video embeds | Owner and product/privacy/editorial reviewer; separate feature approval | [4A single membership](DECISIONS.md#phase-4a-owner-decisions), [4B role deviation](DECISIONS.md#phase-4b-owner-decisions), [3B profile/feed](DECISIONS.md#phase-3b-owner-decisions), [4C video](DECISIONS.md#phase-4c-owner-decisions) |

All numeric local limits remain placeholders unless separately approved for launch. No provider, pricing, legal wording or retention decision is made by this document. No purge, newsletter sending, remote deployment or later-phase feature is authorised here.
