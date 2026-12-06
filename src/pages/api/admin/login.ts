import type { APIRoute } from 'astro';
import { db } from '../../../db';
import { adminUsers, sessions } from '../../../db/schema';
import { eq } from 'drizzle-orm';
import { verify } from '@node-rs/argon2';
import { authenticator } from 'otplib';
import { randomBytes, createHash } from 'node:crypto';

// This is crucial for API routes in Astro to run on the server
export const prerender = false;

export const POST: APIRoute = async ({ request, cookies }) => {
  try {
    const { email, password, totp } = await request.json();

    // 1. Find User
    const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, email));
    if (!user) return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });

    // 2. Verify Password
    const validPassword = await verify(user.passwordHash, password);
    if (!validPassword) return new Response(JSON.stringify({ error: 'Invalid credentials' }), { status: 401 });

    // 3. Verify TOTP (MFA)
    const validTotp = authenticator.check(totp, user.totpSecret);
    if (!validTotp) return new Response(JSON.stringify({ error: 'Invalid authenticator code' }), { status: 401 });

    // 4. Create Session
    const token = randomBytes(32).toString('hex');
    const sessionId = createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24); // 24 hours

    await db.insert(sessions).values({
      id: sessionId,
      userId: user.id,
      expiresAt,
    });

    // 5. Set Secure Cookie
    cookies.set('admin_session', sessionId, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 // 1 day
    });

    return new Response(JSON.stringify({ success: true }), { status: 200 });
  } catch (err: any) {
    console.error('Login API Error:', err);
    // Return the specific error message so we can debug
    return new Response(JSON.stringify({ error: err.message || 'Internal server error' }), { status: 500 });
  }
};