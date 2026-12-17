-- Existing strings remain the version zero representation. No history is rewritten.
ALTER TABLE "Region" ADD COLUMN "descriptionRich" JSONB;
ALTER TABLE "City" ADD COLUMN "descriptionRich" JSONB;
ALTER TABLE "Industry" ADD COLUMN "descriptionRich" JSONB;
ALTER TABLE "Tag" ADD COLUMN "descriptionRich" JSONB;
ALTER TABLE "Topic" ADD COLUMN "descriptionRich" JSONB;
ALTER TABLE "organisation" ADD COLUMN "boilerplateRich" JSONB;
ALTER TABLE "Release" ADD COLUMN "contentFormat" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "bodyRich" JSONB,
  ADD COLUMN "boilerplateRich" JSONB;
ALTER TABLE "ReviewRecord" ADD COLUMN "suggestion" JSONB;
ALTER TABLE "EditorialDocument" ADD COLUMN "rich" JSONB;
ALTER TABLE "EditorialDocumentRevision" ADD COLUMN "rich" JSONB;
