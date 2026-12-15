CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE IF NOT EXISTS rooms(id serial PRIMARY KEY,name text NOT NULL,capacity int NOT NULL CHECK(capacity>0),rate int NOT NULL CHECK(rate>0),image text,active boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS bookings(id uuid PRIMARY KEY,room_id int NOT NULL REFERENCES rooms(id),customer text NOT NULL,phone text NOT NULL,starts timestamptz NOT NULL,ends timestamptz NOT NULL,total int NOT NULL,status text NOT NULL DEFAULT 'pending',expires timestamptz NOT NULL,created timestamptz DEFAULT now(),CHECK(ends>starts),EXCLUDE USING gist(room_id WITH =,tstzrange(starts,ends,'[)') WITH &&) WHERE(status IN ('pending','confirmed','occupied')));
CREATE TABLE IF NOT EXISTS payments(id text PRIMARY KEY,booking_id uuid REFERENCES bookings(id),amount int NOT NULL,status text DEFAULT 'pending',qr text);
CREATE TABLE IF NOT EXISTS audit(id bigserial PRIMARY KEY,action text NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS branches(id serial PRIMARY KEY,name text NOT NULL,address text NOT NULL DEFAULT '');
INSERT INTO branches(id,name) VALUES(1,'Outlet utama') ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('branches','id'),greatest(1,(SELECT max(id) FROM branches)));
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS branch_id int REFERENCES branches(id) DEFAULT 1;
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS state text NOT NULL DEFAULT 'available';
ALTER TABLE rooms ADD COLUMN IF NOT EXISTS weekend_rate int;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_in timestamptz;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS checked_out timestamptz;
CREATE TABLE IF NOT EXISTS menu_items(id serial PRIMARY KEY,name text NOT NULL,price int NOT NULL CHECK(price>0),stock int NOT NULL CHECK(stock>=0));
CREATE TABLE IF NOT EXISTS booking_items(id bigserial PRIMARY KEY,booking_id uuid NOT NULL REFERENCES bookings(id),item_id int REFERENCES menu_items(id),name text NOT NULL,qty int NOT NULL CHECK(qty>0),price int NOT NULL);
CREATE TABLE IF NOT EXISTS settings(key text PRIMARY KEY,value text NOT NULL);
CREATE TABLE IF NOT EXISTS promos(code text PRIMARY KEY,percent int NOT NULL CHECK(percent BETWEEN 1 AND 100),active boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS expenses(id bigserial PRIMARY KEY,description text NOT NULL,amount int NOT NULL CHECK(amount>0),created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS staff(id serial PRIMARY KEY,username text UNIQUE NOT NULL,password_hash text NOT NULL,role text NOT NULL,active boolean DEFAULT true);
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS telegram_chat text;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS telegram_link text;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS payment_pending_idx ON payments(updated_at) WHERE status='pending';

ALTER TABLE staff ADD COLUMN IF NOT EXISTS branch_id int REFERENCES branches(id) DEFAULT 1;
ALTER TABLE menu_items ADD COLUMN IF NOT EXISTS branch_id int REFERENCES branches(id) DEFAULT 1;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS branch_id int REFERENCES branches(id) DEFAULT 1;
ALTER TABLE audit ADD COLUMN IF NOT EXISTS branch_id int REFERENCES branches(id);
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_payment ON payments(booking_id) WHERE status='pending';
CREATE TABLE IF NOT EXISTS payment_incidents(payment_id text PRIMARY KEY REFERENCES payments(id),reason text NOT NULL,created timestamptz DEFAULT now());
CREATE TABLE IF NOT EXISTS login_attempts(username text PRIMARY KEY,attempts int NOT NULL,window_start timestamptz NOT NULL);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS opens_min int NOT NULL DEFAULT 0 CHECK(opens_min BETWEEN 0 AND 1439);
ALTER TABLE branches ADD COLUMN IF NOT EXISTS closes_min int NOT NULL DEFAULT 0 CHECK(closes_min BETWEEN 0 AND 1439);
CREATE TABLE IF NOT EXISTS refunds(payment_id text PRIMARY KEY REFERENCES payments(id),refund_key text UNIQUE NOT NULL,amount int NOT NULL CHECK(amount>0),reason text NOT NULL,status text NOT NULL CHECK(status IN ('pending','submitted','confirmed')),created_at timestamptz NOT NULL DEFAULT now(),confirmed_at timestamptz);

CREATE TABLE IF NOT EXISTS admin_sessions(id text PRIMARY KEY,expires timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS admin_sessions_expiry ON admin_sessions(expires);

ALTER TABLE payments ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;
ALTER TABLE refunds ADD COLUMN IF NOT EXISTS last_checked_at timestamptz;
CREATE INDEX IF NOT EXISTS refunds_reconcile_idx ON refunds (coalesce(last_checked_at,created_at)) WHERE status IN ('pending','submitted');

-- Physical occupancy must remain unique even when a session overruns.
CREATE UNIQUE INDEX IF NOT EXISTS one_occupied_booking_per_room ON bookings(room_id) WHERE status='occupied';

-- Bind sessions to their account so staff changes revoke existing access.
ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS username text;
DELETE FROM admin_sessions WHERE username IS NULL;
ALTER TABLE admin_sessions ALTER COLUMN username SET NOT NULL;
CREATE INDEX IF NOT EXISTS admin_sessions_username ON admin_sessions(username);

-- Generic sliding-window rate limits (public API, login by IP, admin mutations).
CREATE TABLE IF NOT EXISTS rate_limits(key text PRIMARY KEY,attempts int NOT NULL,window_start timestamptz NOT NULL);
CREATE INDEX IF NOT EXISTS rate_limits_window ON rate_limits(window_start);

-- F&B line items track when they were sold for reporting.
ALTER TABLE booking_items ADD COLUMN IF NOT EXISTS created timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS booking_items_created_idx ON booking_items(created);

-- Report lookups by payment settlement time.
CREATE INDEX IF NOT EXISTS payments_updated_idx ON payments(updated_at) WHERE status IN ('paid','refunded');
CREATE INDEX IF NOT EXISTS bookings_starts_idx ON bookings(starts);
