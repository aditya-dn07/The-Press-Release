BEGIN;
ALTER TABLE organisation ADD COLUMN "legalName" text, ADD COLUMN website text,
 ADD COLUMN "industrySlug" text, ADD COLUMN "regionSlug" text, ADD COLUMN description text NOT NULL DEFAULT '',
 ADD COLUMN "socialLinks" text[] NOT NULL DEFAULT '{}', ADD COLUMN boilerplate text NOT NULL DEFAULT '',
 ADD COLUMN "newsroomActivatedAt" timestamptz(6);
UPDATE organisation SET "newsroomActivatedAt"=now() WHERE "newsroomActive";
ALTER TABLE "Notification" ADD COLUMN "readAt" timestamptz(6);
-- CLI decisions retain the reviewer constraint through a disabled, credential-free system identity.
CREATE TABLE "ClientContact" (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "organisationId" uuid NOT NULL REFERENCES organisation(id) ON DELETE RESTRICT,
 name text NOT NULL, role text NOT NULL, email text NOT NULL, phone text,
 "createdAt" timestamptz(6) NOT NULL DEFAULT now(), "updatedAt" timestamptz(6) NOT NULL DEFAULT now()
);
CREATE INDEX "ClientContact_organisationId_idx" ON "ClientContact"("organisationId");
CREATE INDEX "Notification_recipientId_createdAt_idx" ON "Notification"("recipientId","createdAt" DESC);
COMMIT;
