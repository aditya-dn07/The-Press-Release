BEGIN;

CREATE TABLE staff_assignment (
    "userId" UUID PRIMARY KEY REFERENCES auth_user(id) ON DELETE RESTRICT ON UPDATE CASCADE,
    role TEXT NOT NULL CHECK (role = 'administrator'),
    state TEXT NOT NULL DEFAULT 'pending_mfa' CHECK (state = 'pending_mfa'),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- This append-only event permanently consumes the bootstrap opportunity.
CREATE UNIQUE INDEX audit_event_first_admin_once
    ON audit_event (action) WHERE action = 'first_admin_bootstrapped';

COMMIT;
