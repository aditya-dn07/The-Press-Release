BEGIN;
ALTER TABLE "Release"
 ADD COLUMN revision integer NOT NULL DEFAULT 0,
 ADD COLUMN location text,
 ADD COLUMN "seoTitle" text,
 ADD COLUMN "seoDescription" text,
 ADD COLUMN boilerplate text NOT NULL DEFAULT '',
 ADD COLUMN "selectedContactId" uuid,
 ADD COLUMN "requestedAt" timestamptz(6),
 ADD COLUMN "firstSubmittedAt" timestamptz(6);
UPDATE "Release" r SET "firstSubmittedAt"=(SELECT min(v."submittedAt") FROM "ReleaseVersion" v WHERE v."releaseId"=r.id)
 WHERE EXISTS (SELECT 1 FROM "ReleaseVersion" v WHERE v."releaseId"=r.id);
ALTER TABLE "Release" ADD CONSTRAINT release_revision_nonnegative CHECK (revision>=0);
CREATE INDEX "Release_organisationId_createdAt_id_idx" ON "Release"("organisationId","createdAt" DESC,id DESC);
COMMIT;
