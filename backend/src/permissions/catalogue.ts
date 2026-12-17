// Canonical runtime catalogue. docs/13 mirrors these defaults; absent keys deny.
// Domain predicates (assignment, ownership, organisation status) still apply.
export const READER_PERMISSIONS = [
  'reader.profile', 'reader.edit', 'bookmark.write', 'follow.write', 'preference.write',
  'reader.export', 'reader.delete', 'publisher.activate',
] as const;
export const CLIENT_PERMISSIONS = {
  client_owner: ['org.profile', 'org.invite', 'membership.submitGrant', 'release.create', 'release.edit',
    'release.preview', 'release.duplicate', 'release.recall', 'release.delete', 'media.upload', 'release.submit', 'release.resubmit', 'receipt.read'],
  client_contributor: ['org.profile', 'release.create', 'release.edit', 'release.preview', 'release.duplicate', 'media.upload', 'receipt.read'],
} as const;
export const STAFF_PERMISSIONS = {
  finance: [], support: [],
  administrator: ['staff.invite', 'staff.changeRole', 'staff.status', 'staff.recovery', 'org.verify', 'receipt.read', 'release.review', 'release.approve', 'release.reject',
    'release.requestChanges', 'release.publish', 'release.schedule', 'release.cancel', 'release.withdraw',
    'release.legalRemove', 'release.feature', 'taxonomy.manage', 'content.manage', 'settings.manage', 'packages.manage', 'reader.aggregate', 'reader.suspend',
    'reader.restore', 'audit.read', 'reports.read', 'subscribers.manage', 'inbox.manage', 'publisher.manage', 'article.manage'],
  editor: ['release.review', 'release.approve', 'release.reject', 'release.requestChanges'],
} as const;

export type ClientRole = keyof typeof CLIENT_PERMISSIONS;
export type StaffRole = keyof typeof STAFF_PERMISSIONS;
export type OrganisationPermission = typeof CLIENT_PERMISSIONS[ClientRole][number];
export type Permission = 'public.read' | typeof READER_PERMISSIONS[number] | OrganisationPermission |
  typeof STAFF_PERMISSIONS[StaffRole][number];

export function clientAllows(role: string, permission: string, canSubmit = false) {
  const grants: readonly string[] = CLIENT_PERMISSIONS[role as ClientRole] ?? [];
  // Historical can_submit flags are retained as data, never as submission authority in Phase 4.
  void canSubmit;
  return Array.isArray(grants) && grants.includes(permission);
}

export function staffAllows(role: string, permission: string) {
  const grants: readonly string[] = STAFF_PERMISSIONS[role as StaffRole] ?? [];
  return Array.isArray(grants) && grants.includes(permission);
}

// The caller supplies a future approved policy window; this module defines none.
export function hasRecentMfa(verifiedAt: Date | null, now: Date, windowMs: number) {
  return Number.isFinite(windowMs) && windowMs > 0 && verifiedAt !== null &&
    verifiedAt.getTime() <= now.getTime() && now.getTime() - verifiedAt.getTime() <= windowMs;
}
