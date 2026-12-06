import type { APIRoute } from 'astro';
import { z } from 'zod';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { db } from '../../db';
import { enquiries } from '../../db/schema';

export const prerender = false;

let ratelimit: Ratelimit | null = null;
const redisUrl = import.meta.env.UPSTASH_REDIS_REST_URL;
const redisToken = import.meta.env.UPSTASH_REDIS_REST_TOKEN;

if (redisUrl && redisToken) {
  try {
    ratelimit = new Ratelimit({
      redis: new Redis({ url: redisUrl, token: redisToken }),
      limiter: Ratelimit.slidingWindow(5, '10 m'),
    });
  } catch (error) {
    console.warn("Upstash Redis failed to initialize. Rate limiting is disabled.", error);
  }
}

const enquirySchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(9).max(20),
  email: z.string().email().optional().or(z.literal('')),
  vehicle: z.enum(['honda_fit', 'mazda_demio', 'nissan_van']),
  trip_type: z.enum(['local', 'out_of_town']),
  pickup_date: z.string(),
  return_date: z.string(),
  estimatedTotal: z.number().optional(),
  notes: z.string().max(500).optional(),
  consent: z.string(),
  turnstileToken: z.string().min(1),
});

export const POST: APIRoute = async ({ request, clientAddress }) => {
  try {
    if (ratelimit) {
      try {
        const ip = clientAddress || '127.0.0.1';
        const { success } = await ratelimit.limit(`enquiry_${ip}`);
        if (!success) {
          return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), { status: 429 });
        }
      } catch (error) {
        console.warn("Rate limit check failed, skipping.", error);
      }
    }

    const body = await request.json();
    const result = enquirySchema.safeParse(body);
    
    if (!result.success) {
      return new Response(JSON.stringify({ error: 'Invalid form data.' }), { status: 400 });
    }
    const data = result.data;

    const turnstileRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: import.meta.env.TURNSTILE_SECRET_KEY,
        response: data.turnstileToken,
      }),
    });
    const turnstileData = await turnstileRes.json();
    if (!turnstileData.success) {
      return new Response(JSON.stringify({ error: 'Bot verification failed.' }), { status: 400 });
    }

    const ref = `UFL-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    await db.insert(enquiries).values({
      reference: ref,
      name: data.name,
      phone: data.phone,
      email: data.email || null,
      vehicle: data.vehicle,
      tripType: data.trip_type,
      pickupDate: new Date(data.pickup_date),
      returnDate: new Date(data.return_date),
      estimatedTotal: data.estimatedTotal || null,
      notes: data.notes || null,
      consentTimestamp: new Date(),
    });

    return new Response(JSON.stringify({ success: true, reference: ref }), { status: 200 });

  } catch (error) {
    console.error('API Error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error.' }), { status: 500 });
  }
};