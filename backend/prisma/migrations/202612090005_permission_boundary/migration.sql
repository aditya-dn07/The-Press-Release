BEGIN;

-- Preserve the accepted bootstrap history. No staff grant API accompanies this change.
ALTER TABLE staff_assignment DROP CONSTRAINT staff_assignment_pkey;
ALTER TABLE staff_assignment DROP CONSTRAINT staff_assignment_role_check;
ALTER TABLE staff_assignment ADD PRIMARY KEY ("userId", role);
ALTER TABLE staff_assignment ADD CONSTRAINT staff_assignment_role_check CHECK (role IN ('administrator', 'editor'));
ALTER TABLE staff_assignment ADD COLUMN granted_by UUID REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE staff_assignment ADD COLUMN granted_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP;
UPDATE staff_assignment SET granted_at = "createdAt";
ALTER TABLE staff_assignment ADD COLUMN revoked_at TIMESTAMPTZ(6);
ALTER TABLE staff_assignment ADD CONSTRAINT staff_assignment_revocation_time CHECK (revoked_at IS NULL OR revoked_at >= granted_at);

-- Assurance is deliberately never set by an application endpoint in this increment.
ALTER TABLE auth_session ADD COLUMN mfa_verified_at TIMESTAMPTZ(6);
ALTER TABLE auth_session ADD CONSTRAINT auth_session_mfa_time CHECK (mfa_verified_at IS NULL OR (mfa_verified_at >= "createdAt" AND mfa_verified_at < "expiresAt"));

COMMIT;
