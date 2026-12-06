import { db } from '../db';
import { sessions } from '../db/schema';
import crypto from 'node:crypto';

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function createSession(token: string, userId: string) {
  const sessionId = crypto.createHash('sha256').update(token).digest('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

  await db.insert(sessions).values({
    id: sessionId,
    userId,
    expiresAt,
  });

  return { id: sessionId, expiresAt };
}

export function setSessionCookie(sessionId: string) {
  // In a real API route, you would set the cookie via the Response headers.
  // Since we are in a simple API route, we'll do it via a standard Response header.
  // (We will handle this in the API route directly for simplicity).
}