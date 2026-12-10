BEGIN;
-- Widen the old two-role check in place. All existing assignments stay valid.
ALTER TABLE staff_assignment DROP CONSTRAINT staff_assignment_role_check,
  ADD CONSTRAINT staff_assignment_role_check CHECK (role IN ('administrator','editor','finance','support'));
ALTER TABLE "StaffInvitation" ADD CONSTRAINT staff_invite_role CHECK (role IN ('administrator','editor','finance','support'));
CREATE UNIQUE INDEX active_staff_invitation_address ON "StaffInvitation"(email)
  WHERE "consumedAt" IS NULL AND "revokedAt" IS NULL;
ALTER TABLE auth_challenge ADD COLUMN "staffAuthorised" BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE "OrganisationVerificationDecision" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "organisationId" UUID NOT NULL REFERENCES organisation(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "reviewerId" UUID NOT NULL REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "previousStatus" "OrganisationVerification" NOT NULL,
  status "OrganisationVerification" NOT NULL,
  "evidenceNote" TEXT NOT NULL CHECK (length(btrim("evidenceNote")) > 0),
  "rejectionReason" TEXT,
  "decidedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CHECK (status <> 'denied' OR ("rejectionReason" IS NOT NULL AND length(btrim("rejectionReason")) > 0))
);
CREATE INDEX "OrganisationVerificationDecision_organisationId_decidedAt_idx"
  ON "OrganisationVerificationDecision"("organisationId", "decidedAt");
CREATE TRIGGER verification_decision_immutable BEFORE UPDATE OR DELETE OR TRUNCATE ON "OrganisationVerificationDecision"
  FOR EACH STATEMENT EXECUTE FUNCTION deny_audit_mutation();
COMMIT;
