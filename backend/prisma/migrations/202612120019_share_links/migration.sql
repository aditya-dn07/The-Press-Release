CREATE TABLE "ReleaseShareLink" (
 "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(), "releaseId" UUID NOT NULL, "organisationId" UUID NOT NULL,
 "tokenHash" CHAR(64) NOT NULL UNIQUE CHECK ("tokenHash" ~ '^[a-f0-9]{64}$'),
 "createdByUserId" UUID NOT NULL REFERENCES auth_user(id), "revokedByUserId" UUID REFERENCES auth_user(id) ON DELETE SET NULL,
 "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP, "expiresAt" TIMESTAMPTZ(6) NOT NULL,
 "revokedAt" TIMESTAMPTZ(6), "lastAccessedAt" TIMESTAMPTZ(6),
 FOREIGN KEY ("releaseId","organisationId") REFERENCES "Release"(id,"organisationId") ON DELETE CASCADE,
 FOREIGN KEY ("organisationId") REFERENCES organisation(id)
);
CREATE INDEX "ReleaseShareLink_releaseId_organisationId_expiresAt_idx" ON "ReleaseShareLink"("releaseId","organisationId","expiresAt");
CREATE INDEX "ReleaseShareLink_createdByUserId_organisationId_idx" ON "ReleaseShareLink"("createdByUserId","organisationId");
