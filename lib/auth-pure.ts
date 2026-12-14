// Pure crypto helpers — safe to import outside the Next.js runtime (e.g.
// from server.ts). No reliance on next/headers.

import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

function secret() {
  return process.env.SESSION_SECRET || 'dev-secret-change-me';
}

function sign(value: string) {
  return createHmac('sha256', secret()).update(value).digest('base64url');
}

export const SESSION_COOKIE = 'cm_session';

export function makeToken(userId: string) {
  const payload = `${userId}.${Date.now()}`;
  const b64 = Buffer.from(payload).toString('base64url');
  return `${b64}.${sign(b64)}`;
}

export function verifyToken(token: string): string | null {
  const [b64, sig] = token.split('.');
  if (!b64 || !sig) return null;
  const expected = sign(b64);
  if (sig.length !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  const [userId] = Buffer.from(b64, 'base64url').toString().split('.');
  return userId || null;
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const computed = scryptSync(password, salt, 64);
  const target = Buffer.from(hash, 'hex');
  if (computed.length !== target.length) return false;
  return timingSafeEqual(computed, target);
}

export function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) {
      try { out[k] = decodeURIComponent(v); } catch { out[k] = v; }
    }
  }
  return out;
}
