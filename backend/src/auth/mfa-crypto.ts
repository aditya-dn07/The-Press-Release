import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

const aad = (userId: string, credentialId: string) => Buffer.from('mfa:v1:' + userId + ':' + credentialId);

export function encryptMfaSecret(key: Buffer, userId: string, credentialId: string, secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  cipher.setAAD(aad(userId, credentialId));
  const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), ciphertext.toString('base64url')].join('.');
}

export function decryptMfaSecret(key: Buffer, userId: string, credentialId: string, envelope: string) {
  const [version, rawIv, rawTag, rawCiphertext, extra] = envelope.split('.');
  if (version !== 'v1' || !rawIv || !rawTag || !rawCiphertext || extra !== undefined) throw new Error('Invalid MFA envelope');
  const iv = Buffer.from(rawIv, 'base64url'), tag = Buffer.from(rawTag, 'base64url');
  if (iv.length !== 12 || tag.length !== 16) throw new Error('Invalid MFA envelope');
  const decipher = createDecipheriv('aes-256-gcm', key, iv, { authTagLength: 16 });
  decipher.setAAD(aad(userId, credentialId));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(Buffer.from(rawCiphertext, 'base64url')), decipher.final()]).toString('utf8');
}

export function backupDigest(credentialId: string, raw: string) {
  return createHash('sha256').update('mfa-backup:' + credentialId + ':' + raw).digest('hex');
}
