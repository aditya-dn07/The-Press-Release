BEGIN;

ALTER TYPE "OrganisationVerification" RENAME VALUE 'pending' TO 'pending_verification';
ALTER TABLE organisation ADD COLUMN "createdBy" UUID REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE organisation ADD COLUMN "creationKey" UUID;
ALTER TABLE organisation ADD CONSTRAINT organisation_creation_pair CHECK (("createdBy" IS NULL) = ("creationKey" IS NULL));
CREATE UNIQUE INDEX "organisation_createdBy_creationKey_key" ON organisation ("createdBy", "creationKey");
ALTER TABLE organisation ADD COLUMN "verificationBy" UUID REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE organisation ADD COLUMN "verificationAt" TIMESTAMPTZ(6);
ALTER TABLE organisation ADD COLUMN "verificationNote" TEXT;
ALTER TABLE organisation ADD CONSTRAINT organisation_verification_record CHECK (
  ("verificationBy" IS NULL AND "verificationAt" IS NULL AND "verificationNote" IS NULL) OR
  ("verificationBy" IS NOT NULL AND "verificationAt" IS NOT NULL AND "verificationNote" IS NOT NULL)
);

COMMIT;
