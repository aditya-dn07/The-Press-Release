// Proposed technical constants, not approved operational/business policy.
export const MFA_OPTIONS = {
  issuer: 'The Press Release', algorithm: 'SHA1', digits: 6, period: 30,
  window: 1, secretBytes: 20, pendingLifetimeMs: 10 * 60_000,
  backupCount: 10, backupBytes: 16,
  attempts: { user: 5, ip: 20, windowMs: 5 * 60_000 },
} as const;
