BEGIN;
ALTER TABLE auth_session ADD COLUMN assurance_level TEXT NOT NULL DEFAULT 'password';
ALTER TABLE auth_session ADD COLUMN restricted BOOLEAN NOT NULL DEFAULT false;
-- Never grandfather fixture-written assurance from the earlier preparatory schema.
UPDATE auth_session SET mfa_verified_at = NULL,
  restricted = EXISTS (SELECT 1 FROM staff_assignment s WHERE s."userId" = auth_session."userId" AND s.revoked_at IS NULL);
ALTER TABLE auth_session ADD CONSTRAINT auth_session_assurance CHECK (
  (assurance_level = 'password' AND mfa_verified_at IS NULL) OR
  (assurance_level = 'mfa' AND mfa_verified_at IS NOT NULL AND NOT restricted)
);

CREATE TABLE mfa_credential (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE ON UPDATE CASCADE,
  state TEXT NOT NULL CHECK (state IN ('pending','active')),
  encrypted_secret TEXT NOT NULL CHECK (encrypted_secret LIKE 'v1.%'),
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activated_at TIMESTAMPTZ(6),
  last_accepted_step BIGINT NOT NULL DEFAULT -1 CHECK (last_accepted_step >= -1),
  CONSTRAINT mfa_credential_user_id_state_key UNIQUE (user_id,state),
  CONSTRAINT mfa_activation CHECK ((state='pending' AND activated_at IS NULL) OR
    (state='active' AND activated_at IS NOT NULL AND activated_at >= created_at))
);
CREATE TABLE mfa_backup_code (
  id UUID PRIMARY KEY,
  credential_id UUID NOT NULL REFERENCES mfa_credential(id) ON DELETE CASCADE ON UPDATE CASCADE,
  digest CHAR(64) NOT NULL,
  used_at TIMESTAMPTZ(6),
  CONSTRAINT mfa_backup_code_credential_id_digest_key UNIQUE (credential_id,digest)
);
CREATE TABLE mfa_attempt (
  key CHAR(64) PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('user','ip')),
  window_started_at TIMESTAMPTZ(6) NOT NULL,
  failed_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0)
);
COMMIT;
