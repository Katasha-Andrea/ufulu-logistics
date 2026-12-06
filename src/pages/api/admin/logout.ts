import type { APIRoute } from 'astro';
import { db } from '../../../db';
import { sessions } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const POST: APIRoute = async ({ cookies }) => {
  const sessionId = cookies.get('admin_session')?.value;

  if (sessionId) {
    // Delete session from database
    await db.delete(sessions).where(eq(sessions.id, sessionId));
    // Clear the cookie
    cookies.delete('admin_session', { path: '/' });
  }

  return new Response(JSON.stringify({ success: true }), { status: 200 });
};