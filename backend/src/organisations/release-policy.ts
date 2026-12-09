import { clientAllows } from '../permissions/catalogue.js';

// PR 2.3 must apply this in addition to scope, draft assignment and revision checks.
export function allowsClientRelease(role: string, permission: string, verification: string, canSubmit = false) {
  if (!['pending_verification', 'verified'].includes(verification)) return false;
  if (!clientAllows(role, permission, canSubmit)) return false;
  return !['release.submit', 'release.resubmit'].includes(permission) || verification === 'verified';
}
