import type { APIRoute } from 'astro';
import { db } from '../../../db';
import { enquiries, sessions } from '../../../db/schema';
import { eq } from 'drizzle-orm';

export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  const sessionId = cookies.get('admin_session')?.value;
  if (!sessionId) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });

  const [session] = await db.select().from(sessions).where(eq(sessions.id, sessionId));
  if (!session || session.expiresAt < new Date()) {
    return new Response(JSON.stringify({ error: 'Session expired' }), { status: 401 });
  }

  const { id, status } = await request.json();
  
  try {
    await db.update(enquiries).set({ status }).where(eq(enquiries.id, id));
    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: 'Failed to update' }), { status: 500 });
  }
};