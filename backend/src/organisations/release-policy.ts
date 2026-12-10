import {clientAllows} from '../permissions/catalogue.js';
// Phase 4B: any own-organisation draft; no per-draft assignment.
export function allowsClientRelease(role:string,permission:string,verification:string,canSubmit=false){
 if(!['unverified','pending_verification','verified','denied'].includes(verification)||!permission.startsWith('release.'))return false;
 if(!clientAllows(role,permission,canSubmit))return false;
 return !['release.submit','release.resubmit'].includes(permission)||verification==='verified';
}
