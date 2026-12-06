import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { adminUsers } from '../src/db/schema';
import { hash } from '@node-rs/argon2';
import { authenticator } from 'otplib'; // This now works with v12.0.1
import qrcode from 'qrcode';
import * as dotenv from 'dotenv';
import readline from 'node:readline/promises';

dotenv.config();

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

async function main() {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  
  const email = await rl.question('Enter admin email: ');
  const password = await rl.question('Enter secure password: ');
  rl.close();

  const passwordHash = await hash(password, { memoryCost: 19456, timeCost: 2, outputLen: 32, parallelism: 1 });
  const totpSecret = authenticator.generateSecret();
  const otpauth = authenticator.keyuri(email, 'Ufulu Admin', totpSecret);

  await db.insert(adminUsers).values({
    email,
    passwordHash,
    totpSecret,
    role: 'owner',
  });

  console.log('\n✅ Admin user created successfully!');
  console.log('Scan this QR code with Google Authenticator or Authy:\n');
  qrcode.toString(otpauth, { type: 'terminal', small: true }, (err, url) => {
    console.log(url);
    console.log('\nKeep this secret safe. If you lose it, you lose access.');
  });
}

main().catch(console.error);