import {pgTable, serial, integer, text, boolean, timestamp, uuid, bigserial, uniqueIndex, index, check, primaryKey} from 'drizzle-orm/pg-core';
import {sql} from 'drizzle-orm';

export const branches = pgTable('branches', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  address: text('address').notNull().default(''),
  opensMin: integer('opens_min').notNull().default(0),
  closesMin: integer('closes_min').notNull().default(0)
});

export const rooms = pgTable('rooms', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  capacity: integer('capacity').notNull(),
  rate: integer('rate').notNull(),
  image: text('image'),
  active: boolean('active').default(true),
  branchId: integer('branch_id').references(() => branches.id).default(1),
  state: text('state').notNull().default('available'),
  weekendRate: integer('weekend_rate')
}, t => [
  check('rooms_capacity_check', sql`${t.capacity} > 0`),
  check('rooms_rate_check', sql`${t.rate} > 0`),
  index('rooms_branch_idx').on(t.branchId)
]);

export const bookings = pgTable('bookings', {
  id: uuid('id').primaryKey(),
  roomId: integer('room_id').notNull().references(() => rooms.id),
  customer: text('customer').notNull(),
  phone: text('phone').notNull(),
  starts: timestamp('starts', {withTimezone: true}).notNull(),
  ends: timestamp('ends', {withTimezone: true}).notNull(),
  total: integer('total').notNull(),
  status: text('status').notNull().default('pending'),
  expires: timestamp('expires', {withTimezone: true}).notNull(),
  created: timestamp('created', {withTimezone: true}).defaultNow(),
  checkedIn: timestamp('checked_in', {withTimezone: true}),
  checkedOut: timestamp('checked_out', {withTimezone: true}),
  telegramChat: text('telegram_chat'),
  telegramLink: text('telegram_link')
}, t => [
  index('bookings_starts_idx').on(t.starts),
  index('bookings_status_idx').on(t.status)
]);

export const payments = pgTable('payments', {
  id: text('id').primaryKey(),
  bookingId: uuid('booking_id').references(() => bookings.id),
  amount: integer('amount').notNull(),
  status: text('status').default('pending'),
  qr: text('qr'),
  updatedAt: timestamp('updated_at', {withTimezone: true}).defaultNow(),
  lastCheckedAt: timestamp('last_checked_at', {withTimezone: true})
}, t => [
  index('payment_pending_idx').on(t.updatedAt).where(sql`status = 'pending'`),
  index('payments_updated_idx').on(t.updatedAt).where(sql`status in ('paid','refunded')`),
  uniqueIndex('one_pending_payment').on(t.bookingId).where(sql`status = 'pending'`)
]);

export const paymentIncidents = pgTable('payment_incidents', {
  paymentId: text('payment_id').primaryKey().references(() => payments.id),
  reason: text('reason').notNull(),
  created: timestamp('created', {withTimezone: true}).defaultNow()
});

export const refunds = pgTable('refunds', {
  paymentId: text('payment_id').primaryKey().references(() => payments.id),
  refundKey: text('refund_key').notNull().unique(),
  amount: integer('amount').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', {withTimezone: true }).defaultNow(),
  confirmedAt: timestamp('confirmed_at', {withTimezone: true}),
  lastCheckedAt: timestamp('last_checked_at', {withTimezone: true})
}, t => [
  index('refunds_reconcile_idx').on(sql`coalesce(${t.lastCheckedAt}, ${t.createdAt})`).where(sql`status in ('pending','submitted')`)
]);

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  price: integer('price').notNull(),
  stock: integer('stock').notNull(),
  branchId: integer('branch_id').references(() => branches.id).default(1)
}, t => [
  check('menu_price_check', sql`${t.price} > 0`),
  check('menu_stock_check', sql`${t.stock} >= 0`)
]);

export const bookingItems = pgTable('booking_items', {
  id: bigserial('id', {mode: 'number'}).primaryKey(),
  bookingId: uuid('booking_id').notNull().references(() => bookings.id),
  itemId: integer('item_id').references(() => menuItems.id),
  name: text('name').notNull(),
  qty: integer('qty').notNull(),
  price: integer('price').notNull(),
  created: timestamp('created', {withTimezone: true}).defaultNow()
}, t => [index('booking_items_created_idx').on(t.created)]);

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
});

export const promos = pgTable('promos', {
  code: text('code').primaryKey(),
  percent: integer('percent').notNull(),
  active: boolean('active').default(true)
}, t => [check('promo_percent_check', sql`${t.percent} between 1 and 100`)]);

export const expenses = pgTable('expenses', {
  id: bigserial('id', {mode: 'number'}).primaryKey(),
  description: text('description').notNull(),
  amount: integer('amount').notNull(),
  created: timestamp('created', {withTimezone: true}).defaultNow(),
  branchId: integer('branch_id').references(() => branches.id)
}, t => [check('expense_amount_check', sql`${t.amount} > 0`)]);

export const staff = pgTable('staff', {
  id: serial('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull(),
  active: boolean('active').default(true),
  branchId: integer('branch_id').references(() => branches.id).default(1)
});

export const audit = pgTable('audit', {
  id: bigserial('id', {mode: 'number'}).primaryKey(),
  action: text('action').notNull(),
  created: timestamp('created', {withTimezone: true}).defaultNow(),
  branchId: integer('branch_id').references(() => branches.id)
});

export const loginAttempts = pgTable('login_attempts', {
  username: text('username').primaryKey(),
  attempts: integer('attempts').notNull(),
  windowStart: timestamp('window_start', {withTimezone: true}).notNull()
});

export const adminSessions = pgTable('admin_sessions', {
  id: text('id').primaryKey(),
  expires: timestamp('expires', {withTimezone: true}).notNull(),
  username: text('username').notNull()
}, t => [
  index('admin_sessions_expiry').on(t.expires),
  index('admin_sessions_username').on(t.username)
]);

export const rateLimits = pgTable('rate_limits', {
  key: text('key').primaryKey(),
  attempts: integer('attempts').notNull(),
  windowStart: timestamp('window_start', {withTimezone: true}).notNull()
}, t => [index('rate_limits_window').on(t.windowStart)]);
