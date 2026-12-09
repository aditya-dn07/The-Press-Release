BEGIN;

CREATE TYPE "OrganisationVerification" AS ENUM ('pending', 'verified', 'denied');
CREATE TYPE "ClientRole" AS ENUM ('client_owner', 'client_contributor');

CREATE TABLE organisation (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    "verificationStatus" "OrganisationVerification" NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE organisation_membership (
    "organisationId" UUID NOT NULL REFERENCES organisation(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    "userId" UUID NOT NULL REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    role "ClientRole" NOT NULL,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMPTZ(6),
    PRIMARY KEY ("organisationId", "userId")
);

CREATE INDEX "organisation_membership_userId_revokedAt_organisationId_idx"
    ON organisation_membership ("userId", "revokedAt", "organisationId");

COMMIT;
