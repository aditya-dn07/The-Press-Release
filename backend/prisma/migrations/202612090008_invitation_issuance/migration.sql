BEGIN;

-- Reviewed hand-written SQL. "Active slot" means neither consumed nor revoked;
-- expiry cannot be an immutable partial-index predicate. Issuance retires expired
-- slots too. Preserve legacy rows and deterministically revoke older duplicates.
WITH ranked AS (
  SELECT id, row_number() OVER (
    PARTITION BY "organisationId", email ORDER BY "createdAt" DESC, id DESC
  ) AS n FROM organisation_invitation WHERE "consumedAt" IS NULL AND "revokedAt" IS NULL
)
UPDATE organisation_invitation SET "revokedAt" = clock_timestamp()
WHERE id IN (SELECT id FROM ranked WHERE n > 1);
CREATE UNIQUE INDEX organisation_invitation_active_email
  ON organisation_invitation ("organisationId", email)
  WHERE "consumedAt" IS NULL AND "revokedAt" IS NULL;

CREATE TABLE invitation_rate (
  "organisationId" UUID PRIMARY KEY REFERENCES organisation(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  "windowStartedAt" TIMESTAMPTZ(6) NOT NULL,
  count INTEGER NOT NULL CHECK (count >= 0)
);
COMMIT;
