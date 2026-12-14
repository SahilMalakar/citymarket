import { cookies } from 'next/headers';
import { one, query } from './db';
import type { User } from './types';
import {
  SESSION_COOKIE,
  makeToken,
  verifyToken,
} from './auth-pure';

export {
  makeToken,
  verifyToken,
  hashPassword,
  verifyPassword,
  parseCookieHeader,
  SESSION_COOKIE,
} from './auth-pure';

const MAX_AGE = 60 * 60 * 24 * 30;

export function setSessionCookie(userId: string) {
  cookies().set(SESSION_COOKIE, makeToken(userId), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
    secure: process.env.SECURE_COOKIES === 'true',
  });
}

export function clearSessionCookie() {
  cookies().set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}

export async function getCurrentUser(): Promise<User | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const userId = verifyToken(token);
  if (!userId) return null;
  return one<User>(
    `SELECT id, email, name, avatar_url, city, bio, created_at::text
     FROM users WHERE id = $1`,
    [userId],
  );
}

export async function getCurrentUserId(): Promise<string | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function requireUser(): Promise<User> {
  const u = await getCurrentUser();
  if (!u) throw new HttpError(401, 'Not authenticated');
  return u;
}

export async function ensureUserExists(id: string) {
  return query('SELECT 1 FROM users WHERE id = $1', [id]);
}
