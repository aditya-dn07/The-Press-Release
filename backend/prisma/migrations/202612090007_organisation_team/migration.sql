BEGIN;

ALTER TABLE audit_event ADD COLUMN "organisationId" UUID REFERENCES organisation(id) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE organisation_membership ADD COLUMN can_submit BOOLEAN NOT NULL DEFAULT false;
-- Owner authority comes from its role, not a stored Contributor exception.
ALTER TABLE organisation_membership ADD CONSTRAINT membership_submit_contributor CHECK (NOT can_submit OR role = 'client_contributor');

CREATE TABLE organisation_invitation (
    id UUID PRIMARY KEY,
    "organisationId" UUID NOT NULL REFERENCES organisation(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    email TEXT NOT NULL CHECK (email = lower(btrim(email))),
    "invitedBy" UUID NOT NULL REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    purpose TEXT NOT NULL DEFAULT 'contributor_invite' CHECK (purpose = 'contributor_invite'),
    digest CHAR(64) NOT NULL UNIQUE,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    -- No default lifetime: issuance waits for the owner to approve its policy.
    "expiresAt" TIMESTAMPTZ(6) NOT NULL,
    "consumedAt" TIMESTAMPTZ(6),
    "revokedAt" TIMESTAMPTZ(6),
    CHECK ("consumedAt" IS NULL OR "consumedAt" >= "createdAt"),
    CHECK ("revokedAt" IS NULL OR "revokedAt" >= "createdAt")
);
CREATE INDEX "organisation_invitation_organisationId_email_idx" ON organisation_invitation ("organisationId", email);

COMMIT;
