-- ============================================================
-- ROOH VASTR — DEDICATED AUTH, DELIVERY & SETTINGS TABLES
-- ============================================================

-- 1. Key-value store_settings table (used by delivery rules, partners & dispatch sync)
CREATE TABLE IF NOT EXISTS public.store_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Customer accounts with salted scrypt password hashes (strictly server-accessed via service_role)
CREATE TABLE IF NOT EXISTS public.rooh_customer_accounts (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL DEFAULT '',
  provider TEXT NOT NULL DEFAULT 'password',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Delivery partners registry
CREATE TABLE IF NOT EXISTS public.delivery_partners (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT NOT NULL DEFAULT '2-Wheeler Bike',
  vehicle_number TEXT NOT NULL DEFAULT 'DL 01 EV 0001',
  pin_code_access TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active',
  is_online BOOLEAN NOT NULL DEFAULT true,
  lat DOUBLE PRECISION NOT NULL DEFAULT 28.5494,
  lng DOUBLE PRECISION NOT NULL DEFAULT 77.2001,
  last_location_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Real-time dispatch orders & live rider GPS state
CREATE TABLE IF NOT EXISTS public.dispatch_orders (
  order_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL DEFAULT '',
  shipping_address TEXT NOT NULL DEFAULT '',
  pincode TEXT DEFAULT '',
  items_summary TEXT NOT NULL DEFAULT '',
  grand_total NUMERIC NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'prepaid',
  payment_status TEXT NOT NULL DEFAULT 'paid',
  dispatch_mode TEXT NOT NULL DEFAULT 'partner',
  ready_to_deliver BOOLEAN NOT NULL DEFAULT true,
  assigned_partner_id TEXT,
  assigned_partner_name TEXT,
  assigned_partner_phone TEXT,
  assigned_partner_email TEXT,
  booking JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dispatch_orders_partner_id
  ON public.dispatch_orders (assigned_partner_id);
CREATE INDEX IF NOT EXISTS idx_dispatch_orders_partner_email
  ON public.dispatch_orders (assigned_partner_email);

-- Lock down sensitive tables with RLS (no anon public policies; accessed strictly via service_role server routes)
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooh_customer_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatch_orders ENABLE ROW LEVEL SECURITY;
