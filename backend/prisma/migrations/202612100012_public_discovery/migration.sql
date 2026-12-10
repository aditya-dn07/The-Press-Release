BEGIN;
ALTER TABLE organisation ADD COLUMN slug text UNIQUE, ADD COLUMN "newsroomActive" boolean NOT NULL DEFAULT false;
ALTER TABLE "Release" ADD COLUMN featured boolean NOT NULL DEFAULT false, ADD COLUMN "featuredAt" timestamptz(6);
CREATE INDEX public_featured_order ON "Release" ("publishedAt" DESC, id DESC) WHERE featured AND status='Published';
-- Immutable expression indexes reflect edits to the owning record without cross-table synchronisation.
CREATE INDEX public_release_search ON "Release" USING gin
  (to_tsvector('simple', title || ' ' || coalesce(summary,'') || ' ' || coalesce(body,'')));
CREATE INDEX public_company_search ON organisation USING gin (to_tsvector('simple', name));
CREATE INDEX public_tag_search ON "Tag" USING gin (to_tsvector('simple', name));
COMMIT;
