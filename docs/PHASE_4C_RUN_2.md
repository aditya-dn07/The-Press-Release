# Phase 4C Run 2 schema and verification note

Starting branch feature/spec-v3-local is clean at 1caa069 (Package 1), following 1179cb4 (carry-over documentation). No branch reset is needed. Decisions 1–17 are already recorded as APPROVED by owner for local dev; revisit before launch. No conflict with the authoritative Run 2 decisions was found. Share links, token routes and their UI are excluded entirely.

Package 2 adds a nullable Release.publishedVersionId with a composite ownership FK to ReleaseVersion and an explicit MediaAsset.isDemo flag. No existing Published row is automatically assigned its latest submitted version: without an explicit pointer, public media fails closed. Only the local demo seed assigns demo Published snapshots. Later editorial/publishing code must select the exact approved version. Existing immutable snapshots and Phase 3A visibility logic are reused, not replaced.

Package 1 checks: git diff 6cb23ce..HEAD --stat -- backend/src/public produced no output at the start of this run. The 233/234 failure was corrected by supplying publishedAt in the new Published fixture, leaving published_has_time and all guards intact. Package 1 introduced no binary files; hostile inputs are generated inside source tests. The duplicate check will additionally assert zero copy attachments, Draft status and unchanged organisation asset/storage usage.

| Historical migration check | Before Package 1 | After Package 1 | Reason |
|---|---|---|---|
| backend/test/release-migration.e2e.cjs | All migrations except newest; newest assumed to be migration 15 | Explicit predecessors of migration 15; resolves migration 15 from the directory | Keeps a real 14→15 upgrade with inserted user, organisation, release and submitted version, checks content/version preservation, firstSubmittedAt backfill and immutable UPDATE rejection; later migration files cannot change its target |

Public DTO additions are narrow whitelists. The one media scope joins Phase 3A-visible releases, the explicit Published version, immutable VersionMedia and processed assets. Public metadata comes from version JSON, never working-copy joins. Every response, including conditional 304, rechecks visibility. Withdrawal makes the origin return 404 immediately, while caches can retain bytes for five minutes. CDN purge/takedown is a launch decision. Absolute social-image URLs need a production same-origin proxy or API domain; the current development rewrite alone is insufficient.

Package 3 schema note (before migration): Organisation gains a nullable logoAssetId with a same-organisation composite FK to MediaAsset. The existing Organisation–MediaAsset relation is only named in Prisma, without changing existing tables or columns. Replacement/removal drops the old unreferenced logo rows/files after commit; quotas use the net replacement size. Logo changes never alter verification status.
