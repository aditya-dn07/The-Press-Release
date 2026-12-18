import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

export const mfaFormCookie = 'tpr_mfa_form';
export const mfaFormHeader = 'x-tpr-mfa-form-state';
export type MfaFormState = { uri?: string; codes?: string[] };
const lifetime = 120;
const key = (csrf: string) => createHash('sha256').update('tpr-mfa-form\0' + csrf).digest();

export function sealMfaForm(state: MfaFormState, csrf: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(csrf), nonce);
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify({ ...state, expires: Date.now() + lifetime * 1000 })), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64url');
}

export function openMfaForm(value: string | null, csrf: string): MfaFormState {
  if (!value || value.length > 4096 || !csrf) return {};
  try {
    const packed = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', key(csrf), packed.subarray(0, 12));
    decipher.setAuthTag(packed.subarray(12, 28));
    const state = JSON.parse(Buffer.concat([decipher.update(packed.subarray(28)), decipher.final()]).toString());
    if (typeof state.expires !== 'number' || state.expires < Date.now()) return {};
    const uri = typeof state.uri === 'string' && /^otpauth:\/\/totp\//.test(state.uri) ? state.uri : undefined;
    const codes = Array.isArray(state.codes) ? state.codes.filter((code: unknown) => typeof code === 'string' && /^[A-Za-z0-9_-]{22}$/.test(code)) : undefined;
    return { uri, codes };
  } catch { return {}; }
}

export function mfaFormCookieOptions(secure: boolean) {
  return { path: '/staff/mfa', httpOnly: true, secure, sameSite: 'strict' as const, maxAge: lifetime };
}
