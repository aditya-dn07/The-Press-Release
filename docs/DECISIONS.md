# V3 decisions and open approvals

10 December 2026. Use this file alongside [the existing decision log](02-decision-log.md), [the 2.2b closeout](32-pr-2-2b-closeout-verification.md) and [the staff decision pack](28-pr-2-2b-scope-and-decisions.md). Later dated decisions in those records supersede historical proposals.

## Decisions already in force

| Topic | Effective decision / evidence |
|---|---|
| Execution scope | Local audit, baseline repairs and plan only. Remote operations and live providers are outside this run. Future implementation requires review. |
| Architecture and layout | Actual roots match §§11/11A. Keep independent frontend/backend locks, Next/Nest, PostgreSQL/Prisma, current modules and migrations. The historical move is complete at `1a79ca1`. The proposed internal folder names are guidance for new features. |
| Auth deviation from a packaged identity provider | Keep the owner-approved thin Nest server-session design using established Argon2id and TOTP primitives. Transactional audit rollback was a deciding requirement. See [the auth ADR](IMPLEMENTATION_PLAN.md#auth-adr-for-this-plan) and [the original selection](27-auth-fallback-brief.md). |
| Local implementation differences from the hosting blueprint | PostgreSQL runs in Compose. The only runtime mail implementation is an in-memory test adapter; it deliberately refuses production startup. Preserve this test contract. Existing API uses explicit-origin CORS on separate local ports. A same-origin proxy, operator outbox, file storage and inert payment adapter are proposed. |
| Launch assumptions supplied by the owner | NZ only, press releases only, Latest, Featured, Industry and Location. Visitor and Reader, Client Owner, Client Contributor, Editor and Administrator. Finance/Support are optional and deferred. Stage 1 includes owned publication, newsrooms, feeds and local notifications. Store UTC; display user timezone with Pacific/Auckland default. |
| Baseline implementation choices in this branch | Package the existing three typefaces locally at locked npm versions. Retain prototype routes and their content for reconciliation. Add a Chromium production-build smoke at desktop and mobile sizes; it intercepts external resources before requests leave the browser. |

## Assumptions pending approval

These entries track unresolved policy or proposed behavior from §§3A–3C and 14 and the existing project decisions. They introduce no live settings.

| Topic | Status | Question / effect on future work |
|---|---|---|
| Named staff authority and role titles | ASSUMED - needs approval | Identify who grants/revokes Administrator, Editor and any named publication exception. §11B mentions Super Admin. Keep §8 roles until expressly changed. Name bootstrap operator, witness and reviewer. |
| Single-operator approval | ASSUMED - needs approval | Decide whether one operator may approve grants/recovery and how independent review is recorded. Blocks privileged writes. |
| Staff recovery and MFA custody | ASSUMED - needs approval | Approve proof, reviewers and procedure after loss of both factors, key rotation and operator ownership. Existing TOTP/backup-code approach is provisionally approved. |
| Fresh assurance | ASSUMED - needs approval | Identify actions requiring a fresh factor and their time window. Existing helper and measured MFA do not establish an operational policy. |
| Organisation verification | ASSUMED - needs approval | Approve evidence, denial, reopening, appeals and ownership transfer/closure. Existing pending creation, verified-only submit predicate and scoped invitations remain. |
| Invitations | ASSUMED - needs approval | Preserve the provisional seven-day configurable default and atomic reissue pending confirmation. Contributor invitations never imply staff access. |
| NZ taxonomy and launch Reader feed | ASSUMED - needs approval | Confirm industries and cities. Keep the 16 seeded regions. §3A mentions a simple interests feed; prior UX decisions defer personalised feeds. Confirm whether a chronological followed-items feed is included separately from later ranking. |
| Editorial/scheduling rules | ASSUMED - needs approval | Approve checklist, correction/withdrawal reasons, rejection/re-entry, overrides, lead times, holidays and post-approval edits. Keep private-by-default content and require approval of the actual version. |
| Reader privacy and rights | ASSUMED - needs approval | Confirm optional profile fields, alert/consent wording, allowed operational access, export/deletion, treatment of audit and legal retention, and upload rights. Do not invent periods or require company/phone for Reader registration. |
| Commercial and contractual terms | ASSUMED - needs approval | Prices, GST, credits, expiry, word/media allowances and refunds are unset. Placeholder plans are local config only. Confirm any later partner agreements before adding channels, pricing or reach claims. |
| Operational ownership and legal text | ASSUMED - needs approval | Name accountable people for support, complaints, moderation, privacy, incidents, backups and recovery. Approve terms/guidelines. Hosting, domains, regions and staging remain future decisions. |
