import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';

// Astro uses import.meta.env to securely read .env variables
if (!import.meta.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing from .env file');
}

const sql = neon(import.meta.env.DATABASE_URL);
export const db = drizzle(sql, { schema });