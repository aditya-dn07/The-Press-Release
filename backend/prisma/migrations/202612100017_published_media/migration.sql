BEGIN;
ALTER TABLE "Release" ADD COLUMN "publishedVersionId" uuid;
ALTER TABLE "Release" ADD CONSTRAINT "Release_published_version_fkey" FOREIGN KEY ("organisationId",id,"publishedVersionId") REFERENCES "ReleaseVersion"("organisationId","releaseId",id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "MediaAsset" ADD COLUMN "isDemo" boolean NOT NULL DEFAULT false;
CREATE INDEX "Release_publishedVersionId_idx" ON "Release"("publishedVersionId");
COMMIT;
