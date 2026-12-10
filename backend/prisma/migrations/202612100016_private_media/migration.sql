BEGIN;
ALTER TABLE "Release" ADD COLUMN "videoUrl" text, ADD COLUMN "socialImageAssetId" uuid;
ALTER TABLE "MediaAsset"
 ADD COLUMN "publicId" text NOT NULL DEFAULT (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
 ADD COLUMN processed boolean NOT NULL DEFAULT false,
 ADD COLUMN variants jsonb NOT NULL DEFAULT '{}',
 ADD COLUMN "rightsAcceptedAt" timestamptz(6);
CREATE UNIQUE INDEX "MediaAsset_publicId_key" ON "MediaAsset"("publicId");
ALTER TABLE "ReleaseMedia"
 ADD COLUMN "altText" text NOT NULL DEFAULT '',
 ADD COLUMN caption text NOT NULL DEFAULT '',
 ADD COLUMN credit text NOT NULL DEFAULT '',
 ADD COLUMN position integer NOT NULL DEFAULT 0,
 ADD COLUMN hero boolean NOT NULL DEFAULT false;
ALTER TABLE "ReleaseMedia" ADD CONSTRAINT media_position_nonnegative CHECK (position >= 0);
CREATE UNIQUE INDEX release_one_hero ON "ReleaseMedia"("releaseId") WHERE hero;
CREATE TABLE "VersionMedia" (
 "organisationId" uuid NOT NULL,
 "releaseId" uuid NOT NULL,
 "versionId" uuid NOT NULL,
 "assetId" uuid NOT NULL,
 CONSTRAINT "VersionMedia_pkey" PRIMARY KEY ("versionId", "assetId"),
 CONSTRAINT "VersionMedia_organisationId_releaseId_versionId_fkey" FOREIGN KEY ("organisationId","releaseId","versionId") REFERENCES "ReleaseVersion"("organisationId","releaseId",id) ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "VersionMedia_organisationId_assetId_fkey" FOREIGN KEY ("organisationId","assetId") REFERENCES "MediaAsset"("organisationId",id) ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "VersionMedia_assetId_idx" ON "VersionMedia"("assetId");
CREATE FUNCTION immutable_version_media() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'Version media references are immutable'; END $$;
CREATE TRIGGER immutable_version_media_rows BEFORE UPDATE OR DELETE ON "VersionMedia" FOR EACH ROW EXECUTE FUNCTION immutable_version_media();
CREATE TRIGGER immutable_version_media_table BEFORE TRUNCATE ON "VersionMedia" FOR EACH STATEMENT EXECUTE FUNCTION immutable_version_media();
CREATE FUNCTION immutable_processed_media() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN
 IF OLD.processed AND (NEW."storageKey",NEW.variants,NEW."mimeType",NEW."sizeBytes",NEW.width,NEW.height,NEW."publicId",NEW."organisationId",NEW."uploaderId",NEW."rightsDeclaration",NEW."rightsAcceptedAt",NEW.processed) IS DISTINCT FROM
 (OLD."storageKey",OLD.variants,OLD."mimeType",OLD."sizeBytes",OLD.width,OLD.height,OLD."publicId",OLD."organisationId",OLD."uploaderId",OLD."rightsDeclaration",OLD."rightsAcceptedAt",OLD.processed) THEN RAISE EXCEPTION 'Processed media bytes and rights are immutable'; END IF;
 RETURN NEW; END $$;
CREATE TRIGGER immutable_processed_media BEFORE UPDATE ON "MediaAsset" FOR EACH ROW EXECUTE FUNCTION immutable_processed_media();
COMMIT;
