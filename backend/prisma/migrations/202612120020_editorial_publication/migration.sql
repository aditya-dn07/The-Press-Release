ALTER TABLE organisation ADD COLUMN "newsroomSuspended" boolean NOT NULL DEFAULT false;
ALTER TABLE "Release" ADD COLUMN "reviewAssigneeId" uuid REFERENCES auth_user(id) ON DELETE RESTRICT,
  ADD COLUMN "reviewEscalated" boolean NOT NULL DEFAULT false,
  ADD COLUMN "approvedVersionId" uuid,
  ADD COLUMN "approvedRevision" integer,
  ADD CONSTRAINT release_approved_version_fk FOREIGN KEY ("organisationId",id,"approvedVersionId")
    REFERENCES "ReleaseVersion"("organisationId","releaseId",id) ON DELETE RESTRICT;
CREATE INDEX "Release_reviewAssigneeId_status_idx" ON "Release"("reviewAssigneeId",status);
ALTER TABLE "PublishJob" ADD COLUMN "approvedRevision" integer;
CREATE UNIQUE INDEX publish_one_active ON "PublishJob"("releaseId") WHERE state='pending';
CREATE TABLE "EditorialDocument" (
  key text PRIMARY KEY, body text NOT NULL, revision integer NOT NULL DEFAULT 1,
  "updatedBy" uuid NOT NULL REFERENCES auth_user(id) ON DELETE RESTRICT,
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE "Notification" ADD COLUMN "releaseId" uuid,
  ADD COLUMN "retryAt" timestamptz, ADD COLUMN "leaseUntil" timestamptz,
  ADD CONSTRAINT notification_release_fk FOREIGN KEY ("organisationId","releaseId") REFERENCES "Release"("organisationId",id) ON DELETE RESTRICT;
CREATE UNIQUE INDEX publication_notification_once ON "Notification"("releaseId","recipientId",event)
  WHERE "releaseId" IS NOT NULL AND event IN ('release_published','release_withdrawn');
CREATE TABLE "OwnedReceipt" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "releaseId" uuid NOT NULL UNIQUE,
  "organisationId" uuid NOT NULL, "versionId" uuid NOT NULL,
  url text NOT NULL, "publishedAt" timestamptz NOT NULL, status text NOT NULL,
  categories jsonb NOT NULL, newsroom text, "updatedAt" timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY ("organisationId","releaseId","versionId")
    REFERENCES "ReleaseVersion"("organisationId","releaseId",id) ON DELETE RESTRICT
);
CREATE TABLE "EditorialDocumentRevision" (
  key text NOT NULL, revision integer NOT NULL, body text NOT NULL,
  "updatedBy" uuid NOT NULL REFERENCES auth_user(id) ON DELETE RESTRICT,
  "updatedAt" timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(key,revision)
);
-- Review and receipt history survives later working-copy edits.
CREATE FUNCTION immutable_review_record() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Review history is immutable'; END $$;
CREATE TRIGGER immutable_review_record BEFORE UPDATE OR DELETE ON "ReviewRecord"
  FOR EACH ROW EXECUTE FUNCTION immutable_review_record();
CREATE TRIGGER immutable_editorial_document_revision BEFORE UPDATE OR DELETE ON "EditorialDocumentRevision"
  FOR EACH ROW EXECUTE FUNCTION immutable_review_record();
