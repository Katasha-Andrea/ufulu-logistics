import { pgTable, uuid, varchar, timestamp, text, integer } from 'drizzle-orm/pg-core';

export const enquiries = pgTable('enquiries', {
  id: uuid('id').primaryKey().defaultRandom(),
  reference: varchar('reference', { length: 20 }).unique().notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  phone: varchar('phone', { length: 20 }).notNull(),
  email: varchar('email', { length: 150 }),
  vehicle: varchar('vehicle', { length: 50 }).notNull(),
  tripType: varchar('trip_type', { length: 20 }).notNull(),
  pickupDate: timestamp('pickup_date', { withTimezone: true }).notNull(),
  returnDate: timestamp('return_date', { withTimezone: true }).notNull(),
  estimatedTotal: integer('estimated_total'), // <-- Added this
  notes: text('notes'),
  status: varchar('status', { length: 20 }).default('New').notNull(),
  consentTimestamp: timestamp('consent_timestamp', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const adminUsers = pgTable('admin_users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 150 }).unique().notNull(),
  passwordHash: text('password_hash').notNull(),
  totpSecret: text('totp_secret').notNull(),
  role: varchar('role', { length: 20 }).default('owner').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: uuid('user_id').references(() => adminUsers.id, { onDelete: 'cascade' }).notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
});