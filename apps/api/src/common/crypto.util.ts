import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

const ALGO = 'aes-256-gcm';

/** Encrypt a secret with AES-256-GCM. Returns iv:tag:ciphertext (hex). */
export function encryptSecret(plain: string, keyHex: string): string {
  const key = Buffer.from(keyHex, 'hex');
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, key, iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

/**
 * Decrypt a value produced by encryptSecret.
 *
 * Returns '' when the payload cannot be read — a wrong or rotated
 * ENCRYPTION_KEY, or a corrupted row. Callers must not treat that as "no
 * secret configured": use `canDecrypt` to tell the two apart, otherwise a key
 * rotation looks like an empty settings page and generation quietly falls back
 * to mock output.
 */
export function decryptSecret(payload: string, keyHex: string): string {
  try {
    const [ivHex, tagHex, dataHex] = payload.split(':');
    if (!ivHex || !tagHex || !dataHex) return '';
    const key = Buffer.from(keyHex, 'hex');
    const decipher = createDecipheriv(ALGO, key, Buffer.from(ivHex, 'hex'));
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
    const dec = Buffer.concat([decipher.update(Buffer.from(dataHex, 'hex')), decipher.final()]);
    return dec.toString('utf8');
  } catch {
    return '';
  }
}

/**
 * Mask a secret for display. The visible prefix is sized from the value's own
 * length and is never shown at all below 16 characters — a fixed 7-character
 * prefix returned short SMTP passwords in full.
 */
export function maskSecret(value: string): string {
  if (!value) return '';
  const visible = value.length >= 16 ? value.slice(0, 4) : '';
  return `${visible}${'•'.repeat(16)}`;
}

/** True when `payload` can actually be decrypted with `keyHex`. */
export function canDecrypt(payload: string | null | undefined, keyHex: string): boolean {
  if (!payload) return false;
  return decryptSecret(payload, keyHex) !== '';
}
