ALTER TABLE "Entitlement" ADD COLUMN "overrides" JSONB;
CREATE INDEX "Entitlement_organisationId_validUntil_idx" ON "Entitlement" ("organisationId", "validUntil");
