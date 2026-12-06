import { defineConfig } from 'drizzle-kit';
import 'dotenv/config'; // This automatically loads the .env file

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    // If process.env.DATABASE_URL is undefined, it will throw a clear error
    url: process.env.DATABASE_URL!,
  },
});